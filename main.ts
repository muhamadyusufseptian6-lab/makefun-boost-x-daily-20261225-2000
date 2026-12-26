// Boost-X Daily 25 Dec 2026 entry program (Node 22, standard library only).
// The entry is the posts themselves: up to 4 public X posts from one account,
// each quoting a different @makefunai pool post, each carrying @makefunai,
// make.fun and the play code. This program only validates POSTS.json and
// copies it byte-for-byte to the output directory; nothing it writes is scored.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'));
let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString('utf8'));
} catch {
  fail('not valid JSON');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('posts must be a list of 1 to 4 addresses');
}

const seenIds = new Set<string>();
let account: string | null = null;
for (const item of posts) {
  if (typeof item !== 'string') fail('every post address must be a string');
  const match = item.match(
    /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/,
  );
  if (!match) fail(`not an X post address as X's Share button gives it: ${item}`);
  const [, handle, id] = match;
  // The /i/web/status/<id> form hides the account, so it cannot prove the
  // one-account rule here; hand in the handle form instead.
  if (handle.toLowerCase() === 'makefunai') fail('a post by @makefunai itself never counts');
  if (id.length < 10 || /^0+$/.test(id)) fail(`placeholder or malformed post id: ${id}`);
  if (seenIds.has(id)) fail(`duplicate post id: ${id}`);
  seenIds.add(id);
  if (account === null) account = handle.toLowerCase();
  else if (account !== handle.toLowerCase()) fail('all posts must come from one X account');
}

mkdirSync(OUTPUT_DIR, { recursive: true });
const destination = join(OUTPUT_DIR, 'POSTS.json');
writeFileSync(destination, raw);
if (!readFileSync(destination).equals(raw)) fail('output copy differs from POSTS.json');
console.log(`ok: ${posts.length} post(s) from @${account} copied to ${destination}`);
