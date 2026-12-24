// Verifies every sourcePath in src/content/projects.ts exists on disk.
// Run after moving/renaming any project folder:  node scripts/check-paths.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "src", "content", "projects.ts"), "utf8");
const re = /slug:\s*"([^"]+)"[\s\S]*?sourcePath:\s*"((?:[^"\\]|\\.)*)"/g;

let m;
let ok = 0;
let missing = 0;
while ((m = re.exec(src))) {
  const p = JSON.parse(`"${m[2]}"`);
  if (fs.existsSync(p)) ok++;
  else {
    missing++;
    console.log(`MISSING ${m[1]} -> ${p}`);
  }
}
console.log(`sourcePath: ok=${ok} missing=${missing}`);
process.exit(missing ? 1 : 0);
