// build-lexicon.mjs — builds game/src/lexicon.js, the Great Lexicon.
//
// Source: dwyl/english-words, words.txt (raw GitHub). The list is
// normalised (lowercase, a-z only, deduped) and filtered to the lengths
// the forge can actually play — three to nine letters — then packed as a
// front-coded sorted string: each entry is one digit (how many letters it
// shares with the word before it) followed by its remaining suffix.
// Every 64th word is indexed by head word and blob offset so a lookup
// binary-searches the index, then decodes at most one block.
//
// Run: node build-lexicon.mjs <path-to-words.txt>

import { readFileSync, writeFileSync } from 'node:fs';

const src = process.argv[2];
if (!src) { console.error('usage: node build-lexicon.mjs <words.txt>'); process.exit(1); }

const rawTokens = readFileSync(src, 'utf8').split(/\s+/).filter(Boolean);
const unique = new Set();
for (const token of rawTokens) {
  const w = token.trim().toLowerCase();
  if (/^[a-z]+$/.test(w)) unique.add(w);
}
const words = [...unique].filter((w) => w.length >= 3 && w.length <= 9).sort();
console.log(`raw tokens ${rawTokens.length}, unique alpha ${unique.size}, playable 3-9 letters ${words.length}`);

// ---- front-code ------------------------------------------------------------
const BLOCK = 64;
let blob = '';
const heads = [];
const offs = [];
let prev = '';
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  if (i % BLOCK === 0) { heads.push(w); offs.push(blob.length); prev = ''; }
  let shared = 0;
  while (shared < w.length && shared < prev.length && w[shared] === prev[shared]) shared++;
  blob += String(shared) + w.slice(shared);
  prev = w;
}
console.log(`blob ${blob.length} bytes, blocks ${heads.length}`);

// ---- lookup (same code that ships, used here to prove the packing) --------
function lexHas(word) {
  const w = String(word).toLowerCase();
  let lo = 0, hi = heads.length - 1, block = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (heads[mid] <= w) { block = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (block < 0) return false;
  let pos = offs[block];
  let current = '';
  for (let n = 0; n < BLOCK && pos < blob.length; n++) {
    const shared = blob.charCodeAt(pos) - 48; pos++;
    let suffix = '';
    while (pos < blob.length) {
      const c = blob.charCodeAt(pos);
      if (c >= 48 && c <= 57) break;
      suffix += blob[pos]; pos++;
    }
    current = current.slice(0, shared) + suffix;
    if (current === w) return true;
    if (current > w) return false;
  }
  return false;
}

// ---- prove the packing round-trips -----------------------------------------
for (const w of words) if (!lexHas(w)) { console.error(`MISSING ${w}`); process.exit(1); }
for (const probe of ['zxqw', 'blorp', 'snek', 'qqq', 'juxtaposed', 'counterrevolution']) {
  if (lexHas(probe)) { console.error(`FALSE POSITIVE ${probe}`); process.exit(1); }
}
for (const probe of ['quell', 'lantern', 'ember', 'sting', 'zymurgy', 'quixotic', 'aardvark']) {
  if (!lexHas(probe)) { console.error(`MISSING PROBE ${probe}`); process.exit(1); }
}
console.log('round-trip OK: every word found, probes correct');

// ---- emit -------------------------------------------------------------------
const out = `// lexicon.js — the Great Lexicon: every English word the forge accepts
// beyond the Ward Book's curated pages. Source: dwyl/english-words
// (words.txt, raw ${rawTokens.length} entries), normalised to lowercase
// a-z, deduped (${unique.size}), and filtered to the playable lengths of
// three to nine letters (${words.length} words).
//
// The list is packed as a front-coded sorted string: each entry is one
// digit (letters shared with the word before it) plus its suffix. Every
// 64th word is indexed by head and blob offset; a lookup binary-searches
// the index, then decodes at most one block of 64.

export const LEXICON_COUNT = ${words.length};

const LEX_BLOB = ${JSON.stringify(blob)};

const LEX_HEADS = ${JSON.stringify(heads)};

const LEX_OFFS = ${JSON.stringify(offs)};

/** Whether a word (any case) stands in the Great Lexicon. */
export function lexHas(word) {
  const w = String(word).toLowerCase();
  let lo = 0, hi = LEX_HEADS.length - 1, block = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (LEX_HEADS[mid] <= w) { block = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (block < 0) return false;
  let pos = LEX_OFFS[block];
  let current = '';
  for (let n = 0; n < 64 && pos < LEX_BLOB.length; n++) {
    const shared = LEX_BLOB.charCodeAt(pos) - 48; pos++;
    let suffix = '';
    while (pos < LEX_BLOB.length) {
      const c = LEX_BLOB.charCodeAt(pos);
      if (c >= 48 && c <= 57) break;
      suffix += LEX_BLOB[pos]; pos++;
    }
    current = current.slice(0, shared) + suffix;
    if (current === w) return true;
    if (current > w) return false;
  }
  return false;
}
`;
writeFileSync(new URL('./game/src/lexicon.js', import.meta.url), out);
console.log(`wrote game/src/lexicon.js (${out.length} bytes)`);
