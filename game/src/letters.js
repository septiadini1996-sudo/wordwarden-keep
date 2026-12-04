// letters.js — the letter road's raw material: how rare each letter is
// (its printed corner value) and how often it rides the road (the bag).

/** Rarity: the number printed on a tile's corner; a word's rarity is the
 *  sum of its letters, and letters x rarity is the volley it fires. */
export const RARITY = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 9, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How many of each letter sit in the road bag (common letters ride often). */
export const BAG_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1,
  K: 1, L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6,
  U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

/** The flat bag the road draws from, built once from BAG_COUNTS. */
export const BAG = (() => {
  const bag = [];
  for (const letter of Object.keys(BAG_COUNTS)) {
    for (let i = 0; i < BAG_COUNTS[letter]; i++) bag.push(letter);
  }
  return bag;
})();

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

/** The rarity of one letter, 0 for anything the road never deals. */
export function rarityOf(letter) {
  return RARITY[letter] ?? 0;
}

/** Draw one letter from the bag with the run's generator. */
export function drawLetter(rng) {
  return BAG[rng.int(BAG.length)];
}
