// ===== Nexora Studios — 3D hero: floating playing cards (Three.js) =====
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas = document.getElementById("hero-canvas");
if (canvas) {
  try { init(); } catch (e) { console.warn("3D scene unavailable:", e); }
}

function makeFace(rank, suit, red) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 356;
  const x = c.getContext("2d");
  x.fillStyle = "#fdfcff";
  roundRect(x, 0, 0, 256, 356, 22); x.fill();
  x.strokeStyle = "#d8d3ee"; x.lineWidth = 6; roundRect(x, 8, 8, 240, 340, 16); x.stroke();
  x.fillStyle = red ? "#dc2626" : "#111827";
  x.font = "bold 46px Arial"; x.textAlign = "left";
  x.fillText(rank, 22, 64);
  x.font = "40px Arial"; x.fillText(suit, 24, 106);
  x.save(); x.translate(256, 356); x.rotate(Math.PI);
  x.font = "bold 46px Arial"; x.fillText(rank, 22, 64);
  x.font = "40px Arial"; x.fillText(suit, 24, 106);
  x.restore();
  x.font = "150px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(suit, 128, 186);
  return tex(c);
}

function makeBack() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 356;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 256, 356);
  g.addColorStop(0, "#7c3aed"); g.addColorStop(1, "#0891b2");
  x.fillStyle = g; roundRect(x, 0, 0, 256, 356, 22); x.fill();
  x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 5; roundRect(x, 14, 14, 228, 328, 14); x.stroke();
  x.strokeStyle = "rgba(255,255,255,.15)"; x.lineWidth = 2;
  for (let i = -356; i < 356; i += 18) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 356, 356); x.stroke(); }
  x.fillStyle = "#fff"; x.font = "bold 120px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText("N", 128, 178);
  return tex(c);
}

function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07060f, 8, 22);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const p1 = new THREE.PointLight(0x8b5cf6, 60, 30); p1.position.set(5, 4, 6); scene.add(p1);
  const p2 = new THREE.PointLight(0x22d3ee, 50, 30); p2.position.set(-4, -3, 5); scene.add(p2);

  const backTex = makeBack();
  const specs = [
    ["A", "♠", false], ["K", "♥", true], ["Q", "♦", true], ["J", "♣", false],
    ["10", "♥", true], ["8", "♠", false], ["A", "♦", true], ["3", "♣", false],
  ];

  const geo = new THREE.BoxGeometry(1.6, 2.22, 0.02);
  const edge = new THREE.MeshStandardMaterial({ color: 0xeeeeee });
  const group = new THREE.Group();
  scene.add(group);
  const cards = [];
  const wide = () => window.innerWidth > 760;

  specs.forEach((s, i) => {
    const face = new THREE.MeshStandardMaterial({ map: makeFace(...s), roughness: 0.4, metalness: 0.1 });
    const back = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.35, metalness: 0.2 });
    const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, face, back]);
    const angle = (i / specs.length) * Math.PI * 2;
    const radius = 3 + (i % 3) * 0.9;
    mesh.userData = {
      angle, radius,
      y: (Math.random() - 0.5) * 4,
      speed: 0.12 + Math.random() * 0.1,
      spin: (Math.random() - 0.5) * 0.8,
      bob: Math.random() * Math.PI * 2,
    };
    mesh.rotation.set(Math.random(), Math.random() * Math.PI, Math.random() * 0.5);
    group.add(mesh); cards.push(mesh);
  });

  // Floating 3D app icons (real Nexora Studios app icons)
  const loader = new THREE.TextureLoader();
  const iconGeo = new THREE.BoxGeometry(1.35, 1.35, 0.12);
  const iconEdge = new THREE.MeshStandardMaterial({ color: 0x2a2450, metalness: 0.5, roughness: 0.3 });
  ["callbreak", "crazy8", "hearts", "teendopanch", "bhabhi", "scopaking", "mindi"].forEach((name, i) => {
    const t = loader.load(`images/icons/${name}.png`);
    t.colorSpace = THREE.SRGBColorSpace;
    const front = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.1 });
    const mesh = new THREE.Mesh(iconGeo, [iconEdge, iconEdge, iconEdge, iconEdge, front, front]);
    mesh.userData = {
      angle: (i / 7) * Math.PI * 2 + 0.45,
      radius: 2.2 + (i % 2) * 1.6,
      y: (Math.random() - 0.5) * 3.5,
      speed: 0.1 + Math.random() * 0.08,
      spin: (Math.random() - 0.5) * 0.4,
      bob: Math.random() * Math.PI * 2,
    };
    group.add(mesh); cards.push(mesh);
  });

  // particles
  const pGeo = new THREE.BufferGeometry();
  const N = 500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 30;
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xb9a7ff, size: 0.04, transparent: true, opacity: 0.8 }));
  scene.add(stars);

  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", e => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    group.position.x = wide() ? 3.2 : 0;
    group.scale.setScalar(wide() ? 1 : 0.7);
  }
  window.addEventListener("resize", resize);
  resize();

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = reduce ? 0 : clock.getElapsedTime();
    cards.forEach(m => {
      const d = m.userData;
      const a = d.angle + t * d.speed;
      m.position.set(Math.cos(a) * d.radius, d.y + Math.sin(t + d.bob) * 0.35, Math.sin(a) * d.radius - 1);
      m.rotation.y += reduce ? 0 : 0.004 + d.spin * 0.01;
      m.rotation.x = Math.sin(t * 0.5 + d.bob) * 0.4;
    });
    stars.rotation.y = t * 0.02;
    group.rotation.x += (mouse.y * 0.25 - group.rotation.x) * 0.05;
    group.rotation.y += (mouse.x * 0.4 - group.rotation.y) * 0.05;
    renderer.render(scene, camera);
  }
  tick();
}
