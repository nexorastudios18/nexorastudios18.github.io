// ===== Nexora Studios — main site script =====

const GAMES = [
  { name: "Callbreak", id: "com.kaal.callbreak", tag: "Trick-taking", icon: "&#9824;", colors: ["#7c3aed", "#4c1d95"],
    desc: "The popular trick-taking game of bids and spades. Call your tricks, break your rivals." },
  { name: "Crazy 8", id: "com.kaal.crazy8", tag: "Shedding", icon: "8", colors: ["#f97316", "#c2410c"],
    desc: "Match by suit or number, play your eights wisely and be the first to empty your hand." },
  { name: "Hearts", id: "com.kaal.hearts", tag: "Trick-taking", icon: "&#9829;", colors: ["#ef4444", "#991b1b"],
    desc: "Avoid the hearts and the Queen of Spades — or go for the bold move and shoot the moon." },
  { name: "Teen Do Panch", id: "com.kaal.teendopanch", tag: "3-2-5", icon: "3·2·5", small: true, colors: ["#0ea5e9", "#075985"],
    desc: "The classic Indian 3-2-5 card game. Pick your trump and make your target tricks." },
  { name: "Bhabhi", id: "com.kaal.bhabhi", tag: "Shedding", icon: "&#9827;", colors: ["#10b981", "#065f46"],
    desc: "Get rid of all your cards and don't be the last one left holding them — don't be the Bhabhi!" },
  { name: "Scopa King", id: "com.kaal.scopaking", tag: "Fishing", icon: "&#9813;", colors: ["#eab308", "#a16207"],
    desc: "The famous Italian fishing card game. Capture cards from the table and sweep for a Scopa." },
  { name: "Mindi", id: "com.kaal.mindi", tag: "Team trick-taking", icon: "&#9830;", colors: ["#ec4899", "#9d174d"],
    desc: "Team up with your partner and capture the tens (mindis) to win the round." },
];

const PLAY_SVG = `<svg viewBox="0 0 24 24"><path fill="#34d399" d="M3.6 1.8 13.8 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z"/><path fill="#fbbf24" d="m17.1 8.7-3.3 3.3 3.3 3.3 3.8-2.2c.7-.4.7-1.4 0-1.8z"/><path fill="#60a5fa" d="M3.6 1.8c.3-.2.8-.2 1.2 0l12.3 6.9-3.3 3.3z"/><path fill="#f87171" d="M13.8 12l3.3 3.3-12.3 6.9c-.4.2-.9.2-1.2 0z"/></svg>`;
const APPLE_SVG = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3.1-1.5z"/></svg>`;

function renderGames() {
  const grid = document.getElementById("games-grid");
  if (!grid) return;
  grid.innerHTML = GAMES.map(g => `
    <article class="game-card reveal">
      <div class="glare"></div>
      <div class="game-icon" style="background:linear-gradient(135deg, ${g.colors[0]}, ${g.colors[1]});${g.small ? "font-size:1.3rem;font-weight:800" : ""}">${g.icon}</div>
      <span class="tag">${g.tag}</span>
      <h3>${g.name}</h3>
      <p>${g.desc}</p>
      <div class="store-btns">
        <a class="store play" href="https://play.google.com/store/apps/details?id=${g.id}" target="_blank" rel="noopener">
          ${PLAY_SVG}<span><small>GET IT ON</small>Google Play</span>
        </a>
        <span class="store apple" title="Coming soon to the App Store">
          ${APPLE_SVG}<span><small>Download on the</small>App Store</span><span class="soon">Coming Soon</span>
        </span>
      </div>
    </article>`).join("");
}

// 3D tilt effect on cards
function initTilt() {
  if (window.matchMedia("(hover: none)").matches) return;
  document.querySelectorAll(".game-card").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.transform = `rotateY(${(x - 0.5) * 18}deg) rotateX(${(0.5 - y) * 18}deg) translateZ(10px)`;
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
initTilt();
initReveal();
initMenu();
const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();
