#!/usr/bin/env node
/**
 * Screenshot pipeline for the portfolio.
 *
 *   node scripts/capture.mjs            # capture every project that has a devCmd
 *   node scripts/capture.mjs Kortex     # capture only the named slugs (in priority order)
 *
 * Reads src/content/projects.ts (never edits it), boots each project's dev server one at a
 * time, and writes public/shots/<slug>/{desktop,mobile}.png plus public/shots/manifest.json.
 *
 * Design notes
 * - One dev server at a time (6 GB VRAM / 16 GB RAM machine).
 * - Every spawn is wrapped in try/finally and the whole Windows process tree is killed with
 *   `taskkill /PID <pid> /T /F`, so a crash never leaves an orphan server holding a port.
 * - Re-runnable: nothing is skipped, images are overwritten, the manifest is rewritten, and
 *   per-project overrides live in OVERRIDES instead of the content file.
 */
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import fss from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PROJECTS_TS = path.join(ROOT, "src", "content", "projects.ts");
const SHOTS_DIR = path.join(ROOT, "public", "shots");

// ── tunables ────────────────────────────────────────────────────────────────────────────
const PRIORITY = ["bkk-cctv-dsde", "PokerG", "Kortex", "Meridian"];
const READY_TIMEOUT_MS = 120_000; // wait for HTTP 200
const INSTALL_TIMEOUT_MS = 480_000; // 8 min: this machine's npm registry is slow (PokerG took 6)
const BUDGET_MS = 21 * 60_000; // soft stop; leaves headroom under the ~25 min budget
const MAX_ATTEMPTS = 2;
const MAX_CLIP_HEIGHT = 3000;
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
/** Where the playwright package lives when it is not installed in this repo. */
const PW_DIRS = [
  path.join(ROOT, "node_modules"),
  "C:\\Users\\Xenti\\AppData\\Local\\Temp\\opencode\\pw-runner",
];

/**
 * Per-slug capture fixes that must NOT live in projects.ts.
 * - cwd/installCwd: bkk-cctv-dsde's Next dashboard is one level down.
 * - devCmd: PokerG's npm script is `NODE_ENV=development tsx watch server.ts`, bash syntax that
 *   cmd.exe cannot parse, and its custom server reads PORT instead of a `-p` flag.
 */
const OVERRIDES = {
  "bkk-cctv-dsde": {
    cwd: path.join("C:\\Users\\Xenti\\Desktop\\ProG\\PROJECTS\\Data\\bkk-cctv-dsde", "dashboard"),
    devCmd: "npm run dev -- -p 3100",
  },
  "samyan-air": {
    cwd: path.join("C:\\Users\\Xenti\\Desktop\\ProG\\UNFINISHED\\Data\\samyan-air", "web"),
  },
  PokerG: { devCmd: "npx tsx server.ts", env: { NODE_ENV: "development" } },
  // server.js hardcodes `const PORT = 4173` and ignores the PORT env var.
  "focus-studio": { port: 4173 },
};

// ── small helpers ──────────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kb = (n) => `${Math.round(n / 1024)} KB`;
const pad = (s, n) => String(s).padEnd(n);
const now = () => Date.now();

/** Unescape a TS string literal body ("C:\\a\\b" -> C:\a\b). */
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

