// main.js — the shell around the machine: canvas, input and the clock.
// The engine in logic.js knows nothing of the DOM; this file feeds it
// clicks, keys and elapsed milliseconds, and paints what render.js draws.

import {
  createRun, tick, tapTile, typeLetter, undoForge, volley, climbLadder, shuffleRoad,
  applyEventChoice, buy, beginNextNight,
} from './logic.js';
import { createUi, draw, regions, hitTest, VIEW } from './render.js';
import { loadSprites } from './sprites.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const ui = createUi();
let state = null;

const savedBest = (() => {
  try { return JSON.parse(localStorage.getItem('wordwarden-best') ?? 'null'); } catch { return null; }
})();
if (savedBest) ui.best = savedBest;

function rememberBest() {
  if (!state) return;
  ui.best.night = Math.max(ui.best.night, state.bestNight, state.phase === 'won' ? 7 : state.night - 1);
  ui.best.score = Math.max(ui.best.score, state.score);
  try { localStorage.setItem('wordwarden-best', JSON.stringify(ui.best)); } catch { /* private mode */ }
}

function startRun() {
  const seed = Number(params.get('seed')) || (Date.now() % 1_000_000);
  state = createRun({ seed, warden: ui.wardenChoice });
  ui.screen = 'game';
  ui.detailTileId = null;
}

function canvasPoint(event) {
  const box = canvas.getBoundingClientRect();
  return [
    (event.clientX - box.left) * (VIEW.W / box.width),
    (event.clientY - box.top) * (VIEW.H / box.height),
  ];
}

canvas.addEventListener('click', (event) => {
  const [x, y] = canvasPoint(event);
  const hit = hitTest(regions(state, ui), x, y);
  if (!hit) return;
  if (ui.screen === 'menu') {
    if (hit.kind === 'play') startRun();
    else if (hit.kind === 'howto') ui.showHowto = true;
    else if (hit.kind === 'closeHowto') ui.showHowto = false;
    else if (hit.kind === 'warden') ui.wardenChoice = hit.id;
    return;
  }
  if (!state) return;
  if (hit.kind === 'tile') {
    if (tapTile(state, hit.id)) ui.detailTileId = hit.id;
  } else if (hit.kind === 'volley') volley(state);
  else if (hit.kind === 'climb') climbLadder(state);
  else if (hit.kind === 'undo') undoForge(state);
  else if (hit.kind === 'shuffle') shuffleRoad(state);
  else if (hit.kind === 'event') applyEventChoice(state, hit.index);
  else if (hit.kind === 'shop') buy(state, hit.id);
  else if (hit.kind === 'begin') beginNextNight(state);
  else if (hit.kind === 'playAgain') startRun();
  rememberBest();
});

window.addEventListener('keydown', (event) => {
  if (ui.screen === 'menu') {
    if (event.key === 'Enter') startRun();
    return;
  }
  if (!state) return;
  const key = event.key;
  if (state.phase === 'event') {
    if (key === '1') applyEventChoice(state, 0);
    else if (key === '2') applyEventChoice(state, 1);
    return;
  }
  if (state.phase === 'shop') {
    if (key === 'Enter') beginNextNight(state);
    else if (/^[1-5]$/.test(key)) {
      const items = ['gilded', 'slower', 'timber', 'wild2', 'inkwell'];
      buy(state, items[Number(key) - 1]);
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'Enter') startRun();
    return;
  }
  if (key === 'S' && !event.ctrlKey && !event.metaKey) shuffleRoad(state);
  else if (key === 'ArrowUp') { climbLadder(state); event.preventDefault(); }
  else if (/^[a-zA-Z]$/.test(key)) typeLetter(state, key);
  else if (key === 'Enter') volley(state);
  else if (key === 'Backspace') { undoForge(state); event.preventDefault(); }
  rememberBest();
});

// Staged frames for the dossier: ?shot=cover|menu|event|shop freezes a
// composed, honest state of the real game and signals readiness in the title.
if (params.has('shot')) {
  loadSprites().then(() => {
    stageShot(ctx, params.get('shot'), ui);
    document.title = 'shot-ready';
  });
} else {
  loadSprites();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(100, now - last);
    last = now;
    if (state && ui.screen === 'game') {
      tick(state, dt);
      if (state.phase === 'won' || state.phase === 'lost') rememberBest();
    }
    draw(ctx, state, ui);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
