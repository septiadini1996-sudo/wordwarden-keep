// selftest.mjs — the build's own proof, run with: node selftest.mjs
// It checks the Ward Book's edges, proves each warden's trait moves real
// numbers, plays a greedy letter-bot through all seven nights, leaves an
// idle run to its fate, and demands two same-seed runs agree byte for byte.

import assert from 'node:assert/strict';
import {
  createRun, tick, typeLetter, tapTile, clearForge, undoForge, volley, climbLadder,
  shuffleRoad, applyEventChoice, buy, beginNextNight, forgePower, letterValue,
  tileLifeMs, snapshot,
} from './game/src/logic.js';
import { isWord, WORD_COUNT, WORD_SET } from './game/src/dictionary.js';
import { LADDER_MULT, LADDER_TIERS, LADDER_CHAIN, ladderCensus, ladderMult } from './game/src/ladder.js';
import { rarityOf } from './game/src/letters.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`ok ${passed} - ${name}`);
}

// ------------------------------------------------------------ the Ward Book
check('the book and the Great Lexicon together hold over 200,000 words', () => {
  assert.ok(WORD_COUNT >= 200000, `WORD_COUNT=${WORD_COUNT}`);
  assert.ok(WORD_SET.size >= 3000, `WORD_SET=${WORD_SET.size}`);
});
check('the book knows QUELL and LANTERN, the Lexicon knows ZYMURGY', () => {
  assert.equal(isWord('QUELL'), true);
  assert.equal(isWord('lantern'), true);
  assert.equal(isWord('Ember'), true);
  assert.equal(isWord('STING'), true);
  assert.equal(isWord('zymurgy'), true);
  assert.equal(isWord('quixotic'), true);
  assert.equal(isWord('juxtaposed'), false);
});
check('the book turns away ZXQW and BLORP on its own', () => {
  assert.equal(isWord('zxqw'), false);
  assert.equal(isWord('blorp'), false);
  assert.equal(isWord('snek'), false);
});

// ------------------------------------------------------------- the wardens
check('Bram\'s ward-stone stretches tile life from 16s to 24s', () => {
  const mira = createRun({ seed: 5, warden: 'mira' });
  const bram = createRun({ seed: 5, warden: 'bram' });
  assert.equal(tileLifeMs(mira), 16000);
  assert.equal(tileLifeMs(bram), 24000);
});
check('Mira\'s vowelcraft doubles a vowel\'s rarity, Bram\'s does not', () => {
  const mira = createRun({ seed: 5, warden: 'mira' });
  const bram = createRun({ seed: 5, warden: 'bram' });
  assert.equal(letterValue(mira, 'E'), rarityOf('E') * 2);
  assert.equal(letterValue(bram, 'E'), rarityOf('E'));
  assert.equal(letterValue(mira, 'T'), rarityOf('T'));
});
check('Sella deals a WILD tile at the head of the road, Mira does not', () => {
  const sella = createRun({ seed: 5, warden: 'sella' });
  const mira = createRun({ seed: 5, warden: 'mira' });
  assert.equal(sella.tiles[0].wild, true);
  assert.equal(mira.tiles.some((t) => t.wild), false);
});

// ------------------------------------------------------------ volley maths
check('QUELL under Bram reads 5 letters x rarity 13 = 65, push 2', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  const letters = ['Q', 'U', 'E', 'L', 'L'];
  state.tiles = state.tiles.map((t, i) => ({ ...t, letter: letters[i % letters.length], wild: false }));
  for (const ch of letters) assert.equal(typeLetter(state, ch), true);
  const power = forgePower(state);
  assert.equal(power.rarity, 13);
  assert.equal(power.value, 65);
  assert.equal(power.push, 2);
});
check('the Ward Word pays +120 and drives the horde to the ridge', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  state.wardWord = 'quell';
  state.wardDone = false;
  const letters = ['Q', 'U', 'E', 'L', 'L'];
  state.tiles = state.tiles.map((t, i) => ({ ...t, letter: letters[i % letters.length], wild: false }));
  state.enemies = [{ id: 999, kind: 'imp', name: 'SHADOW IMP', damage: 1, sprite: 'enemy-imp.png', steps: 11 }];
  for (const ch of letters) typeLetter(state, ch);
  const before = state.score;
  assert.equal(volley(state), true);
  // 65 for the word + 120 ward bonus + 25 for the banished imp.
  assert.equal(state.score - before, 65 + 120 + 25);
  // The imp is gone past the ridge; its wave ended and the next marched in.
  assert.equal(state.enemies.some((e) => e.id === 999), false);
  assert.equal(state.stats.banished, 1);
  assert.equal(state.wave, 2);
});

