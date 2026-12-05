// shots.js — the four staged frames of the dossier. Each one composes a
// real state of the real engine (a seed hunted until the Ward Word is
// QUELL, a night actually cleared into its event, a market actually
// stocked) and freezes it: nothing here is drawn that the game itself
// could not show, and no clock runs while a frame is being taken.

import { createRun, tileLifeMs, WAVES_PER_NIGHT } from './logic.js';
import { EVENTS } from './events.js';
import { draw } from './render.js';

const ENEMIES = {
  imp: { kind: 'imp', name: 'SHADOW IMP', damage: 1, sprite: 'enemy-imp.png' },
  hound: { kind: 'hound', name: 'EMBER HOUND', damage: 1, sprite: 'enemy-hound.png' },
  brute: { kind: 'brute', name: 'DUSK BRUTE', damage: 2, sprite: 'enemy-brute.png' },
  wraith: { kind: 'wraith', name: 'PALE WRAITH', damage: 1, sprite: 'enemy-wraith.png' },
};

function enemy(kind, steps, id) {
  return { id, ...ENEMIES[kind], steps };
}

/** Lay exact letters on the road with believable ages already on them. */
function setRoad(state, letters, ages = []) {
  state.tiles = state.tiles.map((tile, i) => {
    const letter = letters[i % letters.length];
    const life = tileLifeMs(state);
    return {
      ...tile,
      letter,
      wild: letter === '*',
      life,
      bornAt: state.now - Math.floor(life * (ages[i] ?? 0.15)),
    };
  });
}

function setForge(state, count) {
  state.forge = state.tiles.slice(0, count).map((t) => ({ tileId: t.id, letter: t.letter }));
}

/** The cover: night 3, wave 4, the Ward Word QUELL already on the forge. */
function stageCover(ui) {
  let state = null;
  for (let seed = 1; seed < 500 && !state; seed++) {
    const run = createRun({ seed, warden: 'bram' });
    if (run.wardWord === 'quell') state = run;
  }
  state.night = 3;
  state.wave = 4;
  state.integrity = 4;
  state.ink = 47;
  state.score = 1340;
  state.bestNight = 2;
  state.stats = { volleys: 21, words: 21, longest: 'LANTERN', wardWords: 1, banished: 7, expired: 9, ladders: 1, bestTier: 7 };
  setRoad(state, ['Q', 'U', 'E', 'L', 'L', 'A', 'R', 'T'], [0.1, 0.2, 0.05, 0.3, 0.55, 0.25, 0.7, 0.4]);
  setForge(state, 5);
  // The ladder stands locked on QUELL at tier 5, and the forge has dealt
  // its bonus letter at the road's end: QUELL + S climbs to QUELLS.
  const bonus = { id: 907, letter: 'S', wild: false, bornAt: state.now, life: tileLifeMs(state), ladder: true };
  state.tiles.push(bonus);
  state.ladder = {
    word: 'QUELL', tier: 5,
    tileIds: state.forge.map((f) => f.tileId),
    chain: ['QUELL'],
    bonusTileId: bonus.id,
  };
  state.enemies = [enemy('imp', 3, 901), enemy('wraith', 5, 905), enemy('hound', 7, 902), enemy('brute', 10, 903)];
  state.creepIn = 9000;
  ui.detailTileId = state.tiles[0].id;
  return state;
}

/** The event frame: night 2 cleared, the lantern card on the table. */
function stageEvent(ui) {
  const state = createRun({ seed: 77, warden: 'mira' });
  state.night = 2;
  state.wave = WAVES_PER_NIGHT;
  state.integrity = 4;
  state.ink = 63;
  state.score = 940;
  state.bestNight = 1;
  state.stats = { volleys: 14, words: 14, longest: 'EMBER', wardWords: 1, banished: 4, expired: 6, ladders: 0, bestTier: 0 };
  setRoad(state, ['E', 'M', 'B', 'E', 'R', 'S', 'T', 'A'], [0.2, 0.1, 0.35, 0.5, 0.15, 0.6, 0.3, 0.45]);
  state.enemies = [enemy('hound', 8, 904)];
  state.event = EVENTS.find((e) => e.id === 'stray-lantern');
  state.phase = 'event';
  void ui;
  return state;
}

/** The market frame: dawn after night 2, one card already owned. */
function stageShop(ui) {
  const state = createRun({ seed: 41, warden: 'sella' });
  state.night = 2;
  state.wave = WAVES_PER_NIGHT;
  state.integrity = 4;
  state.ink = 86;
  state.score = 940;
  state.bestNight = 1;
  state.stats = { volleys: 14, words: 14, longest: 'EMBER', wardWords: 1, banished: 4, expired: 6, ladders: 0, bestTier: 0 };
  state.upgrades.gilded = true;
  setRoad(state, ['S', 'T', 'I', 'N', 'G', 'A', 'L', 'E'], [0.15, 0.3, 0.1, 0.5, 0.25, 0.6, 0.35, 0.2]);
  state.enemies = [];
  state.phase = 'shop';
  void ui;
  return state;
}

/** Paint one staged frame onto the canvas. */
export function stageShot(ctx, name, ui) {
  if (name === 'menu') {
    ui.screen = 'menu';
    ui.wardenChoice = 'mira';
    ui.best = { night: 5, score: 2310 };
    draw(ctx, null, ui);
    return;
  }
  ui.screen = 'game';
  const state = name === 'event' ? stageEvent(ui) : name === 'shop' ? stageShop(ui) : stageCover(ui);
  draw(ctx, state, ui);
}
