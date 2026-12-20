// ===== Nexora Studios — themes =====
// Loaded in <head> on every page so the saved theme applies before the page paints.
(function () {
  const THEMES = [
    { id: "aurora",   name: "Aurora",   accent: "#1dc7b7", bg: "#0b1112" },
    { id: "lagoon",   name: "Lagoon",   accent: "#38bdf8", bg: "#0a1017" },
    { id: "indigo",   name: "Indigo",   accent: "#a5b4fc", bg: "#0c0d17" },
    { id: "plum",     name: "Plum",     accent: "#c084fc", bg: "#110c17" },
    { id: "rose",     name: "Rose",     accent: "#f472b6", bg: "#140b11" },
    { id: "ember",    name: "Ember",    accent: "#fd7d00", bg: "#130e0a" },
    { id: "gold",     name: "Gold",     accent: "#d4af37", bg: "#12100a" },
    { id: "forest",   name: "Forest",   accent: "#5ba66e", bg: "#0b120d" },
    { id: "oled",     name: "OLED",     accent: "#ededed", bg: "#000000" },
    { id: "paper",    name: "Paper",    accent: "#0f766e", bg: "#f5f2ea", light: true },
    { id: "sage",     name: "Sage",     accent: "#3f7d4f", bg: "#eef2ec", light: true },
    { id: "blossom",  name: "Blossom",  accent: "#be3a74", bg: "#f8eef1", light: true },
  ];

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => "#" + a.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  const rgba = (h, a) => `rgba(${hex(h).join(",")},${a})`;

  function apply(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    const ink = t.light ? "#1b1b19" : "#ededed";
    const s = document.documentElement.style;
    s.setProperty("--accent", t.accent);
    s.setProperty("--accent-ink", t.light || t.id === "oled" ? (t.id === "oled" ? "#000000" : "#ffffff") : mix(t.accent, "#000000", 0.82));
    s.setProperty("--bg", t.bg);
    s.setProperty("--bg-glow", rgba(t.accent, t.light ? 0.12 : 0.16));
    s.setProperty("--surface", mix(t.bg, t.light ? "#ffffff" : t.accent, t.light ? 0.6 : 0.035));
    s.setProperty("--elev", mix(t.bg, t.light ? "#ffffff" : t.accent, t.light ? 0.85 : 0.07));
    s.setProperty("--border", mix(t.bg, ink, t.light ? 0.13 : 0.13));
    s.setProperty("--text", ink);
    s.setProperty("--muted", mix(ink, t.bg, 0.33));
    s.setProperty("--faint", mix(ink, t.bg, 0.5));
    s.setProperty("--phone", t.light ? mix(t.bg, "#ffffff", 0.5) : mix(t.bg, "#000000", 0.45));
    document.documentElement.style.colorScheme = t.light ? "light" : "dark";
    try { localStorage.setItem("nexora-theme", t.id); } catch (e) {}
    document.querySelectorAll(".swatch").forEach(b => b.classList.toggle("on", b.dataset.id === t.id));
    const n = document.querySelector(".theme-bar .name");
    if (n) n.textContent = `${t.name} · ${t.light ? "Light" : "Dark"}`;
  }

  let saved = "aurora";
  try { saved = localStorage.getItem("nexora-theme") || "aurora"; } catch (e) {}
  apply(saved);

  document.addEventListener("DOMContentLoaded", () => {
    const bar = document.createElement("div");
    bar.className = "theme-bar";
    bar.innerHTML = `<span class="msg">Pick a colour and the whole site follows, the phone included.</span>
      <div class="swatches" role="group" aria-label="Colour theme">${THEMES.map(t =>
        `<button class="swatch" data-id="${t.id}" style="--c:${t.light ? t.bg : t.accent};${t.light ? `box-shadow: inset 0 0 0 5px ${t.accent}` : ""}" title="${t.name}" aria-label="${t.name} theme"></button>`).join("")}</div>
      <span class="name"></span>`;
    document.body.appendChild(bar);
    bar.addEventListener("click", e => { const b = e.target.closest(".swatch"); if (b) apply(b.dataset.id); });
    apply(saved);
  });
})();
