// ===== Nexora Studios — main site script =====

// App list, icons, screenshots, descriptions, downloads and ratings all come from
// js/games-data.js, which is refreshed automatically from Google Play every day.
const GAMES = Array.isArray(window.GAMES_DATA) ? window.GAMES_DATA : [];
window.NEXORA_GAMES = GAMES;

const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const playUrl = g => `https://play.google.com/store/apps/details?id=${g.id}`;
const paragraphs = text => (text || "").split("\n").map(t => t.trim()).filter(Boolean);
// "5K+" -> 5000
const toNum = d => { const m = String(d || "").match(/([\d.,]+)\s*([KMB])?/i); return m ? parseFloat(m[1].replace(/,/g, "")) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || "").toUpperCase()] || 1) : 0; };
const short = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : n >= 1e3 ? +(n / 1e3).toFixed(1) + "K" : String(n);
const stars = g => g.rating ? `<span class="star">★</span> ${g.rating.toFixed(1)}${g.ratingCount ? ` <small>(${short(g.ratingCount)})</small>` : ""}` : `<span class="new">New</span>`;
const meta = g => `<div class="meta"><span title="Downloads on Google Play"><svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>${g.downloads || "—"}</span><span title="Google Play rating">${stars(g)}</span></div>`;
const summary = text => paragraphs(text).find(t => t.length > 60) || "";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover)").matches;

const PLAY_SVG = `<svg viewBox="0 0 24 24"><path fill="#34d399" d="M3.6 1.8 13.8 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z"/><path fill="#fbbf24" d="m17.1 8.7-3.3 3.3 3.3 3.3 3.8-2.2c.7-.4.7-1.4 0-1.8z"/><path fill="#60a5fa" d="M3.6 1.8c.3-.2.8-.2 1.2 0l12.3 6.9-3.3 3.3z"/><path fill="#f87171" d="M13.8 12l3.3 3.3-12.3 6.9c-.4.2-.9.2-1.2 0z"/></svg>`;

/* ---------- App details pop-up ---------- */
function openGame(i) {
  const g = GAMES[i];
  const modal = document.getElementById("game-modal");
  if (!g || !modal) return;
  modal.querySelector(".modal-body").innerHTML = `
    <div class="modal-head">
      <img src="${g.icon}" alt="" width="92" height="92" />
      <div><h3 id="modal-title">${esc(g.title || g.name)}</h3><span class="tag">Nexora Studios · ${g.tag}</span>${meta(g)}</div>
    </div>
    <div class="shots">${(g.screenshots || []).map((src, n) => `<img src="${src}" alt="${esc(g.name)} screenshot ${n + 1}" loading="lazy" />`).join("")}</div>
    <div class="desc">${paragraphs(g.description).map(p => `<p>${esc(p)}</p>`).join("")}</div>
    <div class="modal-acts">
      <a class="btn btn-primary" href="${playUrl(g)}" target="_blank" rel="noopener">${PLAY_SVG} Get it on Google Play</a>
      <span class="soon">App Store · Coming soon</span>
    </div>
    ${g.updated ? `<p class="source">Downloads, rating, screenshots and description from Google Play · updated ${new Date(g.updated).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</p>` : ""}`;
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-box").scrollTop = 0;
  modal.querySelector(".modal-close").focus({ preventScroll: true });
}
window.openGame = openGame;
function closeGame() {
  const modal = document.getElementById("game-modal");
  if (!modal) return;
  modal.classList.remove("open");
  document.body.style.overflow = "";
}
function initModal() {
  const modal = document.getElementById("game-modal");
  if (!modal) return;
  modal.addEventListener("click", e => { if (e.target === modal) closeGame(); });
  modal.querySelector(".modal-close").addEventListener("click", closeGame);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeGame(); });
}

