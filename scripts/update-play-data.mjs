// Updates the website's app data from Google Play.
//
// For every app in data/apps.json it reads the public Google Play page and saves:
//   - name, full description, downloads ("5K+"), star rating and number of ratings
//   - the app icon        -> images/icons/<key>.png
//   - phone screenshots   -> images/screens/<key>-<n>.jpg
// and writes everything to js/games-data.js, which the website reads.
//
// If Google Play can't be read for an app, that app keeps its previous data.
// The file is only rewritten when something actually changed.
//
// Run locally:  node scripts/update-play-data.mjs
// Runs daily on GitHub via .github/workflows/update-play-data.yml
import { readFile, writeFile, readdir, unlink, mkdir, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import vm from "node:vm";

const ROOT = new URL("../", import.meta.url);
const path = p => new URL(p, ROOT);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

const apps = JSON.parse(await readFile(path("data/apps.json"), "utf8"));
const previous = await loadPrevious();

// Text on the Play listings that should read differently on this website.
const REPLACE = [
  [/help\.kaal@gmail\.com/gi, "help.nxora@gmail.com"],
  [/\bby Kaal\b/g, "by Nexora Studios"],
];
const fixText = t => REPLACE.reduce((s, [a, b]) => s.replace(a, b), t || "");

const decode = s => s
  .replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .trim();

async function loadPrevious() {
  try {
    const src = await readFile(path("js/games-data.js"), "utf8");
    const ctx = { window: {} };
    vm.runInNewContext(src, ctx);
    const d = ctx.window.GAMES_DATA || {};
    return Array.isArray(d) ? Object.fromEntries(d.map(a => [a.key, a])) : d;
  } catch { return {}; }
}

async function fetchBuf(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${r.status} for ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

// width/height of a JPEG or PNG, read from its header
function imageSize(b) {
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return { w: 0, h: 0 };
}

// A short fingerprint of the image's Google Play address. When you upload a new image in
// Play Console its address changes, so this tells us when to download it again.
const version = x => createHash("sha1").update(x).digest("hex").slice(0, 8);
const exists = p => access(path(p)).then(() => true, () => false);

function parse(html) {
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m => { try { return JSON.parse(m[1]); } catch { return null; } })
    .find(j => j && j["@type"] === "SoftwareApplication") || {};
  const title = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || ld.name || "");
  const descHtml = (html.match(/data-g-id="description"[^>]*>([\s\S]*?)<\/div>/) || [])[1];
  const description = descHtml ? decode(descHtml) : (ld.description || "");
  const icon = ld.image || (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
  const screenshots = [...new Set([...html.matchAll(/<img[^>]*src="(https:\/\/play-lh\.googleusercontent\.com\/[^"=]+)[^"]*"[^>]*alt="Screenshot \d+ of \d+"/g)].map(m => m[1]))];
  const downloads = (html.match(/>([0-9][0-9.,]*[KMB]?\+)<\/div><div[^>]*>Downloads/) || [])[1] || null;
  const agg = ld.aggregateRating || {};
  const rating = agg.ratingValue ? Math.round(parseFloat(agg.ratingValue) * 10) / 10 : null;
  const ratingCount = agg.ratingCount ? parseInt(agg.ratingCount, 10) : null;
  return { title, description, icon: icon && icon.split("=")[0], screenshots, downloads, rating, ratingCount };
}

async function updateApp(app) {
  const prev = previous[app.key] || {};
  const url = `https://play.google.com/store/apps/details?id=${app.id}&hl=en&gl=US`;
  let info;
  try {
    const html = (await fetchBuf(url)).toString("utf8");
    info = parse(html);
    if (!info.title || !info.icon) throw new Error("page did not contain app details");
  } catch (e) {
    console.log(`::warning::${app.key}: could not read Google Play (${e.message}); keeping previous data`);
    return { ...prev, ...app };
  }

  // icon
  let icon = prev.icon;
  const iconFile = `images/icons/${app.key}.png`, iconV = version(info.icon);
  try {
    if (prev.icon !== `${iconFile}?v=${iconV}` || !(await exists(iconFile))) {
      await writeFile(path(iconFile), await fetchBuf(`${info.icon}=s256`));
      console.log(`${app.key}: new icon`);
    }
    icon = `${iconFile}?v=${iconV}`;
  } catch (e) { console.log(`::warning::${app.key}: icon download failed (${e.message})`); }

  // screenshots: keep the phone set (same shape as the first one), drop tablet shots
  let screenshots = prev.screenshots || [];
  const shotsV = version(info.screenshots.join(","));
  const unchanged = prev.screenshotsVersion === shotsV &&
    (await Promise.all(screenshots.map(s => exists(s.split("?")[0])))).every(Boolean);
  if (!unchanged) try {
    const bufs = [];
    for (const s of info.screenshots) bufs.push(await fetchBuf(`${s}=w1052-h592-rj-l80`));
    const shape = b => { const { w, h } = imageSize(b); return h ? Math.round((w / h) * 10) : 0; };
    const first = bufs.length ? shape(bufs[0]) : 0;
    const phone = bufs.filter(b => shape(b) === first);
    if (phone.length) {
      const names = [];
      for (let i = 0; i < phone.length; i++) {
        const file = `images/screens/${app.key}-${i + 1}.jpg`;
        await writeFile(path(file), phone[i]);
        names.push(`${file}?v=${shotsV}`);
      }
      for (const f of await readdir(path("images/screens"))) {
        const m = f.match(new RegExp(`^${app.key}-(\\d+)\\.(jpg|png|webp)$`));
        if (m && (+m[1] > phone.length || m[2] !== "jpg")) await unlink(path(`images/screens/${f}`));
      }
      screenshots = names;
      console.log(`${app.key}: new screenshots (${names.length})`);
    }
  } catch (e) { console.log(`::warning::${app.key}: screenshot download failed (${e.message})`); }

  return {
    ...app,
    title: info.title,
    description: fixText(info.description || prev.description),
    icon, screenshots,
    screenshotsVersion: unchanged || screenshots !== prev.screenshots ? shotsV : prev.screenshotsVersion,
    downloads: info.downloads || prev.downloads || null,
    rating: info.rating,
    ratingCount: info.ratingCount,
  };
}

await mkdir(path("images/icons"), { recursive: true });
await mkdir(path("images/screens"), { recursive: true });

const out = [];
for (const app of apps) {
  const a = await updateApp(app);
  console.log(`${a.key.padEnd(12)} downloads ${String(a.downloads).padEnd(6)} rating ${a.rating ?? "-"} (${a.ratingCount ?? 0})  screenshots ${a.screenshots?.length ?? 0}`);
  out.push(a);
}

const prevList = apps.map(a => previous[a.key]).filter(Boolean);
const same = JSON.stringify(prevList.map(({ updated, ...r }) => r)) === JSON.stringify(out);
if (same && prevList.length === out.length) {
  console.log("No changes on Google Play.");
} else {
  const today = new Date().toISOString().slice(0, 10);
  const data = out.map(a => ({ ...a, updated: today }));
  await writeFile(path("js/games-data.js"),
    "// Generated by scripts/update-play-data.mjs from each app's Google Play page. Do not edit by hand:\n" +
    "// change data/apps.json instead, then run the script (it also runs daily on GitHub).\n" +
    `window.GAMES_DATA = ${JSON.stringify(data, null, 2)};\n`);
  console.log("Updated js/games-data.js");
}
