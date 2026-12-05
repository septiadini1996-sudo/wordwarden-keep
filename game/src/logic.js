// logic.js — the whole game as a pure, deterministic machine.
// No DOM, no clock of its own: the shell (and the self-test) advance it
// with tick(state, ms) and drive it with the forge/shop/event calls below.
// Every draw of chance comes from the run's seeded generator, so a run
// replays step for step from its seed.

import { makeRng } from './random.js';
import { drawLetter, rarityOf, VOWELS } from './letters.js';
import { wardenById } from './wardens.js';
import { isWord, WARD_CANDIDATES } from './dictionary.js';
import { EVENTS } from './events.js';
import { shopItem } from './shop.js';

export const NIGHTS = 7;
export const WAVES_PER_NIGHT = 6;
export const ROAD_TILES = 8;
export const TRACK_FAR = 12; // an enemy driven past this step is banished
export const GATE_MAX = 6;
export const TILE_LIFE_MS = 16_000;
export const SHUFFLE_COST = 5;
export const WARD_BONUS = 120;
export const BANISH_SCORE = 25;

const ENEMY_KINDS = [
  { kind: 'imp', name: 'SHADOW IMP', damage: 1, sprite: 'enemy-imp.png' },
  { kind: 'hound', name: 'EMBER HOUND', damage: 1, sprite: 'enemy-hound.png' },
  { kind: 'brute', name: 'DUSK BRUTE', damage: 2, sprite: 'enemy-brute.png' },
  { kind: 'wraith', name: 'PALE WRAITH', damage: 1, sprite: 'enemy-wraith.png' },
];

/** How fast the horde creeps on its own, by night (ms per step). */
function creepEveryMs(night) {
  return Math.max(5_200, 9_500 - night * 550);
}

/** A fresh run: night 1, wave 1, a full gate, an empty purse. */
export function createRun({ seed = 1, warden = 'mira' } = {}) {
  const rng = makeRng(seed);
  const state = {
    rng,
    seed,
    warden: wardenById(warden),
    phase: 'forge', // forge | event | shop | won | lost
    night: 1,
    wave: 0,
    now: 0,
    creepIn: 0,
    integrity: 5,
    ink: 12,
    score: 0,
    tiles: [],
    forge: [], // [{ tileId, letter }]
    enemies: [],
    wardWord: null,
    wardDone: false,
    wardSpawned: 0,
    spawnCount: 0,
    nextId: 1,
    upgrades: { gilded: false, slower: false, wild2: false, inkwell: false },
    pending: { closer: 0, noWard: false, wardBonus: 0, lifeMult: 1 },
    nightFx: { wardBonus: 0, lifeMult: 1 },
    event: null,
    lastEventId: null,
    feedback: { text: 'The road is quiet. Forge a word before the mist arrives.', kind: 'info' },
    shake: 0,
    stats: { volleys: 0, words: 0, longest: '', wardWords: 0, banished: 0, expired: 0 },
    bestNight: 0,
  };
  startNight(state);
  return state;
}

/** The tile lifetime in force right now, with every modifier applied.
 *  The night's own multiplier rides in nightFx: startNight moves it there
 *  from pending before pending is wiped, so a fate that lengthens or
 *  shortens tile life holds for every tile the night deals, not just the
 *  first road. */
export function tileLifeMs(state) {
  const nightMult = state.nightFx ? state.nightFx.lifeMult : state.pending.lifeMult;
  let life = TILE_LIFE_MS * state.warden.tileLifeMult * nightMult;
  if (state.upgrades.slower) life *= 1.25;
  return Math.round(life);
}

function say(state, text, kind = 'info') {
  state.feedback = { text, kind };
}

/** Begin a night: a new Ward Word (unless the library burned), a full
 *  road of tiles, and the first wave on the track. */