/* ---------- 3D carousel ---------- */
function initCarousel() {
  const ring = document.getElementById("ring");
  const stage = document.getElementById("ring-stage");
  const dotsEl = document.getElementById("ring-dots");
  if (!ring) return;

  ring.innerHTML = GAMES.map((g, i) => `
    <article class="app-card" data-i="${i}">
      <div class="shot"><img src="${(g.screenshots || [])[0] || g.icon}" alt="" loading="lazy" draggable="false" /></div>
      <div class="head"><img src="${g.icon}" alt="${esc(g.name)} icon" draggable="false" /><div><span class="tag">${g.tag}</span><h3>${esc(g.name)}</h3></div></div>
      ${meta(g)}
      <p>${esc(summary(g.description))}</p>
      <div class="acts">
        <button class="more-btn" data-open="${i}">More Details</button>
        <a class="gp-btn" href="${playUrl(g)}" target="_blank" rel="noopener" draggable="false">${PLAY_SVG} Google Play</a>
      </div>
    </article>`).join("") + `
    <article class="app-card soon-card" data-i="${GAMES.length}">
      <div class="plus">+</div>
      <span class="tag">In development</span>
      <h3 style="margin:6px 0 10px">More apps &amp; games coming soon</h3>
      <p>We're building new apps and games for Android and iOS. Tell us what you'd love to see next!</p>
      <a class="more-btn" href="#contact" draggable="false">Share your idea &rarr;</a>
    </article>`;

  dotsEl.innerHTML = GAMES.map((g, i) => `<button class="ring-dot" data-go="${i}" aria-label="${esc(g.name)}"><img src="${g.icon}" alt="" /></button>`).join("") +
    `<button class="ring-dot plus" data-go="${GAMES.length}" aria-label="Coming soon">+</button>`;

  const cards = [...ring.children];
  const dots = [...dotsEl.children];
  const n = cards.length, step = 360 / n;
  let radius = 0, rot = 0, index = 0;

  function layout() {
    const w = ring.offsetWidth;
    radius = Math.round(w / 2 / Math.tan(Math.PI / n)) + 30;
    cards.forEach((c, i) => (c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`));
    render();
  }
  function render() {
    ring.style.transform = `translateZ(${-radius}px) rotateY(${-rot}deg)`;
    index = ((Math.round(rot / step) % n) + n) % n;
    cards.forEach((c, i) => {
      let d = Math.abs(((i * step - rot) % 360 + 540) % 360 - 180);
      c.style.filter = `brightness(${1 - Math.min(d, 120) / 220})`;
      c.classList.toggle("front", i === index);
    });
    dots.forEach((d, i) => d.classList.toggle("on", i === index));
  }
  function goTo(i) {
    let target = i * step;
    let diff = ((target - rot) % 360 + 540) % 360 - 180;
    rot += diff;
    ring.style.transition = "transform .9s cubic-bezier(.2,.8,.2,1)";
    render();
  }
  const next = () => goTo(index + 1), prev = () => goTo(index - 1);

  document.getElementById("ring-next").addEventListener("click", () => { next(); pause(); });
  document.getElementById("ring-prev").addEventListener("click", () => { prev(); pause(); });
  dotsEl.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) { goTo(+b.dataset.go); pause(); } });

  // drag / swipe
  let dragging = false, startX = 0, startRot = 0, moved = 0;
  stage.addEventListener("pointerdown", e => {
    if (e.target.closest("a, button")) return;
    dragging = true; moved = 0; startX = e.clientX; startRot = rot;
    ring.style.transition = "none"; stage.classList.add("dragging");
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
    rot = startRot - dx * 0.32; render();
  });
  const end = e => {
    if (!dragging) return;
    dragging = false; stage.classList.remove("dragging");
    if (moved < 6) {
      const card = document.elementFromPoint(e.clientX, e.clientY)?.closest(".app-card");
      if (card) { const i = +card.dataset.i; i === index && i < GAMES.length ? openGame(i) : goTo(i); }
      else goTo(index);
    } else goTo(Math.round(rot / step));
    pause();
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  ring.addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) openGame(+b.dataset.open); });

  // keyboard
  stage.tabIndex = 0;
  stage.addEventListener("keydown", e => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); });

  // auto-rotate while visible
  let paused = false, visible = false, timer;
  function pause() { paused = true; clearTimeout(timer); timer = setTimeout(() => (paused = false), 6000); }
  stage.addEventListener("mouseenter", () => (paused = true));
  stage.addEventListener("mouseleave", () => (paused = false));
  new IntersectionObserver(([en]) => (visible = en.isIntersecting), { threshold: 0.3 }).observe(stage);
  if (!reduceMotion) setInterval(() => { if (visible && !paused && !dragging && !document.querySelector(".modal.open")) next(); }, 3200);

  window.addEventListener("resize", layout);
  layout();
}

/* ---------- 3D tilt cards ---------- */
function initTilt() {
  if (!canHover || reduceMotion) return;
  document.querySelectorAll(".tilt").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 16}deg) translateZ(8px)`;
      card.style.setProperty("--gx", `${x * 100}%`);
      card.style.setProperty("--gy", `${y * 100}%`);
    });
    card.addEventListener("mouseleave", () => (card.style.transform = ""));
  });
}

/* ---------- Small extras ---------- */
function initMarquee() {
  const el = document.getElementById("marquee");
  if (!el) return;
  const words = [...GAMES.map(g => g.name), "Mobile Apps", "Mobile Games", "Made in India"];
  const half = words.map(w => `<span>${esc(w)}</span>`).join("");
  el.innerHTML = half + half;
}
function initCube() {
  const faces = ["f1", "f2", "f3", "f4"];
  faces.forEach((f, i) => {
    const el = document.querySelector(`#cube .${f}`);
    const g = GAMES[[0, 2, 5, 6][i]];
    if (el && g) el.innerHTML = `<img src="${g.icon}" alt="" />`;
  });
}
function initNav() {
  const nav = document.querySelector(".nav");
  const btn = document.querySelector(".menu-btn");
  if (!nav) return;
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (btn) {
    btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    nav.querySelectorAll(".nav-links a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
  }
}
function initReveal() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
}

function initStats() {
  const total = GAMES.reduce((s, g) => s + toNum(g.downloads), 0);
  const rated = GAMES.filter(g => g.rating);
  const set = (k, v) => document.querySelectorAll(`[data-stat="${k}"]`).forEach(el => (el.textContent = v));
  set("apps", GAMES.length);
  if (total) set("downloads", short(total) + "+");
  if (rated.length) {
    const avg = rated.reduce((s, g) => s + g.rating * (g.ratingCount || 1), 0) / rated.reduce((s, g) => s + (g.ratingCount || 1), 0);
    set("rating", avg.toFixed(1) + "★");
    document.querySelectorAll("[data-stat-label=rating]").forEach(el => (el.textContent = "Average rating"));
  }
}

initStats();
initModal();
initCarousel();
initTilt();
initMarquee();
initCube();
initNav();
initReveal();
document.querySelectorAll(".year").forEach(y => (y.textContent = new Date().getFullYear()));

// Direct link to an app, e.g. index.html#game-hearts
const linked = GAMES.findIndex(g => location.hash === "#game-" + g.key);
if (linked >= 0) openGame(linked);
