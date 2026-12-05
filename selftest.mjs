// selftest.mjs — the build's own proof, run with: node selftest.mjs
// It checks the Ward Book's edges, proves each warden's trait moves real
// numbers, plays a greedy letter-bot through all seven nights, leaves an
// idle run to its fate, and demands two same-seed runs agree byte for byte.

import assert from 'node:assert/strict';
import {
  createRun, tick, typeLetter, volley, shuffleRoad, applyEventChoice,
  buy, beginNextNight, forgePower, letterValue, tileLifeMs, snapshot,
} from './game/src/logic.js';
import { isWord, WORD_COUNT, WORD_SET } from './game/src/dictionary.js';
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