export function startNight(state) {
  state.wave = 0;
  state.wardDone = false;
  state.wardSpawned = 0;
  // The night's inheritance from the last fate card: kept in nightFx so
  // the pending wipe at the end of this function cannot spend it early —
  // a promised Ward Word bonus must still be there when the word is fired.
  state.nightFx = { wardBonus: state.pending.wardBonus, lifeMult: state.pending.lifeMult };
  state.wardWord = state.pending.noWard ? null : state.rng.pick(WARD_CANDIDATES);
  state.tiles = [];
  state.forge = [];
  for (let i = 0; i < ROAD_TILES; i++) state.tiles.push(spawnTile(state));
  spawnWave(state);
  state.pending = { closer: 0, noWard: false, wardBonus: 0, lifeMult: 1 };
}

function spawnTile(state) {
  const tile = { id: state.nextId++, letter: '', wild: false, bornAt: state.now, life: tileLifeMs(state) };
  // The ward drip: every fifth tile dealt carries the next letter the
  // Ward Word still needs, so the word can always be hunted on the road.
  state.spawnCount++;
  if (state.wardWord && !state.wardDone && state.spawnCount % 5 === 0) {
    tile.letter = state.wardWord[state.wardSpawned % state.wardWord.length].toUpperCase();
    state.wardSpawned++;
  } else {
    tile.letter = drawLetter(state.rng);
  }
  return tile;
}

/** Put a wave's horde on the track, nearer and meaner as nights deepen. */
export function spawnWave(state) {
  state.wave++;
  state.enemies = [];
  const count = Math.min(5, 2 + (state.wave > 3 ? 1 : 0) + (state.night >= 4 ? 1 : 0));
  for (let i = 0; i < count; i++) {
    // From night 2 the second marcher is always a Pale Wraith; from
    // night 3 the last is a Dusk Brute; the rest are dealt by chance.
    const kind = state.night >= 3 && i === count - 1
      ? ENEMY_KINDS[2]
      : state.night >= 2 && i === 1
        ? ENEMY_KINDS[3]
        : ENEMY_KINDS[state.rng.int(2)];
    const steps = Math.max(4, state.rng.range(7, 10) - Math.floor(state.night / 3) - state.pending.closer);
    state.enemies.push({ id: state.nextId++, ...kind, steps });
  }
  state.enemies.sort((a, b) => a.steps - b.steps);
  // Sella's gift (and the Second Wild) ride at the head of the road.
  const wilds = state.warden.wildPerWave + (state.upgrades.wild2 ? 1 : 0);
  for (let i = 0; i < Math.min(wilds, state.tiles.length); i++) {
    state.tiles[i] = { ...state.tiles[i], wild: true, letter: '*' };
  }
  state.creepIn = creepEveryMs(state.night);
}

function advanceHorde(state, steps) {
  for (const enemy of state.enemies) enemy.steps -= steps;
  resolveGateHits(state);
}

function resolveGateHits(state) {
  const hitters = state.enemies.filter((e) => e.steps <= 0);
  for (const enemy of hitters) {
    state.integrity -= enemy.damage;
    say(state, `${enemy.name} hits the gate for ${enemy.damage}!`, 'bad');
  }
  if (hitters.length > 0) {
    state.enemies = state.enemies.filter((e) => e.steps > 0);
    if (state.integrity <= 0) {
      state.integrity = 0;
      state.phase = 'lost';
      state.bestNight = Math.max(state.bestNight, state.night - 1);
      return;
    }
  }
  checkWaveEnd(state);
}

function checkWaveEnd(state) {
  if (state.phase !== 'forge' || state.enemies.length > 0) return;
  if (state.wave >= WAVES_PER_NIGHT) {
    if (state.night >= NIGHTS) {
      state.phase = 'won';
      state.bestNight = NIGHTS;
    } else {
      drawEvent(state);
    }
  } else {
    spawnWave(state);
  }
}

/** The intermission choice: a card the run has not just seen. */
export function drawEvent(state) {
  const pool = EVENTS.filter((e) => e.id !== state.lastEventId);
  state.event = state.rng.pick(pool);
  state.lastEventId = state.event.id;
  state.phase = 'event';
}

/** Take one side of the night's card; its printed effects apply at once,
 *  and the ones marked for tonight wait in state.pending. */
