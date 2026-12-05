// ladder.js — the Word Ladder: keep every letter, add one more.
// A forged word can be locked as the foot of a ladder; from there the
// player climbs one letter at a time — the same letters, one more
// joined, rearranged into the next true word — from three letters up
// to nine. The rung the ladder stands on when it fires sets the volley's
// multiplier: the Fibonacci stair below is printed on the ladder panel
// in the game, and the forge pays exactly what the panel prints.

import { lexWords } from './lexicon.js';
import { isWord, WORD_SET } from './dictionary.js';

/** The multiplier a ladder volley earns, by the rung (the word's
 *  length) it fires from: 3 letters pay ×1, and every rung up the
 *  stair pays the sum of the two rungs below it, to ×21 at nine. */
export const LADDER_MULT = { 3: 1, 4: 2, 5: 3, 6: 5, 7: 8, 8: 13, 9: 21 };

/** The multiplier in force for one rung of the ladder. */
export function ladderMult(tier) {
  return LADDER_MULT[tier] ?? 1;
}

/** How many words the forge accepts at each rung — counted word by
 *  word from the embedded lists (Ward Book and Great Lexicon together,
 *  struck words refused), never estimated. ladderCensus() below recounts
 *  them from the lists themselves, and the self-test holds the two
 *  counts against each other. */
export const LADDER_TIERS = [
  { tier: 3, words: 4363 },
  { tier: 4, words: 10349 },
  { tier: 5, words: 21955 },
  { tier: 6, words: 38215 },
  { tier: 7, words: 50476 },
  { tier: 8, words: 58189 },
  { tier: 9, words: 57293 },
];

/** A true ladder in the forge's own book, printed on the panel as the
 *  worked example: every rung stands in the book, and every step keeps
 *  all of the last word's letters and adds exactly one more. */
export const LADDER_CHAIN = ['ear', 'gear', 'targe', 'gaiter', 'granite', 'angriest', 'reseating'];

/** Recount the census from the embedded lists themselves: every word
 *  of the Great Lexicon the forge accepts, plus the Ward Book, tallied
 *  by length. Runs in the self-test, not in the game's load path. */
export function ladderCensus() {
  const accepted = new Set();
  for (const word of lexWords()) if (isWord(word)) accepted.add(word);
  for (const word of WORD_SET) accepted.add(word);
  const counts = new Map();
  for (const word of accepted) counts.set(word.length, (counts.get(word.length) ?? 0) + 1);
  return LADDER_TIERS.map(({ tier }) => counts.get(tier) ?? 0);
}