// ── read projects.ts ───────────────────────────────────────────────────────────────────
async function readProjects() {
  const src = await fs.readFile(PROJECTS_TS, "utf8");
  const starts = [...src.matchAll(/slug:\s*"/g)].map((m) => m.index);
  const blocks = starts.map((start, i) => src.slice(start, starts[i + 1] ?? src.length));

  return blocks.map((block) => {
    const str = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
      return m ? unescapeTs(m[1]) : undefined;
    };
    const num = (key) => {
      const m = block.match(new RegExp(`${key}:\\s*(\\d+)`));
      return m ? Number(m[1]) : undefined;
    };
    return {
      slug: str("slug"),
      displayName: str("displayName"),
      sourcePath: str("sourcePath"),
      devCmd: str("devCmd"),
      devPort: num("devPort"),
      category: str("category"),
    };
  });
}

// ── playwright (repo copy first, isolated temp install as fallback) ────────────────────
async function loadChromium() {
  const errors = [];
  for (const dir of PW_DIRS) {
    try {
      const req = createRequire(path.join(dir, "noop.js"));
      const { chromium } = req("playwright");
      return { chromium, from: dir };
    } catch (err) {
      errors.push(`${dir}: ${err.code ?? err.message}`);
    }
  }
  throw new Error(`playwright unavailable\n  ${errors.join("\n  ")}`);
}

/** Use whatever chromium build is already in the ms-playwright cache if the pinned one is absent. */
function resolveExecutable(chromium) {
  try {
    if (fss.existsSync(chromium.executablePath())) return undefined;
  } catch {
    /* fall through */
  }
  const cache = path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  if (!fss.existsSync(cache)) return undefined;
  const builds = fss
    .readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort()
    .reverse();
  for (const build of builds) {
    const base = path.join(cache, build);
    for (const sub of fss.readdirSync(base)) {
      const exe = path.join(base, sub, "chrome.exe");
      if (fss.existsSync(exe)) return exe;
    }
  }
  return undefined;
}

/**
 * Pick a browser that actually launches: the bundled chromium when it is installed,
 * otherwise any cached build, otherwise the system Chrome / Edge (no 140 MB download).
 */
async function resolveLaunch(chromium) {
  const candidates = [{ label: "bundled chromium", opts: {} }];
  const cached = resolveExecutable(chromium);
  if (cached) candidates.push({ label: cached, opts: { executablePath: cached } });
  candidates.push({ label: "system chrome", opts: { channel: "chrome" } });
  candidates.push({ label: "system edge", opts: { channel: "msedge" } });

  const errors = [];
  for (const candidate of candidates) {
    try {
      const probe = await chromium.launch(candidate.opts);
      await probe.close();
      return candidate;
    } catch (err) {
      errors.push(`${candidate.label}: ${String(err.message).split("\n")[0].slice(0, 120)}`);
    }
  }
  throw new Error(`no launchable browser\n  ${errors.join("\n  ")}`);
}

// ── process management ─────────────────────────────────────────────────────────────────
async function killTree(pid) {
  if (!pid) return;
  try {
    await execFileAsync("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true });
  } catch {
    /* already gone */
  }
  try {
    process.kill(pid, "SIGKILL");
  } catch {
    /* already gone */
  }
}

function httpStatus(host, port) {
  return new Promise((resolve) => {
    const req = http.get(
      { host, port, path: "/", timeout: 2500 },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      },
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(0);
    });
    req.on("error", () => resolve(0));
  });
}

/** Some dev servers bind only ::1 or only 127.0.0.1, try both before giving up. */
async function waitForServer(port, child, logRef) {
  const deadline = now() + READY_TIMEOUT_MS;
  const hosts = ["127.0.0.1", "localhost"];
  let last = 0;
  while (now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`dev server exited early (code ${child.exitCode})\n${tail(logRef())}`);
    }
    for (const host of hosts) {
      last = await httpStatus(host, port);
      if (last >= 200 && last < 400) return { status: last, host };
    }
    await sleep(1000);
  }
  throw new Error(
    `no HTTP 200 on :${port} after ${READY_TIMEOUT_MS / 1000}s (last status ${last})\n${tail(logRef())}`,
  );
}

const tail = (s, n = 900) => String(s ?? "").split(/\r?\n/).filter(Boolean).slice(-8).join(" | ").slice(-n);

