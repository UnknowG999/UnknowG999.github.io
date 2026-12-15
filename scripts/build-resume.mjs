#!/usr/bin/env node
/**
 * Build the one-page A4 résumé PDF.
 *
 *   node scripts/build-resume.mjs
 *
 * Strategy: boot the real Next dev server, render /resume/ in Chromium with
 * print media emulation, measure the printed height against one A4 page, and
 * only then write the PDF. If the layout ever grows past one page this throws
 * instead of shipping a two-page CV.
 */

import { spawn } from "node:child_process";
import { mkdir, readFile, stat } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "resume", "Punyavee-Phatthanapradit-Resume.pdf");

const A4_H_MM = 297;
const A4_W_MM = 210;
const MM_TO_PX = 96 / 25.4;
const A4_PX = A4_H_MM * MM_TO_PX; // 1122.52
const toMm = (px) => px / MM_TO_PX;

const log = (...a) => console.log(...a);

function freePort(start, tries = 40) {
  return new Promise((resolve, reject) => {
    const attempt = (port) => {
      const srv = net.createServer();
      srv.once("error", () => {
        if (port - start >= tries) reject(new Error(`no free port above ${start}`));
        else attempt(port + 1);
      });
      srv.listen(port, "127.0.0.1", () => {
        const actual = srv.address().port;
        srv.close(() => resolve(actual));
      });
    };
    attempt(start);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 240_000) {
  const started = Date.now();
  let lastErr;
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: "follow" });
      if (res.ok) return Date.now() - started;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
    await sleep(1000);
  }
  throw new Error(`dev server never answered ${url} (${lastErr?.message ?? "timeout"})`);
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      child.kill("SIGKILL");
    }
  }
}

/** Count pages without a PDF library: page objects, with /Count as a fallback. */
function countPages(bytes) {
  const raw = bytes.toString("latin1");
  const pageObjects = (raw.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const counts = [...raw.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  return { pageObjects, maxCount: counts.length ? Math.max(...counts) : 0 };
}

async function main() {
  const port = Number(process.env.RESUME_PORT ?? (await freePort(3311)));
  const url = `http://127.0.0.1:${port}/resume/`;

  log(`▸ target  ${path.relative(ROOT, OUT)}`);
  log(`▸ booting next dev on :${port}`);

  // Same thing `npm run dev -- -p <port>` does, minus the npm/cmd PATH hop.
  const dev = spawn(
    process.execPath,
    [path.join("node_modules", "next", "dist", "bin", "next"), "dev", "-p", String(port)],
    {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    },
  );

  const devLog = [];
  dev.stdout.on("data", (d) => devLog.push(d.toString()));
  dev.stderr.on("data", (d) => devLog.push(d.toString()));

  let browser;
  try {
    const booted = await waitForServer(url);
    log(`▸ server ready in ${(booted / 1000).toFixed(1)}s`);

    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });

    const noise = [];
    page.on("pageerror", (e) => noise.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") noise.push(`console: ${m.text()}`);
    });

    await page.emulateMedia({ media: "print" });
    await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForSelector(".resume-sheet");
    await page.evaluate(() => document.fonts.ready.then(() => true));

    // Confirm the Next/font faces resolved instead of silently falling back.
    const fonts = await page.evaluate(() => {
      const pick = (sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).fontFamily : "—";
      };
      return {
        name: pick(".r-name"),
        body: pick(".r-bullets li"),
        head: pick(".r-sec-head"),
      };
    });
    log(`▸ fonts   name: ${fonts.name}`);
    log(`          body: ${fonts.body}`);
    log(`          head: ${fonts.head}`);

    const m = await page.evaluate(() => {
      const sheet = document.querySelector(".resume-sheet");
      const rect = sheet.getBoundingClientRect();
      const cs = getComputedStyle(sheet);
      return {
        sheetPx: rect.height,
        widthPx: rect.width,
        contentPx: rect.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
        padTopPx: parseFloat(cs.paddingTop),
        padBottomPx: parseFloat(cs.paddingBottom),
        docPx: document.documentElement.scrollHeight,
        overflowY: cs.overflowY,
      };
    });

    const usable = A4_H_MM - toMm(m.padTopPx) - toMm(m.padBottomPx);
    log(
      `▸ sheet   ${toMm(m.sheetPx).toFixed(1)}mm × ${toMm(m.widthPx).toFixed(1)}mm · ` +
        `margins ${toMm(m.padTopPx).toFixed(1)}/${toMm(m.padBottomPx).toFixed(1)}mm`,
    );
    log(
      `▸ content ${toMm(m.contentPx).toFixed(1)}mm of ${usable.toFixed(1)}mm usable ` +
        `· ${((m.contentPx / A4_PX) * 100).toFixed(1)}% of one A4 page`,
    );

    if (toMm(m.widthPx) > A4_W_MM + 0.5) {
      throw new Error(`sheet is wider than A4: ${toMm(m.widthPx).toFixed(1)}mm`);
    }
    if (m.sheetPx > A4_PX + 0.5) {
      throw new Error(
        `content overflows one A4 page by ${toMm(m.sheetPx - A4_PX).toFixed(1)}mm ` +
          `(${toMm(m.sheetPx).toFixed(1)}mm > ${A4_H_MM}mm). Tighten --gap-sec or --lh in app/resume/resume.css.`,
      );
    }

    await mkdir(path.dirname(OUT), { recursive: true });
    await page.pdf({
      path: OUT,
      format: "A4",
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      preferCSSPageSize: true,
    });

    if (noise.length) log(`\n▸ page noise (non-fatal):\n  ${noise.join("\n  ")}`);
  } catch (err) {
    const tail = devLog.join("").trim().split("\n").slice(-12).join("\n");
    if (tail) log(`\n▸ dev server log:\n${tail}`);
    throw err;
  } finally {
    if (browser) await browser.close().catch(() => {});
    killTree(dev);
  }

  const bytes = await readFile(OUT);
  const { pageObjects, maxCount } = countPages(bytes);
  const pages = pageObjects || maxCount;
  const { size } = await stat(OUT);

  log("");
  log(`  pages      ${pages}   (page objects: ${pageObjects}, tree /Count: ${maxCount})`);
  log(`  file size  ${(size / 1024).toFixed(1)} KB`);
  log(`  output     ${OUT}`);

  if (pages !== 1) throw new Error(`expected exactly 1 page, PDF reports ${pages}`);
  log("\n✓ one page. done.");
}

main().catch((err) => {
  console.error(`\n✗ build-resume failed: ${err.message}\n`);
  process.exit(1);
});
