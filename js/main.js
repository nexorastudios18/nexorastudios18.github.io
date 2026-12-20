// ===== Nexora Studios — main site script =====

const GAMES = [
  { key: "callbreak", name: "Callbreak", id: "com.kaal.callbreak", tag: "Trick-taking" },
  { key: "crazy8", name: "Crazy 8", id: "com.kaal.crazy8", tag: "Shedding" },
  { key: "hearts", name: "Hearts", id: "com.kaal.hearts", tag: "Trick-taking" },
  { key: "teendopanch", name: "Teen Do Panch", id: "com.kaal.teendopanch", tag: "3-2-5" },
  { key: "bhabhi", name: "Bhabhi", id: "com.kaal.bhabhi", tag: "Shedding" },
  { key: "scopaking", name: "Scopa King", id: "com.kaal.scopaking", tag: "Fishing" },
  { key: "mindi", name: "Mindi", id: "com.kaal.mindi", tag: "Team trick-taking" },
].map(g => ({ ...g, ...(window.GAMES_DATA || {})[g.key] }));

const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const playUrl = g => `https://play.google.com/store/apps/details?id=${g.id}`;
function summary(text) {
  const para = (text || "").split("\n").map(t => t.trim()).find(t => t.length > 60) || "";
  return para.length > 150 ? para.slice(0, 147).replace(/\s+\S*$/, "") + "…" : para;
}

const PLAY_SVG = `<svg viewBox="0 0 24 24"><path fill="#34d399" d="M3.6 1.8 13.8 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z"/><path fill="#fbbf24" d="m17.1 8.7-3.3 3.3 3.3 3.3 3.8-2.2c.7-.4.7-1.4 0-1.8z"/><path fill="#60a5fa" d="M3.6 1.8c.3-.2.8-.2 1.2 0l12.3 6.9-3.3 3.3z"/><path fill="#f87171" d="M13.8 12l3.3 3.3-12.3 6.9c-.4.2-.9.2-1.2 0z"/></svg>`;
const APPLE_SVG = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3.1-1.5z"/></svg>`;

function storeButtons(g) {
  return `<div class="store-btns">
        <a class="store play" href="${playUrl(g)}" target="_blank" rel="noopener">
          ${PLAY_SVG}<span><small>GET IT ON</small>Google Play</span>
        </a>
        <span class="store apple" title="Coming soon to the App Store">
          ${APPLE_SVG}<span><small>Download on the</small>App Store</span><span class="soon">Coming Soon</span>
        </span>
      </div>`;
}

function renderGames() {
  const grid = document.getElementById("games-grid");
  if (!grid) return;
  grid.innerHTML = GAMES.map((g, i) => `
    <article class="game-card reveal">
      <div class="glare"></div>
      <img class="game-icon" src="${g.icon}" alt="${esc(g.name)} app icon" width="84" height="84" loading="lazy" />
      <span class="tag">${g.tag}</span>
      <h3>${esc(g.name)}</h3>
      <p>${esc(summary(g.description))}</p>
      <button class="details-btn" data-game="${i}">More Details &rarr;</button>
      ${storeButtons(g)}
    </article>`).join("") + `
    <article class="game-card soon-card reveal">
      <div class="soon-icon">+</div>
      <span class="tag">In development</span>
      <h3>More apps &amp; games coming soon</h3>
      <p>We're working on new apps and games for Android and iOS. Stay tuned, or tell us what you'd like us to build next!</p>
      <a class="details-btn" href="#contact">Share your idea &rarr;</a>
    </article>`;
  grid.querySelectorAll("button.details-btn").forEach(b => b.addEventListener("click", () => openGame(+b.dataset.game)));
}

// Game details pop-up: screenshots + full Google Play description
function openGame(i) {
  const g = GAMES[i];
  const modal = document.getElementById("game-modal");
  const body = modal.querySelector(".modal-body");
  const paras = (g.description || "").split(/\n\s*\n|\n/).map(t => t.trim()).filter(Boolean);
  body.innerHTML = `
    <div class="modal-head">
      <img src="${g.icon}" alt="" width="96" height="96" />
      <div>
        <h3 id="modal-title">${esc(g.title || g.name)}</h3>
        <span class="tag">Nexora Studios · ${g.tag}</span>
      </div>
    </div>
    <div class="shots">${(g.screenshots || []).map((src, n) =>
      `<img src="${src}" alt="${esc(g.name)} screenshot ${n + 1}" loading="lazy" />`).join("")}</div>
    <div class="desc">${paras.map(p => `<p>${esc(p)}</p>`).join("")}</div>
    ${storeButtons(g)}`;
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

// 3D tilt effect on cards
function initTilt() {
  if (window.matchMedia("(hover: none)").matches) return;
  document.querySelectorAll(".game-card").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(1000px) rotateY(${(x - 0.5) * 18}deg) rotateX(${(0.5 - y) * 18}deg) translateZ(10px)`;
      card.style.setProperty("--gx", `${x * 100}%`);
      card.style.setProperty("--gy", `${y * 100}%`);
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });
}

// Reveal on scroll
function initReveal() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
}

// Mobile menu
function initMenu() {
  const btn = document.querySelector(".menu-btn");
  const links = document.querySelector(".nav-links");
  if (!btn || !links) return;
  btn.addEventListener("click", () => links.classList.toggle("open"));
  links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => links.classList.remove("open")));
}

renderGames();
initModal();
// Direct link to a game, e.g. index.html#game-hearts
const linked = GAMES.findIndex(g => location.hash === "#game-" + g.key);
if (linked >= 0) openGame(linked);
initTilt();
initReveal();
initMenu();
const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();
