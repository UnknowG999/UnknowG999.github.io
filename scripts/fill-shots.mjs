#!/usr/bin/env node
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import fss from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { readProjects, writeManifest, renderCovers, COVER_SLUGS, MIN_BYTES } from "./covers.mjs";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SHOTS_DIR = path.join(ROOT, "public", "shots");

const MIN_WIDTH = 1200;
const MAX_WIDTH = 1920;
const VIEWPORT = { width: 1440, height: 900 };
const SERVER_TIMEOUT_MS = 20_000;
const HIDE_SCROLLBARS = ["--hide-scrollbars", "--disable-dev-shm-usage"];

const CAPTURE = [
  { slug: "Grain-Landing", dir: "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Web\\Grain-Landing", port: 3220 },
  { slug: "Kraam", dir: "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Web\\Kraam", port: 3221 },
  {
    slug: "Raptor",
    dir: "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Web\\Raptor",
    entry: "raptor.html",
    port: 3222,
  },
  { slug: "Urbanx", dir: "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Web\\Urbanx", port: 3223 },
  { slug: "Vanished-Cast", dir: "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Web\\Vanished-Cast", port: 3224 },
  {
    slug: "esg-clean",
    dir: "C:\\Users\\Xenti\\Desktop\\ESGV2\\esg-clean\\Web\\ClientApp\\dist\\browser",
    port: 3225,
  },
];

const COPY = {
  "skyline-hills": [
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\3D\\skyline-hills\\renders\\render_hero.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\3D\\skyline-hills\\renders\\render_village.png",
  ],
  "SmartDeskLight-3D": [
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\3D\\SmartDeskLight-3D\\smartdesklight_wiring_4k.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\3D\\SmartDeskLight-3D\\smartdesklight_wiring_1920.jpg",
  ],
  cat: [
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\3D\\cat\\screenshots\\cute_cat.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\3D\\cat\\screenshots\\studio2.png",
  ],
  "house-modern": ["C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\3D\\house-modern\\renders\\house_golden_hour_poster.png"],
  KyotoNightStreet: [
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Games\\KyotoNightStreet\\preview-isometric.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Games\\KyotoNightStreet\\preview-topdown.png",
  ],
  "Deck-Kit": [
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Tools\\Deck-Kit\\out\\png\\slide-07.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Tools\\Deck-Kit\\out\\png\\slide-01.png",
  ],
  PolyFish: [
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Games\\PolyFish\\docs\\shot_hud.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Games\\PolyFish\\docs\\shot_world.png",
  ],
  "demolition-rush": [
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Games\\demolition-rush\\shot.png",
    "C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Games\\demolition-rush\\shot_menu.png",
  ],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
const pad = (s, n) => String(s).padEnd(n);

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    return null;
  }
}

const sharp = loadSharp();

async function pngSize(file) {
  if (sharp) {
    const meta = await sharp(file).metadata();
    return { width: meta.width, height: meta.height };
  }
  const handle = await fs.open(file, "r");
  try {
    const buffer = Buffer.alloc(24);
    await handle.read(buffer, 0, 24, 0);
    if (buffer.toString("ascii", 1, 4) !== "PNG") return { width: null, height: null };
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } finally {
    await handle.close();
  }
}

async function killTree(pid) {
  if (!pid) return;
  try {
    await execFileAsync("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true });
  } catch {
    /* already gone */
  }
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let last = "no response";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (res.ok) return;
      last = `HTTP ${res.status}`;
    } catch (err) {
      last = err.message;
    }
    await sleep(250);
  }
  throw new Error(`server never answered (${last})`);
}

async function shootPage(browser, url, file) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: "load", timeout: 60_000 });
    await page.waitForLoadState("networkidle", { timeout: 25_000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.waitForTimeout(800);
    await page.screenshot({
      path: file,
      clip: { x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height },
    });
  } finally {
    await context.close().catch(() => {});
  }
  const { size } = await fs.stat(file);
  if (size < MIN_BYTES) throw new Error(`capture is only ${size} bytes`);
  return size;
}

async function captureStatic(browser, job) {
  const outDir = path.join(SHOTS_DIR, job.slug);
  const desktop = path.join(outDir, "desktop.png");
  await fs.mkdir(outDir, { recursive: true });

  const entry = job.entry ?? "index.html";
  const url = `http://127.0.0.1:${job.port}/${entry}`;
  let server;
  try {
    server = spawn("python", ["-m", "http.server", String(job.port), "--bind", "127.0.0.1", "--directory", job.dir], {
      stdio: "ignore",
      windowsHide: true,
    });
    server.on("error", () => {});
    await waitForServer(url, SERVER_TIMEOUT_MS);
    const bytes = await shootPage(browser, url, desktop);
    return { bytes, url };
  } finally {
    if (server?.pid) {
      await killTree(server.pid);
      server = undefined;
    }
  }
}

async function copyImage(source, file) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  if (!sharp) {
    await fs.copyFile(source, file);
    return fs.stat(file).then((s) => s.size);
  }

  const meta = await sharp(source).metadata();
  const width = meta.width ?? 0;
  const needsResize = width < MIN_WIDTH || width > MAX_WIDTH;
  const needsConvert = !/png/i.test(meta.format ?? "");
  if (!needsResize && !needsConvert) {
    await fs.copyFile(source, file);
  } else {
    let pipeline = sharp(source);
    if (needsResize) pipeline = pipeline.resize({ width: Math.min(Math.max(width, MIN_WIDTH), MAX_WIDTH) });
    await pipeline.png({ compressionLevel: 9 }).toFile(file);
  }

  const { size } = await fs.stat(file);
  if (size < MIN_BYTES) throw new Error(`${path.basename(source)} produced ${size} bytes`);
  const out = await pngSize(file);
  if (!out.width || out.width < MIN_WIDTH) throw new Error(`${path.basename(source)} is only ${out.width}px wide`);
  return size;
}

