// ===== Nexora Studios — 3D hero scene (Three.js) =====
// A 3D phone showing our app grid, with the real app icons orbiting around it.
// The phone is anchored to the hero's empty column, follows the mouse, reacts to scroll,
// and clicking an orbiting icon opens that app's details.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.getElementById("scene");
const anchor = document.querySelector(".hero-space");
const hero = document.querySelector(".hero");
const games = window.NEXORA_GAMES || [];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmall = () => window.innerWidth < 760;

try {
  if (canvas && anchor) init();
} catch (err) {
  console.warn("3D scene unavailable:", err);
  fallback();
}

function fallback() {
  if (canvas) canvas.style.display = "none";
  if (!anchor) return;
  anchor.style.display = "grid";
  anchor.style.placeItems = "center";
  anchor.insertAdjacentHTML("afterbegin", `<div style="display:grid;grid-template-columns:repeat(3,80px);gap:18px">${games
    .map((g, i) => `<img src="${g.icon}" alt="${g.name}" style="width:80px;height:80px;border-radius:20px;cursor:pointer;box-shadow:0 14px 30px rgba(0,0,0,.5)" onclick="openGame(${i})">`).join("")}</div>`);
}

/* ---------- canvas helpers ---------- */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function canvasTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function loadImage(src) {
  return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(5, 6, 8); scene.add(key);
  const violet = new THREE.PointLight(0x7c5cff, 60, 30); violet.position.set(-5, 2, 5); scene.add(violet);
  const cyan = new THREE.PointLight(0x22d3ee, 45, 30); cyan.position.set(5, -3, 4); scene.add(cyan);

  /* ----- background: stars + drifting shapes (stay on screen while scrolling) ----- */
  const bg = new THREE.Group();
  scene.add(bg);
  const starCount = isSmall() ? 700 : 1600;
  const pos = new Float32Array(starCount * 3), col = new Float32Array(starCount * 3);
  const palette = [new THREE.Color(0xffffff), new THREE.Color(0xa995ff), new THREE.Color(0x7fe9f7), new THREE.Color(0xff9be9)];
  for (let i = 0; i < starCount; i++) {
    const r = 18 + Math.random() * 40, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph) - 10], i * 3);
    const c = palette[Math.random() < 0.7 ? 0 : 1 + Math.floor(Math.random() * 3)];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  bg.add(stars);

  const floaters = [];
  const shapes = [new THREE.IcosahedronGeometry(0.35, 0), new THREE.OctahedronGeometry(0.32, 0), new THREE.TorusGeometry(0.28, 0.09, 12, 32)];
  for (let i = 0; i < (isSmall() ? 6 : 12); i++) {
    const m = new THREE.Mesh(shapes[i % 3], new THREE.MeshStandardMaterial({
      color: i % 2 ? 0x7c5cff : 0x22d3ee, metalness: 0.6, roughness: 0.25, emissive: i % 2 ? 0x2a1a7a : 0x0a4a55, emissiveIntensity: 0.6,
    }));
    m.position.set(6 + Math.random() * 12, (Math.random() - 0.5) * 16, -10 - Math.random() * 10);
    m.material.transparent = true; m.material.opacity = 0.55;
    m.userData = { speed: 0.2 + Math.random() * 0.4, phase: Math.random() * 6, baseY: m.position.y };
    bg.add(m); floaters.push(m);
  }

  /* ----- hero world: phone + orbit (anchored to .hero-space) ----- */
  const world = new THREE.Group();
  scene.add(world);
  const tilt = new THREE.Group(); // mouse parallax
  world.add(tilt);

  // glow behind phone
  const gc = document.createElement("canvas"); gc.width = gc.height = 256;
  const gx = gc.getContext("2d");
  const grd = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(124,92,255,0.75)"); grd.addColorStop(0.45, "rgba(60,120,255,0.22)"); grd.addColorStop(1, "rgba(0,0,0,0)");
  gx.fillStyle = grd; gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(12, 12, 1); glow.position.z = -2;
  tilt.add(glow);

  // phone body
  const phone = new THREE.Group();
  tilt.add(phone);
  const W = 2.6, H = 5.3, D = 0.3;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 8, 0.36),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1b33, metalness: 0.9, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }));
  phone.add(body);

  // screen
  const SW = 2.38, SH = 5.08;
  const sc = document.createElement("canvas"); sc.width = 600; sc.height = Math.round(600 * SH / SW);
  const screenTex = canvasTexture(sc);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, toneMapped: false }));
  screen.position.z = D / 2 + 0.004;
  phone.add(screen);

  // back: logo + camera bump
  const bc = document.createElement("canvas"); bc.width = 512; bc.height = Math.round(512 * H / W);
  const bx = bc.getContext("2d");
  const bgrad = bx.createLinearGradient(0, 0, 512, bc.height);
  bgrad.addColorStop(0, "#2a1f6e"); bgrad.addColorStop(1, "#0b3a4a");
  bx.fillStyle = bgrad; roundRect(bx, 0, 0, 512, bc.height, 70); bx.fill();
  const backTex = canvasTexture(bc);
  // company logo on the back of the phone
  loadImage("images/logo/nexora-logo.png").then(im => {
    if (!im) return;
    const size = 380;
    bx.save(); roundRect(bx, 256 - size / 2, bc.height / 2 - size / 2, size, size, 60); bx.clip();
    bx.drawImage(im, 256 - size / 2, bc.height / 2 - size / 2, size, size); bx.restore();
    backTex.needsUpdate = true;
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, H - 0.12), new THREE.MeshStandardMaterial({ map: backTex, metalness: 0.5, roughness: 0.3, transparent: true }));
  back.position.z = -D / 2 - 0.004; back.rotation.y = Math.PI;
  phone.add(back);
  const bump = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.12, 4, 0.2), new THREE.MeshPhysicalMaterial({ color: 0x111122, metalness: 0.9, roughness: 0.2, clearcoat: 1 }));
  bump.position.set(-0.68, 1.95, -D / 2 - 0.05);
  phone.add(bump);
  [[-0.88, 2.15], [-0.48, 2.15], [-0.88, 1.75]].forEach(([x, y]) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24), new THREE.MeshPhysicalMaterial({ color: 0x05050a, metalness: 1, roughness: 0.05, clearcoat: 1 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(x, y, -D / 2 - 0.12); phone.add(lens);
  });
  // side buttons
  [[W / 2 + 0.02, 1.2, 0.55], [-W / 2 - 0.02, 1.4, 0.35], [-W / 2 - 0.02, 0.85, 0.5]].forEach(([x, y, h]) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.06, h, 0.12, 2, 0.03), body.material);
    b.position.set(x, y, 0); phone.add(b);
  });

  // draw the phone's home screen
  const icons = [];
  function drawScreen() {
    const x = sc.getContext("2d"), w = sc.width, h = sc.height;
    x.clearRect(0, 0, w, h);
    x.save(); roundRect(x, 0, 0, w, h, 78); x.clip();
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1b1547"); g.addColorStop(0.55, "#0b0c22"); g.addColorStop(1, "#06243a");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    [[w * 0.15, h * 0.2, 320, "rgba(124,92,255,.35)"], [w * 0.9, h * 0.75, 360, "rgba(34,211,238,.25)"]].forEach(([cx, cy, r, c]) => {
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, c); rg.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = rg; x.fillRect(0, 0, w, h);
    });
    // status bar + island
    x.fillStyle = "#fff"; x.font = "600 30px Arial"; x.textBaseline = "middle"; x.textAlign = "left";
    const d = new Date(); x.fillText(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`, 52, 62);
    x.fillStyle = "#000"; roundRect(x, w / 2 - 95, 34, 190, 54, 27); x.fill();
    x.fillStyle = "#fff"; roundRect(x, w - 104, 50, 52, 24, 7); x.fill();
    // heading
    x.fillStyle = "rgba(255,255,255,.55)"; x.font = "600 24px Arial"; x.fillText("NEXORA STUDIOS", 52, 160);
    x.fillStyle = "#fff"; x.font = "bold 54px Arial"; x.fillText("My Games", 52, 218);
    // icon grid
    const cols = 3, size = 136, gapX = (w - 2 * 52 - cols * size) / (cols - 1), top = 290;
    games.forEach((gm, i) => {
      const cx = 52 + (i % cols) * (size + gapX), cy = top + Math.floor(i / cols) * (size + 82);
      x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 24; x.shadowOffsetY = 10;
      roundRect(x, cx, cy, size, size, 34); x.fillStyle = "#222"; x.fill(); x.restore();
      if (icons[i]) { x.save(); roundRect(x, cx, cy, size, size, 34); x.clip(); x.drawImage(icons[i], cx, cy, size, size); x.restore(); }
      x.fillStyle = "rgba(255,255,255,.85)"; x.font = "500 24px Arial"; x.textAlign = "center";
      x.fillText(gm.name.length > 11 ? gm.name.slice(0, 10) + "…" : gm.name, cx + size / 2, cy + size + 32);
      x.textAlign = "left";
    });
    // "coming soon" tile
    const k = games.length, cx = 52 + (k % cols) * (size + gapX), cy = top + Math.floor(k / cols) * (size + 82);
    x.strokeStyle = "rgba(34,211,238,.8)"; x.lineWidth = 4; x.setLineDash([12, 10]); roundRect(x, cx + 2, cy + 2, size - 4, size - 4, 32); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#22d3ee"; x.font = "300 80px Arial"; x.textAlign = "center"; x.fillText("+", cx + size / 2, cy + size / 2 + 4);
    x.fillStyle = "rgba(255,255,255,.6)"; x.font = "500 24px Arial"; x.fillText("Soon", cx + size / 2, cy + size + 32);
    // dock
    x.fillStyle = "rgba(255,255,255,.08)"; roundRect(x, 36, h - 210, w - 72, 150, 44); x.fill();
    x.fillStyle = "#fff"; x.font = "600 30px Arial"; x.fillText("Play free on Google Play", w / 2, h - 135);
    x.fillStyle = "rgba(255,255,255,.55)"; roundRect(x, w / 2 - 110, h - 34, 220, 10, 5); x.fill();
    x.restore();
    screenTex.needsUpdate = true;
  }
  drawScreen();
  setInterval(drawScreen, 30000);

  // orbiting app icons
  const orbit = new THREE.Group();
  orbit.rotation.x = 0.32;
  tilt.add(orbit);
  const tiles = [], hitTargets = [];
  const tileGeo = new RoundedBoxGeometry(1.15, 1.15, 0.18, 4, 0.24);
  const tileMat = new THREE.MeshPhysicalMaterial({ color: 0x20213d, metalness: 0.7, roughness: 0.25, clearcoat: 1 });
  games.forEach((g, i) => {
    const holder = new THREE.Group();
    const tile = new THREE.Group();
    const box = new THREE.Mesh(tileGeo, tileMat);
    const ic = document.createElement("canvas"); ic.width = ic.height = 256;
    const tex = canvasTexture(ic);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.06), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    face.position.z = 0.095;
    tile.add(box, face);
    box.userData.index = face.userData.index = i;
    holder.userData = { angle: (i / games.length) * Math.PI * 2, bob: Math.random() * 6 };
    holder.add(tile); orbit.add(holder);
    tiles.push({ holder, tile }); hitTargets.push(box, face);
    loadImage(g.icon).then(im => {
      if (!im) return;
      icons[i] = im; drawScreen();
      const x = ic.getContext("2d");
      roundRect(x, 0, 0, 256, 256, 58); x.clip(); x.drawImage(im, 0, 0, 256, 256);
      tex.needsUpdate = true;
    });
  });

  // rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.015, 8, 240), new THREE.MeshBasicMaterial({ color: 0x8b6bff, transparent: true, opacity: 0.55 }));
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.01, 8, 240), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35 }));
  ringA.rotation.x = Math.PI / 2; ringB.rotation.x = Math.PI / 2;
  orbit.add(ringA, ringB);

  /* ----- layout: keep the phone centred in .hero-space ----- */
  let vw = 0, vh = 0, halfH = 0, halfW = 0;
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    halfW = halfH * camera.aspect;
  }
  window.addEventListener("resize", resize);
  resize();

  const ORBIT_R = () => (isSmall() ? 3.3 : 4.3);
  function placeWorld() {
    const r = anchor.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    world.position.x = ((cx / vw) * 2 - 1) * halfW;
    world.position.y = -((cy / vh) * 2 - 1) * halfH;
    const worldH = (r.height / vh) * 2 * halfH;
    // half-width we may use: up to the viewport edge, and never over the hero text
    const text = document.querySelector(".hero-text").getBoundingClientRect();
    const sideBySide = text.right < cx;
    const halfPx = Math.min(vw - cx - 12, sideBySide ? cx - text.right - 12 : cx - 12);
    const worldHalfW = (halfPx / vw) * 2 * halfW;
    const R = ORBIT_R();
    const s = Math.max(0.2, Math.min(worldH / 6.6, worldHalfW / (R + 0.75), 1.05));
    world.scale.setScalar(s);
    tiles.forEach(t => (t.holder.userData.r = R));
    ringA.scale.setScalar(R / 4.3); ringB.scale.setScalar(R / 4.3);
  }

  /* ----- interaction ----- */
  const mouse = new THREE.Vector2(), target = new THREE.Vector2(), ndc = new THREE.Vector2(-9, -9);
  const ray = new THREE.Raycaster();
  let hovered = -1;
  window.addEventListener("pointermove", e => {
    target.set((e.clientX / vw) * 2 - 1, (e.clientY / vh) * 2 - 1);
    ndc.set((e.clientX / vw) * 2 - 1, -(e.clientY / vh) * 2 + 1);
    const free = e.target.closest && hero.contains(e.target) && !e.target.closest("a, button, h1, p, .stats, .btns");
    hovered = free ? pick() : -1;
    document.body.style.cursor = hovered >= 0 ? "pointer" : "";
  });
  function pick() {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hitTargets, false)[0];
    return hit ? hit.object.userData.index : -1;
  }
  window.addEventListener("click", e => {
    if (!hero.contains(e.target) || e.target.closest("a, button")) return;
    ndc.set((e.clientX / vw) * 2 - 1, -(e.clientY / vh) * 2 + 1);
    const i = pick();
    if (i >= 0 && window.openGame) window.openGame(i);
  });

  /* ----- animation loop ----- */
  const clock = new THREE.Clock();
  let heroVisible = true;
  new IntersectionObserver(([en]) => (heroVisible = en.isIntersecting)).observe(hero);

  function frame() {
    requestAnimationFrame(frame);
    const t = reduceMotion ? 0 : clock.getElapsedTime();
    const scroll = window.scrollY;
    const heroH = hero.offsetHeight || vh;
    const p = Math.min(1, scroll / heroH);

    mouse.lerp(target, 0.06);
    canvas.style.opacity = String(1 - 0.45 * p);

    // background drifts with scroll for depth
    bg.rotation.y = t * 0.01 + mouse.x * 0.04;
    bg.rotation.x = mouse.y * 0.03;
    bg.position.y = scroll * 0.002;
    floaters.forEach(f => {
      f.rotation.x += 0.004 * f.userData.speed; f.rotation.y += 0.006 * f.userData.speed;
      f.position.y = f.userData.baseY + Math.sin(t * f.userData.speed + f.userData.phase) * 0.6;
    });

    if (heroVisible) {
      world.visible = true;
      placeWorld();
      tilt.rotation.y = mouse.x * 0.35;
      tilt.rotation.x = mouse.y * 0.18;
      phone.rotation.y = -0.32 + Math.sin(t * 0.45) * 0.22 + p * 2.4;
      phone.rotation.x = 0.06 + Math.sin(t * 0.3) * 0.04;
      phone.position.y = Math.sin(t * 0.8) * 0.12;
      orbit.rotation.y = t * 0.16 + p * 1.5;
      orbit.rotation.z = Math.sin(t * 0.2) * 0.05;
      const spread = 1 + p * 0.5;
      tiles.forEach(({ holder, tile }, i) => {
        const a = holder.userData.angle, R = holder.userData.r * spread;
        holder.position.set(Math.cos(a) * R, Math.sin(t * 1.1 + holder.userData.bob) * 0.18, Math.sin(a) * R);
        // keep each icon facing the camera so it stays readable
        holder.quaternion.copy(orbit.getWorldQuaternion(new THREE.Quaternion()).invert());
        tile.rotation.z = Math.sin(t + i) * 0.08;
        const s = i === hovered ? 1.25 : 1;
        tile.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
      });
      ringA.rotation.z = t * 0.1; ringB.rotation.z = -t * 0.07;
    } else {
      world.visible = false;
    }
    renderer.render(scene, camera);
  }
  frame();
}