export function applyEventChoice(state, index) {
  if (state.phase !== 'event' || !state.event) return false;
  const choice = state.event.choices[index];
  if (!choice) return false;
  const fx = choice.fx;
  if (fx.ink) state.ink = Math.max(0, state.ink + fx.ink);
  if (fx.score) state.score += fx.score;
  if (fx.integrity) state.integrity = Math.min(GATE_MAX, state.integrity + fx.integrity);
  if (fx.hordeCloser) state.pending.closer += fx.hordeCloser;
  if (fx.noWard) state.pending.noWard = true;
  if (fx.wardBonus) state.pending.wardBonus += fx.wardBonus;
  if (fx.nightLifeMult) state.pending.lifeMult *= fx.nightLifeMult;
  state.event = null;
  state.phase = 'shop';
  return true;
}

/** Buy a Dawn Market card. Timber may be bought again; the rest are owned. */
export function buy(state, itemId) {
  if (state.phase !== 'shop') return false;
  const item = shopItem(itemId);
  if (!item) return false;
  if (item.once && state.upgrades[itemId]) return false;
  if (item.id === 'timber' && state.integrity >= GATE_MAX) return false;
  if (state.ink < item.cost) {
    say(state, `Not enough ink for ${item.name} — it costs ${item.cost}.`, 'bad');
    return false;
  }
  state.ink -= item.cost;
  if (item.id === 'timber') state.integrity = Math.min(GATE_MAX, state.integrity + 1);
  else state.upgrades[itemId] = true;
  say(state, `${item.name} is yours. ${item.detail}`, 'good');
  return true;
}

/** Close the market and march into the next night. */
export function beginNextNight(state) {
  if (state.phase !== 'shop') return false;
  state.night++;
  state.bestNight = Math.max(state.bestNight, state.night - 1);
  state.phase = 'forge';
  startNight(state);
  say(state, `Night ${state.night} of ${NIGHTS}. The horde returns to the road.`, 'info');
  return true;
}

/** The letters of the word on the forge, as a string. */
export function forgeWord(state) {
  return state.forge.map((f) => f.letter).join('');
}

/** The rarity of a letter under the warden on watch and the market's gold. */
export function letterValue(state, letter) {
  let value = rarityOf(letter);
  if (state.warden.vowelDouble && VOWELS.has(letter)) value *= 2;
  if (state.upgrades.gilded) value *= 2;
  return value;
}

/** The volley the forge would fire now: letters x rarity, and its push. */
export function forgePower(state) {
  const rarity = state.forge.reduce((sum, f) => sum + letterValue(state, f.letter), 0);
  const value = state.forge.length * rarity;
  const push = state.forge.length === 0 ? 0 : 1 + Math.floor(rarity / 8);
  return { rarity, value, push };
}

function tileById(state, id) {
  return state.tiles.find((t) => t.id === id) ?? null;
}

/** Tap a road tile onto the forge (a WILD tile waits for its letter). */
export function tapTile(state, tileId, asLetter = null) {
  if (state.phase !== 'forge') return false;
  const tile = tileById(state, tileId);
  if (!tile || state.forge.some((f) => f.tileId === tileId)) return false;
  if (state.forge.length >= 9) return false;
  const letter = tile.wild ? (asLetter ?? 'A') : tile.letter;
  state.forge.push({ tileId, letter });
  return true;
}

/** Type a letter: the first free road tile that can stand for it is taken. */
export function typeLetter(state, letter) {
  if (state.phase !== 'forge') return false;
  const wanted = String(letter).toUpperCase();
  if (!/^[A-Z]$/.test(wanted)) return false;
  const used = new Set(state.forge.map((f) => f.tileId));
  const plain = state.tiles.find((t) => !t.wild && t.letter === wanted && !used.has(t.id));
  if (plain) return tapTile(state, plain.id);
  const wild = state.tiles.find((t) => t.wild && !used.has(t.id));
  if (wild) return tapTile(state, wild.id, wanted);
  return false;
}

/** Take the last letter off the forge. */
export function undoForge(state) {
  if (state.phase !== 'forge') return false;
  return state.forge.pop() !== undefined;
}

/** Send every forged letter back to the road unused. */
export function clearForge(state) {
  state.forge = [];
}

