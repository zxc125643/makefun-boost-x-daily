// make.fun entry point for boost-x-daily-20261202-0600.
//
// Node 22, ES modules, standard library only, no network. The job is small on
// purpose: take POSTS.json that lives next to this file (the repository root,
// also mounted at /bot inside the grader) and place a byte-identical copy at
// <output>/POSTS.json. Running it twice in a row must produce the same bytes.
//
// Both halves are relocatable for local runs:
//   MAKEFUN_BOT_DIR    directory holding POSTS.json (default: this script's dir, then /bot)
//   MAKEFUN_OUTPUT_DIR directory to write into (default: /output)
//
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function hasPosts(dir) {
  const candidate = resolve(dir, 'POSTS.json');
  if (!existsSync(candidate)) return null;
  if (!statSync(candidate).isFile()) return null;
  return candidate;
}

function locateSource() {
  const explicit = process.env.MAKEFUN_BOT_DIR;
  if (explicit) {
    const found = hasPosts(explicit);
    if (!found) throw new Error(`POSTS.json not found in MAKEFUN_BOT_DIR=${explicit}`);
    return found;
  }
  for (const dir of [scriptDir, '/bot']) {
    const found = hasPosts(dir);
    if (found) return found;
  }
  throw new Error(`POSTS.json not found in ${scriptDir} or /bot`);
}

function main() {
  const source = locateSource();
  const target = join(outputDir, 'POSTS.json');
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(source, target);
  process.stdout.write(`copied ${source} -> ${target}\n`);
}

try {
  main();
} catch (err) {
  const reason = err && typeof err.message === 'string' ? err.message : String(err);
  process.stderr.write(`makefun entry failed: ${reason}\n`);
  process.exit(1);
}
