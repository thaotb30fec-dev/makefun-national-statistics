// NationStats entrypoint (Node 22, standard library only).
//
// The site itself lives in app/ as plain static files — index.html plus the
// modules, stylesheet and data it loads — with no build step and nothing
// fetched from the network at runtime. This program is only the hand-in: it
// copies app/ and screenshots/ into the output directory and writes
// dossier.json, the summary the judge reads, using the vendored make.fun
// library. vendor/makefun-frontend.ts stays untouched: the scorer rebuilds
// the dossier with its own copy of that library and compares the two
// byte for byte, so this file must call it with the same limits the
// competition's reference gate uses.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const entryDir = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message) {
  throw new Error("main.ts: " + message);
}

function countEntries(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    total += 1;
    if (statSync(path).isDirectory()) total += countEntries(path);
  }
  return total;
}

const appDir = join(entryDir, "app");
const shotsDir = join(entryDir, "screenshots");
if (!existsSync(join(appDir, "index.html"))) fail("app/index.html is missing");

mkdirSync(outDir, { recursive: true });
cpSync(appDir, join(outDir, "app"), { recursive: true });
if (existsSync(shotsDir)) {
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith("."));
  if (shots.length === 0 || shots.length > 4) {
    fail("screenshots/ must hold 1 to 4 images, found " + shots.length);
  }
  cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });
}

// The caps the scorer's reference gate enforces: the dossier text is capped,
// at most 4 screenshots of at most 256 KiB each, and app/ stays under 993
// entries and 16 MiB (it shares /output's own 1000-entry cap with
// screenshots/ and dossier.json).
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, "dossier.json"), dossier);

console.log(
  "handed in " +
    countEntries(join(outDir, "app")) +
    " app entries + " +
    (existsSync(join(outDir, "screenshots")) ? countEntries(join(outDir, "screenshots")) : 0) +
    " screenshots; dossier.json is " +
    Buffer.byteLength(dossier, "utf8") +
    " bytes",
);