/** Burn ink to sweep the unused road and deal a fresh one. */
export function shuffleRoad(state) {
  if (state.phase !== 'forge') return false;
  if (state.ink < SHUFFLE_COST) {
    say(state, `Shuffling the road costs ${SHUFFLE_COST} ink.`, 'bad');
    return false;
  }
  state.ink -= SHUFFLE_COST;
  const used = new Set(state.forge.map((f) => f.tileId));
  state.tiles = state.tiles.map((t) => (used.has(t.id) ? t : spawnTile(state)));
  say(state, 'The road is swept and dealt anew.', 'info');
  return true;
}

/** Fire the forged word. A word outside the Ward Book is turned away and
 *  the forge keeps its letters; a true word drives the whole horde back. */
export function volley(state) {
  if (state.phase !== 'forge') return false;
  const word = forgeWord(state);
  if (word.length < 3) {
    say(state, 'A volley needs a word of 3 or more letters.', 'bad');
    state.shake++;
    return false;
  }
  if (!isWord(word)) {
    say(state, `${word} — NOT IN THE WARD BOOK. The forge turns it away.`, 'bad');
    state.shake++;
    return false;
  }
  const { rarity, value, push } = forgePower(state);
  const isWard = state.wardWord !== null && word.toLowerCase() === state.wardWord;
  let gained = value;
  let realPush = push;
  if (isWard && !state.wardDone) {
    gained += WARD_BONUS + (state.nightFx ? state.nightFx.wardBonus : state.pending.wardBonus);
    realPush = TRACK_FAR; // a full pushback, to the ridge
    state.wardDone = true;
    state.stats.wardWords++;
  }
  state.score += gained;
  state.ink += Math.round(value / 10) + (state.upgrades.inkwell ? 2 : 0);
  state.stats.volleys++;
  state.stats.words++;
  if (word.length > state.stats.longest.length) state.stats.longest = word;
  const usedIds = new Set(state.forge.map((f) => f.tileId));
  state.tiles = state.tiles.map((t) => (usedIds.has(t.id) ? spawnTile(state) : t));
  state.forge = [];
  for (const enemy of state.enemies) enemy.steps += realPush;
  const before = state.enemies.length;
  state.enemies = state.enemies.filter((e) => e.steps <= TRACK_FAR);
  const banished = before - state.enemies.length;
  if (banished > 0) {
    state.stats.banished += banished;
    state.score += banished * BANISH_SCORE;
  }
  say(
    state,
    isWard
      ? `${word} — THE WARD WORD! +${gained} and a full pushback.`
      : `${word} = ${word.length} letters × rarity ${rarity} = ${value} VOLLEY — the horde falls back ${realPush}.`,
    'good',
  );
  checkWaveEnd(state);
  return true;
}

/** Advance the run's clock: tiles age and fall, the horde creeps, and
 *  every fall and every creep step walks the horde toward the gate. */
export function tick(state, ms) {
  if (state.phase !== 'forge' || ms <= 0) return;
  state.now += ms;
  const used = new Set(state.forge.map((f) => f.tileId));
  let fell = 0;
  state.tiles = state.tiles.map((t) => {
    if (!used.has(t.id) && state.now - t.bornAt >= t.life) {
      fell++;
      return spawnTile(state);
    }
    return t;
  });
  if (fell > 0) {
    state.stats.expired += fell;
    say(state, fell === 1 ? 'A letter fades — the horde advances 1 step.' : `${fell} letters fade — the horde advances ${fell} steps.`, 'bad');
    advanceHorde(state, fell);
    if (state.phase !== 'forge') return;
  }
  state.creepIn -= ms;
  if (state.creepIn <= 0) {
    state.creepIn += creepEveryMs(state.night);
    advanceHorde(state, 1);
  }
}

/** A plain-data snapshot of the run, for replay checks and saves. */
export function snapshot(state) {
  return {
    phase: state.phase,
    night: state.night,
    wave: state.wave,
    integrity: state.integrity,
    ink: state.ink,
    score: state.score,
    wardWord: state.wardWord,
    tiles: state.tiles.map((t) => (t.wild ? '*' : t.letter)),
    enemies: state.enemies.map((e) => `${e.kind}@${e.steps}`),
    stats: { ...state.stats },
  };
}
