// make.fun entry point for boost-x-daily-20261202-0600.
//
// Node 22, ES modules, standard library only, no network. The job is small on
// purpose: read POSTS.json from next to this file (the repository root, also
// mounted at /bot inside the grader), check that it really is a posts list of
// https x.com/twitter.com permalinks, and only then place a byte-identical copy
// at <output>/POSTS.json. Running it twice in a row must produce the same
// bytes; anything malformed stops the run with a reason on stderr and exit 1.
//
// Both halves are relocatable for local runs:
//   MAKEFUN_BOT_DIR    directory holding POSTS.json (default: this script's dir, then /bot)
//   MAKEFUN_OUTPUT_DIR directory to write into (default: /output)
//
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const POST_HOSTS = new Set(['x.com', 'twitter.com']);
const STATUS_PATH = /^\/[A-Za-z0-9_]+\/status\/\d+\/?$/;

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

// One entry: an https status permalink on x.com or twitter.com, hosts matched
// after dropping a www./mobile. prefix so the mobile links still pass.
function checkPost(item, index) {
  const where = `posts[${index}]`;
  if (typeof item !== 'string') throw new Error(`${where} must be a string`);
  let url;
  try {
    url = new URL(item);
  } catch {
    throw new Error(`${where} is not a URL: ${item}`);
  }
  const host = url.hostname.replace(/^(?:www|mobile)\./, '');
  if (url.protocol !== 'https:') throw new Error(`${where} must use https: ${item}`);
  if (!POST_HOSTS.has(host)) throw new Error(`${where} is not an x.com/twitter.com link: ${item}`);
  if (!STATUS_PATH.test(url.pathname)) throw new Error(`${where} is not a /<user>/status/<id> link: ${item}`);
}

// Read the file, then insist on a shape worth handing in: an object holding a
// non-empty "posts" array of at most four valid permalinks. Returns the raw
// text so the copy step stays byte-identical to the source.
function readPosts(source) {
  const text = readFileSync(source, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(`POSTS.json is not valid JSON: ${err.message}`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('POSTS.json must hold a JSON object');
  }
  if (!Array.isArray(parsed.posts)) throw new Error('POSTS.json needs a "posts" array');
  if (parsed.posts.length < 1 || parsed.posts.length > 4) {
    throw new Error(`POSTS.json needs 1 to 4 posts, found ${parsed.posts.length}`);
  }
  parsed.posts.forEach(checkPost);
  return text;
}

function main() {
  const source = locateSource();
  const target = join(outputDir, 'POSTS.json');
  const text = readPosts(source);
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(source, target);
  if (readFileSync(target, 'utf8') !== text) throw new Error(`copy at ${target} does not match its source`);
  process.stdout.write(`copied ${source} -> ${target}\n`);
}

try {
  main();
} catch (err) {
  const reason = err && typeof err.message === 'string' ? err.message : String(err);
  process.stderr.write(`makefun entry failed: ${reason}\n`);
  process.exit(1);
}
