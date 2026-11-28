// Entry for the make.fun bounty makefun-x-reposts-02 (Node 22, standard library only).
//
// The entry is three quote posts of my own on X, all from @HifiKun, each quoting a
// different one of make.fun's newest posts on @makefunai and carrying @makefunai plus
// my play code in its own words. POSTS.json at the repository root names them.
// This program only hands that list to the house: it reads POSTS.json, checks the
// list has the shape the gate wants (1 to 15 X post addresses), and writes the same
// bytes to /output/POSTS.json. The house reads the posts themselves from X and scores
// 2 points per repost and per quote and 1 point per like; nothing written here is scored.
//
// Local run (from the repository root):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  console.error('POSTS.json is not valid JSON');
  process.exit(1);
}

const posts = (parsed as { posts?: unknown }).posts;
const address = /^https:\/\/(x\.com|twitter\.com)\/(\w+)\/status\/\d+$/;
if (
  !Array.isArray(posts) ||
  posts.length < 1 ||
  posts.length > 15 ||
  posts.some((p) => typeof p !== 'string' || !address.test(p))
) {
  console.error('POSTS.json must hold {"posts": [...]} with 1 to 15 X post addresses');
  process.exit(1);
}

// The bounty scores posts from one X account only, so every address must name
// the same handle; a mixed list would leave the house unable to tell whose
// posts they are.
const handles = new Set(
  (posts as string[]).map((p) => (address.exec(p) as RegExpExecArray)[2].toLowerCase()),
);
if (handles.size !== 1) {
  console.error('POSTS.json must name posts from one X account only');
  process.exit(1);
}

// One post per slot: the bounty counts each quoted @makefunai post once, so
// a repeated address would waste a slot and score fewer posts than listed.
// Compare case-insensitively with twitter.com unified to x.com, since both
// spellings name the same post.
const seen = new Set<string>();
for (const p of posts as string[]) {
  const key = p.toLowerCase().replace('twitter.com', 'x.com');
  if (seen.has(key)) {
    console.error('POSTS.json repeats a post address: ' + p);
    process.exit(1);
  }
  seen.add(key);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