function startServer(cmd, cwd, env) {
  const child = spawn(cmd, {
    cwd,
    shell: true,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let log = "";
  const collect = (d) => {
    log += d.toString();
    if (log.length > 40_000) log = log.slice(-20_000);
  };
  child.stdout?.on("data", collect);
  child.stderr?.on("data", collect);
  child.on("error", (err) => {
    log += `\n[spawn error] ${err.message}`;
  });
  return { child, log: () => log };
}

/**
 * Some Windows tools save package.json with a UTF-8 BOM; Tailwind's PostCSS plugin and a few
 * other parsers then fail with "package.json is not parseable". Strip the BOM byte-for-byte.
 */
async function stripBom(cwd) {
  const file = path.join(cwd, "package.json");
  if (!fss.existsSync(file)) return false;
  const head = (await fs.readFile(file)).subarray(0, 3);
  if (!(head[0] === 0xef && head[1] === 0xbb && head[2] === 0xbf)) return false;
  const body = await fs.readFile(file);
  await fs.writeFile(file, body.subarray(3));
  return true;
}

/** `npm install` only when there is no node_modules; 5 min cap, noisy output trimmed. */
async function ensureDeps(cwd) {
  const hasPkg = fss.existsSync(path.join(cwd, "package.json"));
  const hasModules = fss.existsSync(path.join(cwd, "node_modules"));
  if (!hasPkg || hasModules) return null;
  try {
    await execFileAsync("npm", ["install", "--no-audit", "--no-fund", "--legacy-peer-deps"], {
      cwd,
      timeout: INSTALL_TIMEOUT_MS,
      windowsHide: true,
      shell: true, // npm is a .cmd shim on Windows; needs cmd.exe to resolve
      maxBuffer: 10 * 1024 * 1024,
      env: { ...process.env, NODE_ENV: "", npm_config_yes: "true" },
    });
    return null;
  } catch (err) {
    const detail = tail(`${err.stdout ?? ""}\n${err.stderr ?? ""}\n${err.message}`);
    return `npm install failed: ${detail}`;
  }
}

// ── screenshot ─────────────────────────────────────────────────────────────────────────
async function shoot(browser, url, file, viewport) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    ignoreHTTPSErrors: true,
  });
  try {
    const page = await context.newPage();
    const nav = { waitUntil: "networkidle", timeout: 90_000 };
    try {
      await page.goto(url, nav);
    } catch {
      // SPA/dev overlay can keep a socket busy, networkidle is best-effort.
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    }
    await page.waitForTimeout(1500);

    const fullHeight = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      return Math.max(
        doc?.scrollHeight ?? 0,
        body?.scrollHeight ?? 0,
        doc?.offsetHeight ?? 0,
        window.innerHeight,
      );
    });
    const clipHeight = Math.min(Math.max(fullHeight, viewport.height), MAX_CLIP_HEIGHT);

    // Grow the viewport to the (clamped) page height so a clipped shot covers the hero
    // plus everything above the fold for tall pages in one frame.
    if (clipHeight > viewport.height) {
      await page.setViewportSize({ width: viewport.width, height: clipHeight });
      await page.waitForTimeout(600);
    }
    await page.screenshot({
      path: file,
      clip: { x: 0, y: 0, width: viewport.width, height: clipHeight },
      animations: "disabled",
      timeout: 60_000,
    });
    const stat = await fs.stat(file);
    return { bytes: stat.size, clipHeight, fullHeight };
  } finally {
    await context.close().catch(() => {});
  }
}