async function copyFromProject(job) {
  const file = path.join(SHOTS_DIR, job.slug, "desktop.png");
  const errors = [];
  for (const source of job.candidates) {
    if (!fss.existsSync(source)) {
      errors.push(`${source}: missing`);
      continue;
    }
    try {
      const bytes = await copyImage(source, file);
      return { bytes, source };
    } catch (err) {
      errors.push(`${source}: ${err.message}`);
    }
  }
  throw new Error(errors.join("; "));
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const requested = args.filter((a) => !a.startsWith("--"));

  const projects = await readProjects();
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const known = [...CAPTURE.map((j) => j.slug), ...Object.keys(COPY), ...COVER_SLUGS];
  const scope = requested.length ? requested : known;
  for (const slug of scope) {
    if (!bySlug.has(slug)) throw new Error(`unknown slug: ${slug}`);
  }

  const { chromium } = require("playwright");
  const results = new Map();
  const pending = new Set();

  const prior = new Map();
  try {
    const parsed = JSON.parse(await fs.readFile(path.join(SHOTS_DIR, "manifest.json"), "utf8"));
    for (const item of parsed.items ?? []) if (item?.slug) prior.set(item.slug, item);
  } catch {
    prior.clear();
  }

  const record = (slug, how, bytes, extra = {}) => {
    results.set(slug, { slug, how, bytes, ...extra });
    console.log(`${pad(slug, 20)} ${pad(how, 8)} ${kb(bytes)}`);
  };

  const desktopPath = (slug) => path.join(SHOTS_DIR, slug, "desktop.png");
  const existingBytes = async (slug) => {
    try {
      return (await fs.stat(desktopPath(slug))).size;
    } catch {
      return 0;
    }
  };

  const todo = [];
  for (const slug of scope) {
    const bytes = await existingBytes(slug);
    if (!force && bytes >= MIN_BYTES) {
      record(slug, "skipped", bytes);
      continue;
    }
    todo.push(slug);
  }

  const captureJobs = CAPTURE.filter((j) => todo.includes(j.slug));
  const copyJobs = Object.entries(COPY)
    .filter(([slug]) => todo.includes(slug))
    .map(([slug, candidates]) => ({ slug, candidates }));

  if (captureJobs.length) {
    let browser;
    try {
      browser = await chromium.launch({ args: HIDE_SCROLLBARS });
      for (const job of captureJobs) {
        try {
          const { bytes, url } = await captureStatic(browser, job);
          record(job.slug, "capture", bytes, { url });
        } catch (err) {
          console.log(`${pad(job.slug, 20)} capture failed: ${err.message}`);
          pending.add(job.slug);
        }
      }
    } finally {
      await browser?.close().catch(() => {});
    }
  }

  for (const job of copyJobs) {
    try {
      const { bytes, source } = await copyFromProject(job);
      record(job.slug, "copied", bytes, { source });
    } catch (err) {
      console.log(`${pad(job.slug, 20)} copy failed: ${err.message}`);
      pending.add(job.slug);
    }
  }

  const coverQueue = [...new Set([...todo.filter((slug) => COVER_SLUGS.includes(slug)), ...pending])];
  if (coverQueue.length) {
    const covers = await renderCovers(coverQueue, { force: true, log: () => {} });
    for (const cover of covers) record(cover.slug, "cover", cover.desktopBytes);
    for (const slug of coverQueue) {
      if (!covers.some((c) => c.slug === slug)) pending.add(slug);
    }
  }

  const entries = [];
  const groupHow = (slug) =>
    COVER_SLUGS.includes(slug)
      ? "cover"
      : Object.hasOwn(COPY, slug)
        ? "copied"
        : CAPTURE.some((job) => job.slug === slug)
          ? "capture"
          : "present";

  for (const slug of scope) {
    const result = results.get(slug);
    const how =
      result?.how && result.how !== "skipped"
        ? result.how
        : (prior.get(slug)?.how ?? groupHow(slug));
    const bytes = result?.bytes ?? (await existingBytes(slug));
    const ok = bytes >= MIN_BYTES;
    const entry = { slug, ok, how, desktop: `/shots/${slug}/desktop.png` };
    if (result?.url) entry.url = result.url;
    if (fss.existsSync(path.join(SHOTS_DIR, slug, "mobile.png"))) entry.mobile = `/shots/${slug}/mobile.png`;
    entries.push(entry);
    if (!ok) pending.add(slug);
  }

  await writeManifest(entries);

  const rows = [];
  for (const slug of scope) {
    const bytes = await existingBytes(slug);
    if (!bytes) {
      rows.push({ slug, how: "missing", size: 0, width: null, height: null });
      continue;
    }
    const size = await pngSize(desktopPath(slug));
    rows.push({ slug, how: results.get(slug)?.how ?? "present", size: bytes, ...size });
  }

  console.log("");
  console.log(pad("slug", 20), pad("how", 8), pad("size", 9), "dimensions");
  console.log("-".repeat(56));
  for (const row of rows) {
    const dims = row.width ? `${row.width}x${row.height}` : "unreadable";
    console.log(pad(row.slug, 20), pad(row.how, 8), pad(kb(row.size), 9), dims);
  }

  const stillMissing = rows.filter((r) => r.size < MIN_BYTES);
  console.log("");
  console.log(`${rows.length - stillMissing.length}/${rows.length} at or above ${kb(MIN_BYTES)}`);
  if (stillMissing.length) {
    console.log(`still missing: ${stillMissing.map((r) => r.slug).join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`fill-shots failed: ${err.stack ?? err.message}`);
  process.exitCode = 1;
});