// ---------------------------------------------------------- the Word Ladder
function setRoad(state, letters) {
  state.tiles = state.tiles.map((t, i) => ({ ...t, letter: letters[i % letters.length], wild: false }));
}

/** Spell a word on the forge from the road's own tiles, in word order. */
function spell(state, word) {
  clearForge(state);
  for (const ch of word) {
    const usedIds = new Set(state.forge.map((f) => f.tileId));
    const tile = state.tiles.find((t) => !usedIds.has(t.id) && !t.wild && t.letter === ch);
    assert.ok(tile, `no road tile can stand for ${ch} in ${word}`);
    assert.equal(tapTile(state, tile.id), true);
  }
}

check('the ladder census recounts the printed tiers word for word', () => {
  assert.deepEqual(ladderCensus(), LADDER_TIERS.map((t) => t.words));
  const total = LADDER_TIERS.reduce((sum, t) => sum + t.words, 0);
  assert.equal(total, WORD_COUNT, `tiers sum to ${total}, the forge accepts ${WORD_COUNT}`);
  assert.deepEqual(LADDER_TIERS.map((t) => ladderMult(t.tier)), [1, 2, 3, 5, 8, 13, 21]);
  assert.equal(LADDER_MULT[9], 21);
});

check('the printed ladder chain is true: every rung a word, every step one letter more', () => {
  assert.deepEqual(LADDER_CHAIN.map((w) => w.length), [3, 4, 5, 6, 7, 8, 9]);
  for (const w of LADDER_CHAIN) assert.equal(isWord(w), true, `${w} must stand in the book`);
  for (let i = 1; i < LADDER_CHAIN.length; i++) {
    const rest = [...LADDER_CHAIN[i]];
    for (const ch of LADDER_CHAIN[i - 1]) {
      const j = rest.indexOf(ch);
      assert.ok(j >= 0, `${LADDER_CHAIN[i]} must keep every letter of ${LADDER_CHAIN[i - 1]}`);
      rest.splice(j, 1);
    }
    assert.equal(rest.length, 1, `${LADDER_CHAIN[i]} must add exactly one letter`);
  }
});

check('locking a word deals ONE bonus letter to the road, exempt in the tile count', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  setRoad(state, ['E', 'A', 'R', 'G', 'T', 'I', 'N', 'X']);
  spell(state, 'EAR');
  assert.equal(climbLadder(state), true);
  assert.equal(state.ladder.word, 'EAR');
  assert.equal(state.ladder.tier, 3);
  assert.equal(state.tiles.length, 9, 'the road holds eight letters plus the ladder tile');
  assert.equal(state.tiles.filter((t) => t.ladder).length, 1);
  assert.equal(state.ladder.bonusTileId, state.tiles.find((t) => t.ladder).id);
});