// ── one project, end to end ────────────────────────────────────────────────────────────
async function captureProject(chromium, project, sharedEnv, launchOpts) {
  const slug = project.slug;
  const override = OVERRIDES[slug] ?? {};
  const cwd = override.cwd ?? project.sourcePath;
  const devCmd = override.devCmd ?? project.devCmd;
  const port = project.devPort;
  const portFlag = devCmd?.match(/(?:-p|--port)\s+(\d+)/);
  // override.port wins: some servers hardcode their port and ignore both `-p` and PORT.
  const effectivePort = override.port ?? (portFlag ? Number(portFlag[1]) : port);
  let url = `http://127.0.0.1:${effectivePort}`;
  const dir = path.join(SHOTS_DIR, slug);
  const desktopPath = path.join(dir, "desktop.png");
  const mobilePath = path.join(dir, "mobile.png");

  await fs.mkdir(dir, { recursive: true });
  // Stale files must never be served as "fresh" captures.
  for (const f of [desktopPath, mobilePath]) await fs.rm(f, { force: true });

  const bomStripped = await stripBom(cwd);
  if (bomStripped) console.log(`      · stripped UTF-8 BOM from ${path.join(cwd, "package.json")}`);
  const installError = await ensureDeps(cwd);
  // `FOO=bar cmd` is bash syntax; strip it into the child env so cmd.exe can run the rest.
  let command = devCmd;
  const envPrefix = {};
  const prefix = command.match(/^((?:[A-Za-z_][A-Za-z0-9_]*=\S+\s+)+)([\s\S]+)$/);
  if (prefix) {
    for (const pair of prefix[1].trim().split(/\s+/)) {
      const [k, ...v] = pair.split("=");
      envPrefix[k] = v.join("=");
    }
    command = prefix[2];
  }
  // Never let npx block on its install prompt.
  command = command.replace(/\bnpx\s+(?!-y|--yes)/g, "npx --yes ");

  const env = {
    ...process.env,
    ...sharedEnv,
    ...envPrefix,
    ...(override.env ?? {}),
    PORT: String(effectivePort), // custom servers (PokerG) read PORT, not -p
    BROWSER: "none",
  };

  let server;
  let browser;
  try {
    if (installError) throw new Error(installError);
    server = startServer(command, cwd, env);
    const ready = await waitForServer(effectivePort, server.child, server.log);
    url = `http://${ready.host}:${effectivePort}`;

    browser = await chromium.launch({
      ...launchOpts,
      args: ["--disable-dev-shm-usage", "--hide-scrollbars"],
    });
    const desktop = await shoot(browser, url, desktopPath, DESKTOP);
    const mobile = await shoot(browser, url, mobilePath, MOBILE);

    return {
      slug,
      ok: true,
      url,
      desktop: `/shots/${slug}/desktop.png`,
      mobile: `/shots/${slug}/mobile.png`,
      bytes: { desktop: desktop.bytes, mobile: mobile.bytes },
      note: `http ${ready.status} · page ${desktop.fullHeight}px → clip ${desktop.clipHeight}px`,
    };
  } catch (err) {
    await fs.rm(desktopPath, { force: true });
    await fs.rm(mobilePath, { force: true });
    return {
      slug,
      ok: false,
      url,
      desktop: null,
      mobile: null,
      error: tail(String(err.message ?? err), 500),
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) {
      await killTree(server.child.pid);
      await sleep(800); // let the OS release the listening socket
    }
  }
}

