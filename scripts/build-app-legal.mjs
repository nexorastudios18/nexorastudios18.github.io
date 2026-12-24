// Builds each app's own Privacy Policy and Terms & Conditions pages.
//
// For every app in legal/apps.json it reads
//   legal/<key>/privacy.html  and  legal/<key>/terms.html   (the text, as one <article>)
// and writes
//   apps/<key>/privacy-policy.html, apps/<key>/terms.html, apps/<key>/index.html, apps/<key>/icon.png
// using the shared design in legal/_template.html.
//
// In the text files, each <h2> starts a new card; everything before the first <h2> goes in the
// tinted intro box. A first paragraph starting with "Effective:" is dropped (the page shows the
// dates and package under the title instead).
//
// Add an app: add it to legal/apps.json, write legal/<key>/privacy.html and terms.html, then run
//   node scripts/build-app-legal.mjs
import { readFile, writeFile, mkdir, copyFile, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const ROOT = new URL("../", import.meta.url);
const path = p => new URL(p, ROOT);
const SITE = "https://nexorastudios18.github.io/apps/";
const esc = s => String(s).replace(/&(?!amp;|lt;|gt;|quot;|#)/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const apps = JSON.parse(await readFile(path("legal/apps.json"), "utf8"));
const template = await readFile(path("legal/_template.html"), "utf8");
const iosSoon = (await readFile(path("legal/_ios-soon.html"), "utf8")).trim();
const appleSvg = iosSoon.match(/<svg[\s\S]*?<\/svg>/)[0];

function cards(article) {
  let a = article.replace(/^\s*<article[^>]*>/, "").replace(/<\/article>\s*$/, "");
  a = a.replace(/^\s*<p><strong>Effective:[^\n]*<\/p>\n/, "");
  const parts = a.split(/\n\s*<h2>/);
  const intro = parts.shift().trim().replace(/<p class="note">/g, "<p>");
  const body = parts.map(p => {
    const [h, ...rest] = p.split("</h2>");
    return `    <section class="card">\n      <h2>${h.trim()}</h2>\n      ${rest.join("</h2>").trim()}\n    </section>`;
  }).join("\n");
  return { intro, body, count: parts.length };
}

async function iconFor(app, out) {
  const src = app.icon.includes(":") ? app.icon : decodeURIComponent(new URL(app.icon, ROOT).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  try { await access(out); if (!app.refreshIcon) return; } catch {}
  try {
    // resize to 256px with Windows' built-in imaging (PowerShell); fall back to a plain copy
    execFileSync("powershell", ["-NoProfile", "-Command",
      `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Drawing; $s=[System.Drawing.Image]::FromFile('${src}'); $b=New-Object System.Drawing.Bitmap 256,256; ` +
      `$g=[System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode='HighQualityBicubic'; $g.DrawImage($s,0,0,256,256); ` +
      `$b.Save('${out.replace(/\//g, "\\")}',[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $b.Dispose(); $s.Dispose()`], { stdio: "ignore" });
  } catch { await copyFile(src, out); }
}

for (const app of apps) {
  const dir = `apps/${app.key}`;
  await mkdir(path(dir), { recursive: true });
  const outIcon = new URL(`${dir}/icon.png`, ROOT).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  await iconFor(app, decodeURIComponent(outIcon));

  const ios = app.ios
    ? `<a class="store" href="${esc(app.ios)}" target="_blank" rel="noopener" aria-label="Download on the App Store">${appleSvg}<span><small>Download on the</small>App Store</span></a>`
    : iosSoon;

  for (const kind of ["privacy", "terms"]) {
    const file = kind === "privacy" ? "privacy-policy.html" : "terms.html";
    const h1 = kind === "privacy" ? "Privacy Policy" : "Terms &amp; Conditions";
    const { intro, body, count } = cards(await readFile(path(`legal/${app.key}/${kind}.html`), "utf8"));
    const main = `    <h1>${h1}</h1>
    <p class="dates">Effective Date: ${app.effective} &bull; Last Updated: ${app.updated} &bull; Package: <code>${app.package}</code></p>

    <div class="intro">
      ${intro}
    </div>

${body}`;
    const html = template
      .replace("{{TITLE}}", `${h1} — ${esc(app.name)}`)
      .replace("{{DESC}}", esc(kind === "privacy" ? app.privacyDesc : app.termsDesc))
      .replace("{{CANONICAL}}", `${SITE}${app.key}/${file}`)
      .replace("{{BRAND}}", app.brand).replace("{{TINT}}", app.tint).replace("{{TINT_LINE}}", app.tintLine)
      .replace("{{SHORT}}", esc(app.short))
      .replace("{{ON_PRIVACY}}", kind === "privacy" ? ' class="on"' : "")
      .replace("{{ON_TERMS}}", kind === "terms" ? ' class="on"' : "")
      .replace("{{MAIN}}", main)
      .replace("{{NAME}}", esc(app.name))
      .replace("{{SUBJECT}}", encodeURIComponent(app.short))
      .replace("{{PACKAGE}}", app.package)
      .replace("{{IOS}}", ios);
    await writeFile(path(`${dir}/${file}`), html);
    console.log(`${dir}/${file}  (${count} sections)`);
  }

  await writeFile(path(`${dir}/index.html`), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><title>${esc(app.name)} — Nexora Studios</title>
<meta http-equiv="refresh" content="0; url=privacy-policy.html" /><link rel="canonical" href="privacy-policy.html" /></head>
<body><p><a href="privacy-policy.html">Privacy Policy</a> · <a href="terms.html">Terms &amp; Conditions</a></p></body></html>
`);
}