check('a ladder climbs EAR to GRANITE rung by rung and fires at exactly x8', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  state.wardWord = 'lantern'; // keep the Ward Word out of this volley's pay
  setRoad(state, ['E', 'A', 'R', 'G', 'T', 'I', 'N', 'X']);
  spell(state, 'EAR');
  assert.equal(climbLadder(state), true);
  for (const next of ['GEAR', 'TARGE', 'GAITER', 'GRANITE']) {
    spell(state, next);
    assert.equal(climbLadder(state), true, `climb to ${next}`);
  }
  assert.deepEqual(state.ladder.chain, ['EAR', 'GEAR', 'TARGE', 'GAITER', 'GRANITE']);
  assert.equal(state.ladder.tier, 7);
  state.enemies = [];
  const scoreBefore = state.score;
  const inkBefore = state.ink;
  assert.equal(volley(state), true);
  // GRANITE under Bram: rarity G2+R1+A1+N1+I1+T1+E1 = 8, value 7 x 8 = 56, tier 7 pays x8.
  assert.equal(state.score - scoreBefore, 56 * 8);
  assert.equal(state.ink - inkBefore, Math.round(56 / 10), 'ink still rides on the unclimbed value');
  assert.equal(state.stats.ladders, 1);
  assert.equal(state.stats.bestTier, 7);
  assert.equal(state.ladder, null);
  assert.equal(state.tiles.length, 8, 'the road is eight letters again');
  assert.equal(state.tiles.some((t) => t.ladder), false);
});

check('a climb to a non-word is refused and the ladder keeps its rung', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  setRoad(state, ['E', 'A', 'R', 'G', 'T', 'I', 'N', 'X']);
  spell(state, 'EAR');
  assert.equal(climbLadder(state), true);
  spell(state, 'EARX');
  assert.equal(climbLadder(state), false);
  assert.equal(state.ladder.tier, 3);
  assert.equal(state.ladder.word, 'EAR');
});

check('swapping a locked tile for its twin breaks the climb, and a half-climb cannot fire', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  setRoad(state, ['E', 'A', 'R', 'G', 'T', 'I', 'N', 'E']); // two E tiles: index 0 and 7
  spell(state, 'EAR'); // takes the FIRST E, index 0
  assert.equal(climbLadder(state), true);
  const lockedE = state.ladder.tileIds[0];
  clearForge(state);
  const twinE = state.tiles[7];
  assert.notEqual(twinE.id, lockedE);
  for (const tile of [twinE, state.tiles[1], state.tiles[2], state.tiles[3]]) {
    assert.equal(tapTile(state, tile.id), true);
  }
  assert.equal(climbLadder(state), false, 'the ladder demands its own tiles, not their twins');
  // Restore the true letters plus one more, unclimbed: the volley must refuse.
  spell(state, 'GEAR');
  const scoreBefore = state.score;
  assert.equal(volley(state), false);
  assert.equal(state.score, scoreBefore);
});

check('tier 9 pays x21 exactly, and the ladder tops out there', () => {
  const state = createRun({ seed: 9, warden: 'bram' });
  state.wardWord = 'lantern';
  setRoad(state, ['R', 'E', 'S', 'E', 'A', 'T', 'I', 'N']);
  spell(state, 'EAR');
  assert.equal(climbLadder(state), true); // deals the bonus tile
  const bonus = state.tiles.find((t) => t.ladder);
  bonus.letter = 'G'; // the ninth letter this ladder needs
  spell(state, 'RESEATING');
  state.ladder = {
    word: 'RESEATING', tier: 9,
    tileIds: state.forge.map((f) => f.tileId),
    chain: ['RESEATING'], bonusTileId: bonus.id,
  };
  assert.equal(climbLadder(state), false, 'no rung stands above nine letters');
  state.enemies = [];
  const before = state.score;
  assert.equal(volley(state), true);
  // RESEATING under Bram: rarity 1+1+1+1+1+1+1+1+2 = 10, value 9 x 10 = 90, tier 9 pays x21.
  assert.equal(state.score - before, 90 * 21);
  assert.equal(state.stats.bestTier, 9);
});

check('the bonus letter never fades, but a faded ladder letter brings the ladder down', () => {
  const state = createRun({ seed: 5, warden: 'mira' });
  state.enemies = [];
  setRoad(state, ['E', 'A', 'R', 'G', 'T', 'I', 'N', 'X']);
  spell(state, 'EAR');
  assert.equal(climbLadder(state), true);
  const bonusId = state.ladder.bonusTileId;
  tick(state, 20000); // past every tile's 16-second life
  assert.ok(state.tiles.some((t) => t.id === bonusId), 'the ladder tile outlives the road');
  assert.ok(state.ladder, 'the ladder stands while its letters are held');
  undoForge(state);
  undoForge(state);
  undoForge(state); // the locked letters go back on the road, old and fading
  tick(state, 1000);
  assert.equal(state.ladder, null, 'a faded ladder letter fells the ladder');
  assert.equal(state.tiles.some((t) => t.ladder), false, 'the bonus tile is retired with it');
  assert.equal(state.tiles.length, 8);
});