// ── main ───────────────────────────────────────────────────────────────────────────────
async function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const projects = await readProjects();
  if (!projects.length) throw new Error(`no projects parsed from ${PROJECTS_TS}`);

  const godot = projects.filter((p) => p.devCmd && /run\.bat/i.test(p.devCmd));
  const noDev = projects.filter((p) => !p.devCmd);
  const capturable = projects.filter((p) => p.devCmd && !/run\.bat/i.test(p.devCmd));

  const ordered = [
    ...PRIORITY.map((s) => capturable.find((p) => p.slug === s)).filter(Boolean),
    ...capturable.filter((p) => !PRIORITY.includes(p.slug)),
  ].filter((p) => (only.length ? only.includes(p.slug) : true));

  const { chromium, from } = await loadChromium();
  const launch = await resolveLaunch(chromium);
  console.log(`playwright ← ${from}`);
  console.log(`browser    ← ${launch.label}`);
  console.log(`capturing ${ordered.length} project(s), one dev server at a time\n`);

  await fs.mkdir(SHOTS_DIR, { recursive: true });

  const sharedEnv = { npm_config_yes: "true", CI: "1", NEXT_TELEMETRY_DISABLED: "1" };
  const items = [];
  const started = now();

  /** Previous manifest, so a filtered run (`capture.mjs Kortex`) never drops other projects. */
  const previous = new Map();
  try {
    const prior = JSON.parse(
      await fs.readFile(path.join(SHOTS_DIR, "manifest.json"), "utf8"),
    );
    for (const item of prior.items ?? []) if (item?.slug) previous.set(item.slug, item);
  } catch {
    /* no manifest yet */
  }

  const writeManifest = async () => {
    const fresh = new Map(items.map((item) => [item.slug, item]));
    // Order by projects.ts so the file is stable no matter which slugs this run touched.
    const merged = [];
    for (const project of projects) {
      const item = fresh.get(project.slug) ?? previous.get(project.slug);
      if (item) merged.push(item);
    }
    for (const [slug, item] of fresh) {
      if (!projects.some((p) => p.slug === slug)) merged.push(item);
    }
    const manifest = {
      generatedAt: new Date().toISOString(),
      items: merged.map(({ bytes, note, ...rest }) => rest),
    };
    await fs.writeFile(
      path.join(SHOTS_DIR, "manifest.json"),
      `${JSON.stringify(manifest, null, 2)}\n`,
    );
  };

  for (const [i, project] of ordered.entries()) {
    const idx = `${String(i + 1).padStart(2, "0")}/${ordered.length}`;
    const elapsedMin = (now() - started) / 60_000;
    if (elapsedMin > BUDGET_MS / 60_000) {
      const item = {
        slug: project.slug,
        ok: false,
        url: null,
        desktop: null,
        mobile: null,
        error: "skipped: capture budget exhausted",
      };
      items.push(item);
      console.log(`${idx} ${pad(project.slug, 24)} budget exhausted, skipped`);
      continue;
    }

    if (!fss.existsSync(project.sourcePath)) {
      items.push({
        slug: project.slug,
        ok: false,
        url: null,
        desktop: null,
        mobile: null,
        error: `sourcePath not found: ${project.sourcePath}`,
      });
      console.log(`${idx} ${pad(project.slug, 24)} ✗ missing source path`);
      await writeManifest();
      continue;
    }

    let result;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const t0 = now();
      try {
        result = await captureProject(chromium, project, sharedEnv, launch.opts);
      } catch (err) {
        // Defensive: a throw outside captureProject's own try/finally must not kill the run.
        result = {
          slug: project.slug,
          ok: false,
          url: null,
          desktop: null,
          mobile: null,
          error: tail(String(err.message ?? err), 500),
        };
      }
      const secs = ((now() - t0) / 1000).toFixed(1);
      if (result.ok) {
        console.log(
          `${idx} ${pad(project.slug, 24)} ✓ ${String(secs).padStart(6)}s  ` +
            `desktop ${kb(result.bytes.desktop)} · mobile ${kb(result.bytes.mobile)}  (${result.note})`,
        );
        break;
      }
      console.log(
        `${idx} ${pad(project.slug, 24)} ✗ attempt ${attempt}/${MAX_ATTEMPTS} in ${secs}s, ${result.error}`,
      );
      if (attempt < MAX_ATTEMPTS) await sleep(2000);
    }
    items.push(result);
    await writeManifest();
  }

  await writeManifest();

  // ── summary ──────────────────────────────────────────────────────────────────────────
  const ok = items.filter((i) => i.ok);
  const failed = items.filter((i) => !i.ok);
  const width = Math.max(12, ...items.map((i) => i.slug.length));
  const line = "-".repeat(width + 46);

  console.log(`\n${line}`);
  console.log(`${pad("SLUG", width)}  ${pad("RESULT", 8)}${pad("DESKTOP", 11)}${pad("MOBILE", 11)}NOTE`);
  console.log(line);
  for (const item of items) {
    const note = item.ok
      ? item.note
      : item.error.split(" | ")[0].slice(0, 70);
    console.log(
      `${pad(item.slug, width)}  ${pad(item.ok ? "ok" : "FAILED", 8)}` +
        `${pad(item.bytes ? kb(item.bytes.desktop) : "—", 11)}` +
        `${pad(item.bytes ? kb(item.bytes.mobile) : "—", 11)}${note}`,
    );
  }
  console.log(line);
  console.log(`${ok.length} ok · ${failed.length} failed · ${((now() - started) / 60_000).toFixed(1)} min`);

  if (failed.length) {
    console.log(`\nfailures:`);
    for (const f of failed) console.log(`  ${f.slug}: ${f.error}`);
  }
  if (godot.length) {
    console.log(`\nnot captured (Godot desktop build, no browser): ${godot.map((p) => p.slug).join(", ")}`);
  }
  if (noDev.length) {
    console.log(`not captured (no devCmd): ${noDev.map((p) => p.slug).join(", ")}`);
  }
  console.log(`\nmanifest → public/shots/manifest.json`);
}

main().catch((err) => {
  console.error(`capture failed: ${err.stack ?? err.message}`);
  process.exitCode = 1;
});
