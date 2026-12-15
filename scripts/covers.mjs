#!/usr/bin/env node
import { createRequire } from "node:module";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PROJECTS_TS = path.join(ROOT, "src", "content", "projects.ts");
const SHOTS_DIR = path.join(ROOT, "public", "shots");
const MANIFEST = path.join(SHOTS_DIR, "manifest.json");

export const MIN_BYTES = 40 * 1024;
export const COVER_SLUGS = ["bandit-solver", "GAME", "projectPROG"];

const SIZES = {
  desktop: { width: 1600, height: 1000, inset: 24, padX: 112, padY: 96, title: 112, cat: 13, value: 44, label: 15, rule: 72 },
  mobile: { width: 390, height: 844, inset: 12, padX: 28, padY: 40, title: 40, cat: 9, value: 22, label: 11, rule: 40 },
};

const FONT_LINK =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap";

function unescapeTs(raw) {
  return raw.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c) => {
    switch (c[0]) {
      case "n":
        return "\n";
      case "t":
        return "\t";
      case "r":
        return "\r";
      case "u":
        return String.fromCharCode(parseInt(c.slice(1), 16));
      default:
        return c;
    }
  });
}

export async function readProjects() {
  const src = await fs.readFile(PROJECTS_TS, "utf8");
  const starts = [...src.matchAll(/slug:\s*"/g)].map((m) => m.index);
  const blocks = starts.map((start, i) => src.slice(start, starts[i + 1] ?? src.length));

  return blocks.map((block) => {
    const str = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
      return m ? unescapeTs(m[1]) : undefined;
    };
    const metric = block.match(
      /metrics:\s*\[\s*\{[^}]*value:\s*"((?:[^"\\]|\\.)*)"[^}]*label:\s*"((?:[^"\\]|\\.)*)"/s,
    );
    return {
      slug: str("slug"),
      displayName: str("displayName"),
      category: str("category"),
      year: str("year"),
      sourcePath: str("sourcePath"),
      metric: metric ? { value: unescapeTs(metric[1]), label: unescapeTs(metric[2]) } : null,
    };
  });
}

export async function writeManifest(entries) {
  await fs.mkdir(SHOTS_DIR, { recursive: true });

  let existing = [];
  try {
    existing = JSON.parse(await fs.readFile(MANIFEST, "utf8")).items ?? [];
  } catch {
    existing = [];
  }

  const incoming = new Map(entries.map((e) => [e.slug, e]));
  const merged = existing.map((item) =>
    item.how && incoming.has(item.slug) ? { ...item, ...incoming.get(item.slug) } : item,
  );
  const known = new Set(existing.map((item) => item.slug));
  for (const [slug, entry] of incoming) {
    if (!known.has(slug)) merged.push(entry);
  }

  const manifest = { generatedAt: new Date().toISOString(), items: merged };
  await fs.writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  return merged;
}

function coverHtml(project, size) {
  const m = project.metric ?? { value: project.year ?? "", label: "project" };
  const meta = [project.category, project.year].filter(Boolean).join(" \u00b7 ");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="${FONT_LINK}">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${size.width}px; height: ${size.height}px; background: #0d1117; }
  body {
    color: #e6edf3;
    display: flex;
    align-items: center;
    padding: ${size.padY}px ${size.padX}px;
    font-family: "Instrument Serif", Georgia, "Times New Roman", serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
  body::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(120% 85% at 10% -10%, rgba(88, 166, 255, 0.10), transparent 58%);
  }
  body::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E");
    background-size: 180px 180px;
    opacity: 0.075;
    mix-blend-mode: overlay;
  }
  .frame {
    position: absolute;
    inset: ${size.inset}px;
    border: 1px solid #30363d;
    z-index: 1;
  }
  .stack { position: relative; max-width: 100%; z-index: 2; }
  .cat {
    font-family: "JetBrains Mono", Consolas, monospace;
    font-size: ${size.cat}px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #8b949e;
    margin-bottom: ${Math.round(size.title * 0.34)}px;
  }
  h1 {
    font-weight: 400;
    font-size: ${size.title}px;
    line-height: 1.03;
    letter-spacing: -0.015em;
    color: #e6edf3;
    max-width: ${size.width - size.padX * 2 - size.inset * 2}px;
  }
  .rule {
    width: ${size.rule}px;
    height: 1px;
    background: #30363d;
    margin: ${Math.round(size.title * 0.42)}px 0 ${Math.round(size.title * 0.34)}px;
  }
  .metric {
    display: flex;
    align-items: baseline;
    gap: ${Math.round(size.label * 0.9)}px;
    color: #58a6ff;
  }
  .value { font-size: ${size.value}px; line-height: 1; }
  .label {
    font-family: "JetBrains Mono", Consolas, monospace;
    font-size: ${size.label}px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #58a6ff;
  }
</style>
</head>
<body>
  <div class="frame"></div>
  <div class="stack">
    <div class="cat">${meta}</div>
    <h1>${project.displayName.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</h1>
    <div class="rule"></div>
    <div class="metric"><span class="value">${m.value}</span><span class="label">${m.label}</span></div>
  </div>
</body>
</html>`;
}

async function shoot(browser, project, sizeName, file) {
  const size = SIZES[sizeName];
  const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
  try {
    await page.setContent(coverHtml(project, size), { waitUntil: "networkidle", timeout: 30_000 });
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.waitForTimeout(250);
    await page.screenshot({ path: file, type: "png" });
  } finally {
    await page.close();
  }

  const { size: bytes } = await fs.stat(file);
  if (bytes < MIN_BYTES) throw new Error(`${path.basename(file)} is only ${bytes} bytes`);
  return bytes;
}

export async function renderCovers(slugs = COVER_SLUGS, { force = false, log = console.log } = {}) {
  const projects = await readProjects();
  const selected = projects.filter((p) => slugs.includes(p.slug));
  if (!selected.length) throw new Error(`no cover project matched: ${slugs.join(", ")}`);

  const results = [];
  let browser;
  try {
    browser = await chromium.launch({ args: ["--hide-scrollbars", "--disable-dev-shm-usage"] });
    for (const project of selected) {
      const dir = path.join(SHOTS_DIR, project.slug);
      const desktop = path.join(dir, "desktop.png");
      const mobile = path.join(dir, "mobile.png");
      await fs.mkdir(dir, { recursive: true });

      const existing = new Set(await fs.readdir(dir).catch(() => []));
      const needsDesktop = force || !existing.has("desktop.png");
      const needsMobile = force || !existing.has("mobile.png");

      let desktopBytes = null;
      let mobileBytes = null;
      if (needsDesktop) desktopBytes = await shoot(browser, project, "desktop", desktop);
      if (needsMobile) mobileBytes = await shoot(browser, project, "mobile", mobile);

      const entry = {
        slug: project.slug,
        ok: true,
        how: "cover",
        desktop: `/shots/${project.slug}/desktop.png`,
        mobile: `/shots/${project.slug}/mobile.png`,
      };
      if (desktopBytes === null) desktopBytes = (await fs.stat(desktop)).size;
      if (mobileBytes === null) mobileBytes = (await fs.stat(mobile)).size;

      results.push({ ...entry, desktopBytes, mobileBytes });
      log(
        `${project.slug.padEnd(16)} cover   ${Math.round(desktopBytes / 1024)} KB desktop  ${Math.round(mobileBytes / 1024)} KB mobile`,
      );
    }
  } finally {
    await browser?.close().catch(() => {});
  }

  await writeManifest(results.map(({ desktopBytes, mobileBytes, ...entry }) => entry));
  return results;
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const requested = args.filter((a) => !a.startsWith("--"));
  renderCovers(requested.length ? requested : COVER_SLUGS, { force }).catch((err) => {
    console.error(`covers failed: ${err.message}`);
    process.exitCode = 1;
  });
}