// ------------------------------------------------------------ the two bots
function formable(state, word) {
  const counts = new Map();
  let wilds = 0;
  for (const t of state.tiles) {
    if (t.wild) wilds++;
    else counts.set(t.letter, (counts.get(t.letter) ?? 0) + 1);
  }
  for (const ch of word.toUpperCase()) {
    if ((counts.get(ch) ?? 0) > 0) counts.set(ch, counts.get(ch) - 1);
    else if (wilds > 0) wilds--;
    else return false;
  }
  return true;
}

function bestWord(state) {
  let best = null;
  let bestScore = -1;
  for (const word of WORD_SET) {
    if (word.length < 3 || word.length > 8) continue;
    if (!formable(state, word)) continue;
    let rarity = 0;
    for (const ch of word.toUpperCase()) rarity += letterValue(state, ch);
    let score = word.length * rarity;
    if (state.wardWord && word === state.wardWord && !state.wardDone) score += 100000;
    if (score > bestScore) { bestScore = score; best = word; }
  }
  return best;
}

/** The greedy bot: always fire the best word the road can spell. */
function playGreedy(seed, warden) {
  const state = createRun({ seed, warden });
  let guard = 0;
  while (state.phase !== 'won' && state.phase !== 'lost' && guard++ < 30000) {
    if (state.phase === 'event') {
      const wantRepair = state.integrity <= 2;
      const idx = wantRepair && state.event.choices.some((c) => c.fx.integrity > 0)
        ? state.event.choices.findIndex((c) => c.fx.integrity > 0)
        : 0;
      applyEventChoice(state, idx);
    } else if (state.phase === 'shop') {
      if (state.integrity < 5) buy(state, 'timber');
      buy(state, 'gilded');
      buy(state, 'slower');
      buy(state, 'wild2');
      buy(state, 'inkwell');
      beginNextNight(state);
    } else {
      const word = bestWord(state);
      if (word) {
        for (const ch of word.toUpperCase()) typeLetter(state, ch);
        assert.equal(volley(state), true, `volley of ${word} refused`);
        tick(state, 900);
      } else if (state.ink >= 20) {
        shuffleRoad(state);
        tick(state, 300);
      } else {
        tick(state, 500);
      }
    }
  }
  return state;
}

check('a greedy bot holds the gate for all 7 nights', () => {
  const state = playGreedy(1234, 'mira');
  assert.equal(state.phase, 'won', `ended ${state.phase} on night ${state.night} wave ${state.wave}`);
  assert.equal(state.bestNight, 7);
  console.log(`   greedy run: score ${state.score}, volleys ${state.stats.volleys}, longest ${state.stats.longest}, ward words ${state.stats.wardWords}`);
});

check('an idle run falls — the horde always arrives', () => {
  const state = createRun({ seed: 1234, warden: 'mira' });
  let ticks = 0;
  while (state.phase === 'forge' && ticks++ < 1200) tick(state, 1000);
  assert.equal(state.phase, 'lost', `still standing after ${ticks} idle seconds`);
  assert.ok(state.night <= 2, `idle run reached night ${state.night}`);
  console.log(`   idle run: gate fell on night ${state.night} after ${ticks} seconds`);
});

check('two runs of one seed replay byte for byte', () => {
  const a = playGreedy(777, 'sella');
  const b = playGreedy(777, 'sella');
  assert.equal(JSON.stringify(snapshot(a)), JSON.stringify(snapshot(b)));
  assert.equal(a.phase, 'won');
});

console.log(`\nWORDWARDEN self-test: all ${passed} checks passed, Ward Book holds ${WORD_COUNT} words.`);
