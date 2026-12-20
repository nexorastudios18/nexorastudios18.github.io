// ===== Nexora Studios — main site script =====

const GAMES = [
  { key: "callbreak", name: "Callbreak", id: "com.kaal.callbreak", tag: "Card game" },
  { key: "crazy8", name: "Crazy 8", id: "com.kaal.crazy8", tag: "Card game" },
  { key: "hearts", name: "Hearts", id: "com.kaal.hearts", tag: "Card game" },
  { key: "teendopanch", name: "Teen Do Panch", id: "com.kaal.teendopanch", tag: "Card game" },
  { key: "bhabhi", name: "Bhabhi", id: "com.kaal.bhabhi", tag: "Card game" },
  { key: "scopaking", name: "Scopa King", id: "com.kaal.scopaking", tag: "Card game" },
  { key: "mindi", name: "Mindi", id: "com.kaal.mindi", tag: "Card game" },
].map(g => ({ ...g, ...(window.GAMES_DATA || {})[g.key] }));

const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const playUrl = g => `https://play.google.com/store/apps/details?id=${g.id}`;
const paragraphs = text => (text || "").split("\n").map(t => t.trim()).filter(Boolean);
function summary(text, max = 150) {
  const para = paragraphs(text).find(t => t.length > 60) || "";
  return para.length > max ? para.slice(0, max - 3).replace(/\s+\S*$/, "") + "…" : para;
}

const PLAY_SVG = `<svg viewBox="0 0 24 24"><path fill="#34d399" d="M3.6 1.8 13.8 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z"/><path fill="#fbbf24" d="m17.1 8.7-3.3 3.3 3.3 3.3 3.8-2.2c.7-.4.7-1.4 0-1.8z"/><path fill="#60a5fa" d="M3.6 1.8c.3-.2.8-.2 1.2 0l12.3 6.9-3.3 3.3z"/><path fill="#f87171" d="M13.8 12l3.3 3.3-12.3 6.9c-.4.2-.9.2-1.2 0z"/></svg>`;

/* ---------- Apps & games grid ---------- */
function renderGames() {
  const grid = document.getElementById("games-grid");
  if (!grid) return;
  grid.innerHTML = GAMES.map((g, i) => `
    <article class="game-card reveal">
      <img class="game-icon" src="${g.icon}" alt="${esc(g.name)} app icon" width="72" height="72" loading="lazy" />
      <span class="tag">${g.tag}</span>
      <h3>${esc(g.name)}</h3>
      <p>${esc(summary(g.description))}</p>
      <div class="card-actions">
        <button class="details-btn" data-game="${i}">More Details</button>
        <a class="play-btn" href="${playUrl(g)}" target="_blank" rel="noopener">${PLAY_SVG} Google Play</a>
      </div>
    </article>`).join("") + `
    <article class="game-card soon-card reveal">
      <div class="soon-icon">+</div>
      <span class="tag">In development</span>
      <h3>More apps &amp; games coming soon</h3>
      <p>We're working on new apps and games for Android and iOS. Tell us what you'd like us to build next!</p>
      <a class="details-btn" href="#contact">Share your idea &rarr;</a>
    </article>`;
  grid.querySelectorAll("button.details-btn").forEach(b => b.addEventListener("click", () => openGame(+b.dataset.game)));
}

/* ---------- Details pop-up ---------- */
function openGame(i) {
  const g = GAMES[i];
  const modal = document.getElementById("game-modal");
  if (!g || !modal) return;
  modal.querySelector(".modal-body").innerHTML = `
    <div class="modal-head">
      <img src="${g.icon}" alt="" width="88" height="88" />
      <div><h3 id="modal-title">${esc(g.title || g.name)}</h3><span class="tag">Nexora Studios · ${g.tag}</span></div>
    </div>
    <div class="shots">${(g.screenshots || []).map((src, n) => `<img src="${src}" alt="${esc(g.name)} screenshot ${n + 1}" loading="lazy" />`).join("")}</div>
    <div class="desc">${paragraphs(g.description).map(p => `<p>${esc(p)}</p>`).join("")}</div>
    <div class="card-actions">
      <a class="play-btn" href="${playUrl(g)}" target="_blank" rel="noopener">${PLAY_SVG} Get it on Google Play</a>
      <span class="details-btn" style="cursor:default;opacity:.7">App Store · Coming soon</span>
    </div>`;
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}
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

/* ---------- Interactive phone ---------- */
function initPhone() {
  const gridEl = document.getElementById("phone-grid");
  if (!gridEl) return;
  const views = { grid: document.getElementById("v-grid"), list: document.getElementById("v-list"), app: document.getElementById("v-app") };
  const segBtns = document.querySelectorAll(".seg button");
  let current = "grid", lastTab = "grid";

  gridEl.innerHTML = GAMES.map((g, i) => `
    <button class="app-tile${i === 0 ? " pulse" : ""}" data-i="${i}"><img src="${g.icon}" alt="" />${esc(g.name)}</button>`).join("") +
    `<a class="app-tile" href="#contact"><span class="plus">+</span>Coming soon</a>`;
  views.list.innerHTML = GAMES.map((g, i) => `
    <button class="list-row" data-i="${i}"><img src="${g.icon}" alt="" /><span><b>${esc(g.name)}</b><small>${g.tag}</small></span><span class="get">VIEW</span></button>`).join("");

  function show(name) {
    const order = ["grid", "list", "app"];
    Object.entries(views).forEach(([k, el]) => {
      el.classList.remove("hidden-left", "hidden-right");
      if (k !== name) el.classList.add(order.indexOf(k) < order.indexOf(name) ? "hidden-left" : "hidden-right");
    });
    current = name;
    if (name !== "app") { lastTab = name; segBtns.forEach(b => b.classList.toggle("on", b.dataset.view === name)); }
  }

  function openApp(i) {
    const g = GAMES[i];
    views.app.innerHTML = `
      <button class="back">&larr; Back</button>
      <div class="top"><img src="${g.icon}" alt="" /><div><h4>${esc(g.title || g.name)}</h4><small>Nexora Studios</small></div></div>
      <a class="install" href="${playUrl(g)}" target="_blank" rel="noopener">Get on Google Play</a>
      <div class="mini-shots">${(g.screenshots || []).slice(0, 5).map(s => `<img src="${s}" alt="" loading="lazy" />`).join("")}</div>
      <p>${esc(summary(g.description, 260))}</p>`;
    views.app.scrollTop = 0;
    views.app.querySelector(".back").addEventListener("click", () => show(lastTab));
    document.querySelectorAll(".app-tile.pulse").forEach(t => t.classList.remove("pulse"));
    show("app");
  }

  document.querySelector(".screen-body").addEventListener("click", e => {
    const t = e.target.closest("[data-i]");
    if (t) openApp(+t.dataset.i);
  });
  segBtns.forEach(b => b.addEventListener("click", () => show(b.dataset.view)));

  // live clock
  const clock = document.getElementById("clock");
  const tick = () => { const d = new Date(); clock.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
  tick(); setInterval(tick, 20000);

  // 3D tilt following the mouse
  const phone = document.getElementById("phone");
  const stage = document.querySelector(".phone-stage");
  if (window.matchMedia("(hover: hover)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    phone.style.transform = "rotateY(-14deg) rotateX(6deg)";
    window.addEventListener("pointermove", e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      phone.style.transform = `rotateY(${-8 + x * 22}deg) rotateX(${4 - y * 14}deg)`;
    });
  }
}

/* ---------- Page basics ---------- */
function initReveal() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
}
function initMenu() {
  const btn = document.querySelector(".menu-btn");
  const links = document.querySelector(".nav-links");
  if (!btn || !links) return;
  btn.addEventListener("click", () => links.classList.toggle("open"));
  links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
}

renderGames();
initModal();
initPhone();
initReveal();
initMenu();
document.querySelectorAll(".year").forEach(y => (y.textContent = new Date().getFullYear()));

// Direct link to a game, e.g. index.html#game-hearts
const linked = GAMES.findIndex(g => location.hash === "#game-" + g.key);
if (linked >= 0) openGame(linked);
