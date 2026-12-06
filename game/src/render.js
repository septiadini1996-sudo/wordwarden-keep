// render.js — every screen of WORDWARDEN drawn on one 1280x800 canvas:
// the banner and its cause chains, the painted road with its horde, the
// roster, the forge with its living formula, the letter road, and the
// menu, event, market and end screens laid over the same world.
// The geometry lives here alone: regions() hands the shell the very
// rectangles this file paints, so a click always lands on its picture.

import { forgeWord, forgePower, letterValue, tileLifeMs, TRACK_FAR, NIGHTS, WAVES_PER_NIGHT, GATE_MAX, WARD_BONUS } from './logic.js';
import { isWord, WORD_COUNT } from './dictionary.js';
import { LADDER_TIERS, LADDER_CHAIN, ladderMult } from './ladder.js';
import { EVENTS } from './events.js';
import { WARDENS } from './wardens.js';
import { SHOP_ITEMS } from './shop.js';
import { sprite, spriteForFile } from './sprites.js';

export const VIEW = { W: 1280, H: 800 };

export const INK = {
  deep: '#07332F',
  pine: '#0B4A42',
  stone: '#275E57',
  ember: '#FF8A3C',
  gold: '#F2B33D',
  cream: '#F7E8C9',
  shadow: '#3A2A5A',
  teal: '#35C4A0',
  panel: '#0A3D36',
  panelEdge: '#C9962E',
  red: '#E4572E',
};

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

/** The shell's view state: which screen, which warden is being chosen,
 *  which tile the detail card describes, and the player's best run. */
export function createUi() {
  return {
    screen: 'menu', // menu | game
    wardenChoice: 'mira',
    detailTileId: null,
    showHowto: false,
    best: { night: 0, score: 0 },
  };
}

function rect(x, y, w, h) {
  return { x, y, w, h };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** The clickable rectangles of the current screen, by name. */
export function regions(state, ui) {
  const out = { tiles: [], wardenCards: [], eventChoices: [], shopCards: [] };
  if (ui.screen === 'menu') {
    out.play = rect(490, 220, 300, 54);
    out.howto = rect(490, 288, 300, 44);
    if (ui.showHowto) out.closeHowto = rect(540, 648, 200, 44);
    WARDENS.forEach((w, i) => out.wardenCards.push({ id: w.id, rect: rect(190 + i * 310, 448, 290, 150) }));
    return out;
  }
  if (!state) return out;
  if (state.phase === 'event') {
    out.eventChoices = [rect(370, 388, 540, 84), rect(370, 486, 540, 84)];
    return out;
  }
  if (state.phase === 'shop') {
    SHOP_ITEMS.forEach((item, i) => out.shopCards.push({ id: item.id, rect: rect(122 + i * 212, 262, 196, 238) }));
    out.begin = rect(490, 540, 300, 54);
    return out;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    out.playAgain = rect(490, 668, 300, 50);
    return out;
  }
  out.volley = rect(1012, 566, 148, 52);
  out.climb = rect(1172, 566, 84, 52);
  out.undo = rect(1172, 626, 84, 26);
  out.shuffle = rect(1012, 626, 148, 26);
  state.tiles.forEach((t, i) => out.tiles.push({ id: t.id, rect: rect(226 + i * 104, 656, 92, 96) }));
  return out;
}

export function hitTest(regs, x, y) {
  for (const key of ['play', 'howto', 'closeHowto', 'volley', 'climb', 'undo', 'shuffle', 'begin', 'playAgain']) {
    if (regs[key] && inside(regs[key], x, y)) return { kind: key };
  }
  for (const t of regs.tiles ?? []) if (inside(t.rect, x, y)) return { kind: 'tile', id: t.id };
  for (const c of regs.wardenCards ?? []) if (inside(c.rect, x, y)) return { kind: 'warden', id: c.id };
  for (const c of regs.shopCards ?? []) if (inside(c.rect, x, y)) return { kind: 'shop', id: c.id };
  for (let i = 0; i < (regs.eventChoices ?? []).length; i++) {
    if (inside(regs.eventChoices[i], x, y)) return { kind: 'event', index: i };
  }
  return null;
}

// ---------------------------------------------------------------- helpers

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------- painted material
// One light for the whole keep: torch-warm from the upper left, violet
// dusk settling toward the lower right — the light of the backdrop
// painting itself. Every panel, plaque and card is painted from that
// same stock: a lit gradient, a breath of grain, a bright rim where the
// light lands and a shade line where it leaves, so no flat shape ever
// sits pasted on the painted world.

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let grainPattern = null;

/** A fixed-seed speckle tile, baked once: the grain of the paint. */
function grain(ctx) {
  if (grainPattern) return grainPattern;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const rnd = mulberry(20261205);
  for (let i = 0; i < 1500; i++) {
    const v = rnd();
    g.fillStyle = v > 0.5 ? `rgba(255,246,220,${0.02 + rnd() * 0.07})` : `rgba(2,10,8,${0.02 + rnd() * 0.08})`;
    g.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), 1.4, 1.4);
  }
  grainPattern = ctx.createPattern(c, 'repeat');
  return grainPattern;
}

/** Seeded brushstrokes laid inside a rect, following the one light:
 *  long warm strokes where the torchlight lands (the upper left),
 *  shorter dusk strokes where it leaves (the lower right), all running
 *  down-right with the light's fall. The speckle grain is the canvas
 *  weave; these strokes are the painter's hand over it, so the stock
 *  reads as brushed paint, not spray. Seeded by the caller, so a given
 *  panel wears the same strokes on every frame. */
function brushStrokes(ctx, x, y, w, h, seed, count, alphaScale = 1) {
  const rnd = mulberry(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    const t = ((sx - x) / Math.max(1, w) + (sy - y) / Math.max(1, h)) / 2;
    const len = (30 - 19 * t) * (0.5 + rnd() * 0.85);
    const ang = 0.62 + (rnd() - 0.5) * 0.55;
    const warm = rnd() > t * 0.85;
    ctx.strokeStyle = warm
      ? `rgba(255,232,180,${(0.05 + rnd() * 0.085) * alphaScale})`
      : `rgba(18,11,3,${(0.05 + rnd() * 0.085) * alphaScale})`;
    ctx.lineWidth = 1.4 + rnd() * 1.9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function parseColor(css) {
  if (css.startsWith('#')) {
    return [parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16), 1];
  }
  const m = css.match(/[\d.]+/g).map(Number);
  return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
}

function tint([r, g, b, a], f) {
  return f >= 1
    ? `rgba(${Math.round(r + (255 - r) * (f - 1))},${Math.round(g + (255 - g) * (f - 1))},${Math.round(b + (255 - b) * (f - 1))},${a})`
    : `rgba(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)},${a})`;
}

/** Fill a rounded rect with the painted stock of one base colour: lit
 *  gradient from the upper left, warm torch breath, grain, and the
 *  shade settling at the foot. The caller strokes its own rim. */
function paintFill(ctx, x, y, w, h, r, base) {
  const [pr, pg, pb] = parseColor(base);
  const parch = (pr * 0.2126 + pg * 0.7152 + pb * 0.0722) > 140;
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  grad.addColorStop(0, tint(parseColor(base), 1.38));
  grad.addColorStop(0.45, base);
  grad.addColorStop(1, tint(parseColor(base), 0.68));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  const glow = ctx.createRadialGradient(x + w * 0.1, y - h * 0.1, 4, x + w * 0.1, y - h * 0.1, Math.max(w, h) * 0.95);
  glow.addColorStop(0, parch ? 'rgba(255,196,96,0.20)' : 'rgba(255,170,80,0.13)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grain(ctx);
  ctx.globalAlpha = parch ? 0.42 : 0.3;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  const area = w * h;
  if (area > 2600) {
    brushStrokes(ctx, x, y, w, h,
      Math.floor(x * 7919 + y * 104729 + w * 131 + h * 17),
      Math.min(96, Math.max(20, Math.round(area / 1050))), parch ? 0.55 : 1);
  }
  const foot = ctx.createLinearGradient(0, y + h * 0.55, 0, y + h);
  foot.addColorStop(0, 'rgba(3,10,16,0)');
  foot.addColorStop(1, parch ? 'rgba(90,50,10,0.16)' : 'rgba(3,10,16,0.22)');
  ctx.fillStyle = foot;
  ctx.fillRect(x, y, w, h);
  if (parch) {
    rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, r - 1));
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(122,74,18,0.10)';
    ctx.stroke();
  }
  ctx.restore();
}

/** A struck-metal button: the painted stock in gold or ember, a dark
 *  rim where the die cut it, a bright inner line where the light lands,
 *  and its own small shadow on the ground beneath. */
function metalButton(ctx, x, y, w, h, r, base, rim) {
  ctx.save();
  rr(ctx, x, y + 2, w, h, r);
  ctx.fillStyle = 'rgba(1,8,6,0.4)';
  ctx.fill();
  paintFill(ctx, x, y, w, h, r, base);
  rr(ctx, x, y, w, h, r);
  ctx.lineWidth = 2;
  ctx.strokeStyle = rim;
  ctx.stroke();
  rr(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,244,205,0.5)';
  ctx.stroke();
  ctx.restore();
}

function panel(ctx, x, y, w, h, fill = INK.panel) {
  ctx.save();
  paintFill(ctx, x, y, w, h, 12, fill);
  rr(ctx, x, y, w, h, 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK.panelEdge;
  ctx.stroke();
  if (w > 44 && h > 30) {
    rr(ctx, x + 4, y + 4, w - 8, h - 8, 9);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(201,150,46,0.35)';
    ctx.stroke();
    rr(ctx, x + 1, y + 1, w - 2, h - 2, 11);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,244,205,0.13)';
    ctx.stroke();
  }
  ctx.restore();
}

function text(ctx, str, x, y, { font = `16px ${SANS}`, color = INK.cream, align = 'left', weight = '' } = {}) {
  ctx.save();
  ctx.font = `${weight} ${font}`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// --------------------------------------------------------- display type
// The headings are struck, not printed — the same language the buttons
// speak: a dark die cut sunk beneath the letter, a face lit from the
// upper left (bright brow, deep foot), a dark rim where the die's edge
// fell, and a hairline of light along the tops of the letterforms.
// Palettes: gold on the keep's dark, bronze cut into parchment, ember
// for the fallen gate, pale gold for the ledger's tallies.

const DISPLAY_PALETTES = {
  gold: { stops: ['#FFF3C4', '#F6C453', '#F2B33D', '#B97A1E', '#7A4A12'], rim: 'rgba(46,24,4,0.85)', shadow: 'rgba(2,10,8,0.75)' },
  bronze: { stops: ['#D9A83F', '#B3801F', '#8A5A14', '#5F3A0C', '#38200A'], rim: 'rgba(30,16,2,0.9)', shadow: 'rgba(59,36,8,0.5)' },
  ember: { stops: ['#FFD9C4', '#FF9A5C', '#E4572E', '#A83208', '#5A1E08'], rim: 'rgba(40,8,2,0.85)', shadow: 'rgba(2,10,8,0.75)' },
  pale: { stops: ['#FFFBEF', '#FBEFD2', '#F7E8C9', '#D9BE8A', '#A8894F'], rim: 'rgba(30,22,8,0.8)', shadow: 'rgba(2,10,8,0.7)' },
};

function displayText(ctx, str, x, y, { font = `20px ${SERIF}`, align = 'left', palette = 'gold', weight = 'bold' } = {}) {
  const size = parseFloat((String(font).match(/([\d.]+)px/) ?? [0, 20])[1]);
  const pal = DISPLAY_PALETTES[palette] ?? DISPLAY_PALETTES.gold;
  ctx.save();
  ctx.font = `${weight} ${font}`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  // The die's cut: the letter sunk into its shadow below.
  ctx.fillStyle = pal.shadow;
  ctx.fillText(str, x, y + Math.max(1.5, size * 0.05));
  // The face, lit from above-left: bright brow to deep foot.
  const grad = ctx.createLinearGradient(0, y - size * 0.82, 0, y + size * 0.18);
  grad.addColorStop(0, pal.stops[0]);
  grad.addColorStop(0.32, pal.stops[1]);
  grad.addColorStop(0.58, pal.stops[2]);
  grad.addColorStop(0.84, pal.stops[3]);
  grad.addColorStop(1, pal.stops[4]);
  ctx.fillStyle = grad;
  ctx.fillText(str, x, y);
  // The rim the die cut around each letterform.
  ctx.lineWidth = Math.max(0.7, size * 0.026);
  ctx.strokeStyle = pal.rim;
  ctx.strokeText(str, x, y);
  // The bright inner line where the light lands on the brow.
  const glint = ctx.createLinearGradient(0, y - size * 0.82, 0, y - size * 0.28);
  glint.addColorStop(0, 'rgba(255,252,230,0.5)');
  glint.addColorStop(1, 'rgba(255,252,230,0)');
  ctx.fillStyle = glint;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** A label struck into a metal button: the die leaves a bright edge
 *  below the dark letter, so the word sits IN the metal. */
function struckLabel(ctx, str, x, y, { font = `16px ${SANS}`, color = '#2A1E12', align = 'center' } = {}) {
  text(ctx, str, x, y + 1.3, { font, color: 'rgba(255,246,214,0.5)', align });
  text(ctx, str, x, y, { font, color, align });
}

function wrap(ctx, str, x, y, maxWidth, lineHeight, opts) {
  const words = String(str).split(/\s+/);
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, yy, opts);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, opts);
  return yy;
}

function measure(ctx, str, font) {
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

/** The gold letter tile: the painted frame when it has arrived, a drawn
 *  one of the same cut when it has not. */
function drawTile(ctx, x, y, size, letter, { wild = false, dim = false } = {}) {
  const img = sprite('tile');
  ctx.save();
  if (dim) ctx.globalAlpha = 0.52;
  if (img) ctx.drawImage(img, x, y, size, size);
  else {
    rr(ctx, x, y, size, size, 8);
    ctx.fillStyle = '#E9D9AE';
    ctx.fill();
    ctx.lineWidth = Math.max(2, size / 18);
    ctx.strokeStyle = INK.gold;
    ctx.stroke();
  }
  ctx.fillStyle = '#2A1E12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (wild) {
    ctx.font = `${Math.round(size * 0.52)}px ${SERIF}`;
    ctx.fillText('★', x + size / 2, y + size * 0.44);
    ctx.font = `bold ${Math.round(size * 0.16)}px ${SANS}`;
    ctx.fillText('WILD', x + size / 2, y + size * 0.74);
  } else {
    ctx.font = `${Math.round(size * 0.58)}px ${SERIF}`;
    ctx.fillText(letter, x + size / 2, y + size * 0.54);
  }
  ctx.restore();
}

function drawHeart(ctx, cx, cy, s, filled) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.85);
  ctx.bezierCurveTo(cx - s * 1.3, cy + s * 0.1, cx - s * 0.75, cy - s * 0.95, cx, cy - s * 0.3);
  ctx.bezierCurveTo(cx + s * 0.75, cy - s * 0.95, cx + s * 1.3, cy + s * 0.1, cx, cy + s * 0.85);
  ctx.closePath();
  ctx.fillStyle = filled ? INK.teal : 'rgba(53,196,160,0.18)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK.teal;
  ctx.stroke();
  ctx.restore();
}

/** A creature of the horde: its painting, or a shadow with eyes. */
function drawEnemy(ctx, enemy, cx, groundY, size) {
  const img = sprite(spriteForFile(enemy.sprite));
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,24,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY, size * 0.36, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  if (img) {
    const w = Math.min(size * 1.7, size * (img.width / img.height));
    ctx.drawImage(img, cx - w / 2, groundY - size, w, size);
  } else {
    ctx.fillStyle = INK.shadow;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - size * 0.45, size * 0.34, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK.ember;
    ctx.beginPath();
    ctx.arc(cx - size * 0.12, groundY - size * 0.55, size * 0.045, 0, Math.PI * 2);
    ctx.arc(cx + size * 0.12, groundY - size * 0.55, size * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWardenFigure(ctx, warden, x, y, h) {
  const img = sprite(spriteForFile(warden.portrait));
  ctx.save();
  if (img) {
    const w = h * (img.width / img.height);
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = INK.stone;
    rr(ctx, x + h * 0.18, y + h * 0.22, h * 0.4, h * 0.78, 10);
    ctx.fill();
    ctx.fillStyle = INK.cream;
    ctx.beginPath();
    ctx.arc(x + h * 0.38, y + h * 0.14, h * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------- the scene

/** The road's winding line, gate at the left to the ridge at the right;
 *  an enemy's steps place it along the line, nearer and larger as it comes. */
const PATH = [
  [140, 486], [235, 470], [330, 486], [420, 452], [495, 478], [560, 438],
  [615, 462], [672, 412], [712, 366], [762, 388], [806, 338], [850, 306], [892, 262],
];

function pathPoint(steps) {
  const t = Math.min(1, Math.max(0, steps / TRACK_FAR));
  const seg = t * (PATH.length - 1);
  const i = Math.min(PATH.length - 2, Math.floor(seg));
  const f = seg - i;
  const [x1, y1] = PATH[i];
  const [x2, y2] = PATH[i + 1];
  return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
}

/** The keep's ground the game screens stand on: no flat void — a deep
 *  painted field lit by the gate's torches at the left and the violet
 *  dusk at the upper right, grained and vignetted like the backdrop. */
function drawField(ctx) {
  ctx.save();
  // The scene's own weather: deep night. The field the screens stand on
  // is darker and cooler than the menu's dusk — the gate's torches burn
  // the stronger for it at the left.
  const base = ctx.createLinearGradient(0, 0, 0, VIEW.H);
  base.addColorStop(0, '#082E2B');
  base.addColorStop(0.5, '#052720');
  base.addColorStop(1, '#021511');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const torch = ctx.createRadialGradient(90, 330, 30, 90, 330, 560);
  torch.addColorStop(0, 'rgba(255,150,60,0.17)');
  torch.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = torch;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const dusk = ctx.createRadialGradient(1120, 90, 30, 1120, 90, 680);
  dusk.addColorStop(0, 'rgba(96,74,170,0.16)');
  dusk.addColorStop(1, 'rgba(96,74,170,0)');
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.fillStyle = grain(ctx);
  ctx.globalAlpha = 0.26;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.globalAlpha = 1;
  brushStrokes(ctx, 0, 0, VIEW.W, VIEW.H, 90210, 260, 0.7);
  const vig = ctx.createRadialGradient(640, 400, 380, 640, 400, 900);
  vig.addColorStop(0, 'rgba(2,12,10,0)');
  vig.addColorStop(1, 'rgba(2,12,10,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  ctx.restore();
}

function drawBanner(ctx, state) {
  ctx.save();
  paintFill(ctx, 0, -14, VIEW.W, 106, 14, INK.deep);
  const banner = 'EVERY WORD IS A VOLLEY — LENGTH IS AMMUNITION';
  displayText(ctx, banner, VIEW.W / 2, 42, { font: `30px ${SERIF}`, align: 'center' });
  const c1 = 'letters fade → the horde steps closer';
  const c2 = 'the horde reaches the gate → the gate loses integrity';
  const chainFont = `italic 14px ${SERIF}`;
  const w1 = measure(ctx, c1, chainFont);
  const w2 = measure(ctx, c2, chainFont);
  const gap = 28;
  const startX = (VIEW.W - w1 - gap - w2) / 2;
  text(ctx, c1, startX, 72, { font: chainFont, color: INK.cream });
  text(ctx, c2, startX + w1 + gap, 72, { font: chainFont, color: INK.cream });
  ctx.fillStyle = INK.panelEdge;
  ctx.fillRect(0, 90, VIEW.W, 2);
  ctx.fillStyle = 'rgba(201,150,46,0.4)';
  ctx.fillRect(0, 94, VIEW.W, 1);
  ctx.restore();
  void state;
}

function drawScene(ctx, state, ui) {
  const SX = 8, SY = 100, SW = 900, SH = 456;
  // The painting hangs on the field in a frame: first its shadow.
  ctx.save();
  rr(ctx, SX - 2, SY + 4, SW + 4, SH + 6, 12);
  ctx.fillStyle = 'rgba(1,8,6,0.45)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, SX, SY, SW, SH, 10);
  ctx.clip();
  const bg = sprite('backdropScene') ?? sprite('backdrop');
  if (bg) {
    ctx.drawImage(bg, SX, SY, SW, SH);
  } else {
    const g = ctx.createLinearGradient(0, SY, 0, SY + SH);
    g.addColorStop(0, '#123B4A');
    g.addColorStop(0.55, INK.pine);
    g.addColorStop(1, '#051F1B');
    ctx.fillStyle = g;
    ctx.fillRect(SX, SY, SW, SH);
  }
  // A breath of dust along the winding line, so the horde's road reads
  // over the painting without covering it.
  ctx.strokeStyle = 'rgba(230,200,140,0.13)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.setLineDash([2, 16]);
  ctx.beginPath();
  PATH.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.setLineDash([]);
  // The horde, far ones first so the near ones stand over them. Each
  // marcher carries its distance as a numbered chip on the road, so the
  // track's arithmetic is printed on the world itself.
  const sorted = [...state.enemies].sort((a, b) => b.steps - a.steps);
  for (const enemy of sorted) {
    const [x, y] = pathPoint(enemy.steps);
    const near = 1 - enemy.steps / TRACK_FAR;
    const base = enemy.kind === 'brute' ? 140 : enemy.kind === 'wraith' ? 122 : 106;
    const size = base + near * 64;
    drawEnemy(ctx, enemy, x, y + 14, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 34, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7,40,36,0.88)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK.gold;
    ctx.stroke();
    text(ctx, String(enemy.steps), x, y + 39, { font: `bold 12px ${SANS}`, color: INK.cream, align: 'center' });
    ctx.restore();
  }
  // The warden on watch, standing at the gate.
  drawWardenFigure(ctx, state.warden, 34, 366, 168);
  text(ctx, state.warden.name, 96, 550, { font: `bold 13px ${SANS}`, color: INK.gold, align: 'center' });
  // The painting's own air: torch breath from the gate side and the
  // dusk deepening at its corners, so the scene sits in one light.
  const wash = ctx.createRadialGradient(SX + 60, SY + 200, 40, SX + 60, SY + 200, 620);
  wash.addColorStop(0, 'rgba(255,160,70,0.07)');
  wash.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(SX, SY, SW, SH);
  const vig = ctx.createRadialGradient(SX + SW / 2, SY + SH / 2, SH * 0.42, SX + SW / 2, SY + SH / 2, SW * 0.62);
  vig.addColorStop(0, 'rgba(6,8,26,0)');
  vig.addColorStop(1, 'rgba(6,8,26,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(SX, SY, SW, SH);
  ctx.restore();
  rr(ctx, SX, SY, SW, SH, 10);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1E1409';
  ctx.stroke();
  rr(ctx, SX + 2, SY + 2, SW - 4, SH - 4, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK.panelEdge;
  ctx.stroke();
  rr(ctx, SX + 5, SY + 5, SW - 10, SH - 10, 7);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,244,205,0.16)';
  ctx.stroke();
  drawHud(ctx, state);
  drawWardCard(ctx, state);
  drawCallout(ctx, state);
  void ui;
}

function drawHud(ctx, state) {
  // Hearts and gate integrity.
  panel(ctx, 20, 112, 208, 40, 'rgba(7,40,36,0.88)');
  for (let i = 0; i < 6; i++) drawHeart(ctx, 42 + i * 24, 132, 10, i < state.integrity);
  text(ctx, `GATE ${state.integrity}`, 178, 138, { font: `bold 14px ${SANS}`, color: INK.cream });
  // Ink.
  panel(ctx, 238, 112, 128, 40, 'rgba(7,40,36,0.88)');
  text(ctx, `◆ INK ${state.ink}`, 254, 138, { font: `bold 14px ${SANS}`, color: INK.teal });
  // Score.
  panel(ctx, 376, 112, 168, 40, 'rgba(7,40,36,0.88)');
  text(ctx, `SCORE ${state.score}`, 392, 138, { font: `bold 14px ${SANS}`, color: INK.gold });
}

function drawWardCard(ctx, state) {
  if (state.wardWord === null) {
    panel(ctx, 560, 116, 330, 58, 'rgba(58,42,90,0.9)');
    text(ctx, 'NO WARD WORD TONIGHT', 725, 140, { font: `bold 15px ${SERIF}`, color: INK.cream, align: 'center' });
    text(ctx, 'the library burns — the horde is unwarded', 725, 162, { font: `italic 13px ${SERIF}`, color: INK.cream, align: 'center' });
    return;
  }
  panel(ctx, 560, 116, 330, 66, 'rgba(58,42,90,0.92)');
  displayText(ctx, `WARD WORD: ${state.wardWord.toUpperCase()}`, 725, 144, { font: `19px ${SERIF}`, align: 'center' });
  text(
    ctx,
    state.wardDone ? 'SPELLED — the horde broke and fled' : 'spell it exactly for +120 & FULL PUSHBACK',
    725, 168, { font: `italic 13px ${SERIF}`, color: INK.cream, align: 'center' },
  );
}

function drawCallout(ctx, state) {
  const front = state.enemies.reduce((a, b) => (a === null || b.steps < a.steps ? b : a), null);
  if (!front) return;
  const { push } = forgePower(state);
  const [ex] = pathPoint(front.steps);
  const w = 330, h = 64;
  const x = Math.max(16, Math.min(900 - w - 8, ex - w / 2));
  const y = 196;
  panel(ctx, x, y, w, h, 'rgba(247,232,201,0.96)');
  text(ctx, `${front.name} — ${front.steps} steps from the gate`, x + 14, y + 24, { font: `bold 14px ${SANS}`, color: '#2A1E12' });
  text(
    ctx,
    push > 0
      ? `your forge pushes back ${push} · a hit costs ${front.damage} integrity`
      : `a word of 3+ letters pushes it back · a hit costs ${front.damage}`,
    x + 14, y + 48, { font: `12px ${SANS}`, color: '#4A3418' },
  );
}

// ------------------------------------------------------------ side panels

function drawRoster(ctx, state) {
  panel(ctx, 920, 100, 352, 226);
  displayText(ctx, 'THE WARDENS — ONE ON WATCH', 940, 128, { font: `15px ${SERIF}` });
  WARDENS.forEach((w, i) => {
    const y = 142 + i * 60;
    const active = w.id === state.warden.id;
    if (active) {
      rr(ctx, 932, y, 328, 54, 8);
      ctx.fillStyle = 'rgba(53,196,160,0.12)';
      ctx.fill();
    }
    const img = sprite(spriteForFile(w.portrait));
    if (img) ctx.drawImage(img, 940, y + 3, 48, 48);
    else { rr(ctx, 940, y + 3, 48, 48, 6); ctx.fillStyle = INK.stone; ctx.fill(); }
    text(ctx, `${w.name} · ${w.title}`, 998, y + 20, { font: `bold 13px ${SANS}`, color: INK.cream });
    text(ctx, w.trait, 998, y + 40, { font: `11px ${SANS}`, color: '#CBB98F' });
    if (active) text(ctx, 'ON WATCH', 1252, y + 32, { font: `bold 11px ${SANS}`, color: INK.teal, align: 'right' });
  });
}

function detailTile(state, ui) {
  const chosen = state.tiles.find((t) => t.id === ui.detailTileId);
  if (chosen) return chosen;
  const forged = state.forge[state.forge.length - 1];
  if (forged) return state.tiles.find((t) => t.id === forged.tileId) ?? state.tiles[0];
  return state.tiles[0];
}

function drawLetterCard(ctx, state, ui) {
  panel(ctx, 920, 334, 352, 138);
  displayText(ctx, 'LETTER ON THE FORGE', 940, 360, { font: `15px ${SERIF}` });
  const tile = detailTile(state, ui);
  if (!tile) return;
  drawTile(ctx, 940, 372, 84, tile.letter, { wild: tile.wild });
  const value = tile.wild ? 0 : letterValue(state, tile.letter);
  text(ctx, tile.wild ? 'WILD TILE' : `LETTER ${tile.letter} — rarity ${value}`, 1040, 396, { font: `bold 15px ${SANS}`, color: INK.cream });
  const forged = state.forge.some((f) => f.tileId === tile.id);
  const leftSec = Math.max(0, Math.ceil((tile.life - (state.now - tile.bornAt)) / 1000));
  text(ctx, forged ? 'held safe in the forge' : tile.ladder ? 'the ladder letter — it never fades' : `road age: ${leftSec}s of ${Math.round(tile.life / 1000)}s left`, 1040, 420, { font: `12px ${SANS}`, color: '#CBB98F' });
  text(ctx, 'TAP in order — ENTER fires it', 1040, 444, { font: `italic 12px ${SERIF}`, color: INK.teal });
}

function drawLedger(ctx, state) {
  panel(ctx, 920, 480, 352, 76);
  displayText(ctx, 'GATE LEDGER', 940, 506, { font: `15px ${SERIF}` });
  const s = state.stats;
  text(ctx, `volleys ${s.volleys} · words ${s.words} · longest ${s.longest || '—'}`, 940, 530, { font: `12px ${SANS}`, color: INK.cream });
  text(ctx, `ward words ${s.wardWords} · banished ${s.banished} · letters faded ${s.expired}`, 940, 548, { font: `12px ${SANS}`, color: '#CBB98F' });
}

// --------------------------------------------------------- forge and road

function drawForge(ctx, state) {
  displayText(ctx, 'THE FORGE', 20, 592, { font: `16px ${SERIF}` });
  state.forge.forEach((f, i) => drawTile(ctx, 20 + i * 62, 600, 54, f.letter, {}));
  if (state.forge.length === 0) {
    text(ctx, '— pick letters from the road below —', 20, 632, { font: `italic 14px ${SERIF}`, color: '#8FAE9F' });
  }
  const word = forgeWord(state);
  const { rarity, value, push } = forgePower(state);
  if (word.length > 0) {
    const isWard = state.wardWord && word.toLowerCase() === state.wardWord && !state.wardDone;
    const lad = state.ladder;
    const onLadder = lad && word === lad.word;
    const formula = onLadder
      ? `${word} = ${word.length} letters × rarity ${rarity} = ${value} · LADDER TIER ${lad.tier} ×${ladderMult(lad.tier)} = ${value * ladderMult(lad.tier)} VOLLEY · PUSH ${push}`
      : `${word} = ${word.length} letters × rarity ${rarity} = ${value} VOLLEY · PUSH ${push}`;
    displayText(ctx, formula, 600, 596, { font: `${onLadder ? 15 : 17}px ${SERIF}`, align: 'center' });
    let verdict;
    let color = INK.teal;
    if (isWard) { verdict = 'THE WARD WORD — fire for +120 and a full pushback!'; color = INK.ember; }
    else if (onLadder) { verdict = `the ladder: ${lad.chain.join(' → ')} — add ONE letter and climb (CLIMB ↑), or fire at ×${ladderMult(lad.tier)}`; color = INK.ember; }
    else if (lad) { verdict = `the ladder stands on ${lad.word} at tier ${lad.tier} (×${ladderMult(lad.tier)}) — restore its letters exactly`; color = INK.gold; }
    else if (word.length < 3) verdict = 'a volley needs 3 or more letters';
    else if (isWord(word)) verdict = `${word} is in the Ward Book — fire, or lock it on the Word Ladder (CLIMB ↑)`;
    else { verdict = `${word} is NOT IN THE WARD BOOK`; color = INK.red; }
    text(ctx, verdict, 600, 622, { font: `italic 13px ${SERIF}`, color, align: 'center' });
  } else {
    text(ctx, state.feedback.text, 600, 608, { font: `italic 14px ${SERIF}`, color: state.feedback.kind === 'bad' ? INK.red : '#CBB98F', align: 'center' });
  }
  // Buttons (the forge is only live in the forge phase; the intermission
  // screens draw over this row and bring their own controls).
  const regs = regions(state, { screen: 'game' });
  if (!regs.volley) return;
  ctx.save();
  metalButton(ctx, regs.volley.x, regs.volley.y, regs.volley.w, regs.volley.h, 10, INK.gold, '#7A4A12');
  struckLabel(ctx, 'VOLLEY ⏎', regs.volley.x + regs.volley.w / 2, regs.volley.y + 34, { font: `bold 17px ${SANS}` });
  const climbReady = state.ladder !== null || state.forge.length >= 3;
  rr(ctx, regs.climb.x, regs.climb.y, regs.climb.w, regs.climb.h, 10);
  if (climbReady) metalButton(ctx, regs.climb.x, regs.climb.y, regs.climb.w, regs.climb.h, 10, INK.ember, '#5A1E08');
  else { ctx.strokeStyle = INK.teal; ctx.lineWidth = 2; ctx.stroke(); }
  if (climbReady) struckLabel(ctx, 'CLIMB ↑', regs.climb.x + regs.climb.w / 2, regs.climb.y + 32, { font: `bold 14px ${SANS}` });
  else text(ctx, 'CLIMB ↑', regs.climb.x + regs.climb.w / 2, regs.climb.y + 32, { font: `bold 14px ${SANS}`, color: INK.teal, align: 'center' });
  rr(ctx, regs.undo.x, regs.undo.y, regs.undo.w, regs.undo.h, 8);
  ctx.strokeStyle = INK.teal;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'UNDO', regs.undo.x + regs.undo.w / 2, regs.undo.y + 17, { font: `bold 11px ${SANS}`, color: INK.teal, align: 'center' });
  text(ctx, 'SHUFFLE — 5 ink (S)', regs.shuffle.x + regs.shuffle.w / 2, regs.shuffle.y + 17, { font: `11px ${SANS}`, color: '#8FAE9F', align: 'center' });
  ctx.restore();
}

function drawRoad(ctx, state) {
  displayText(ctx, 'THE LETTER ROAD', 20, 700, { font: `16px ${SERIF}` });
  text(ctx, 'tiles fade with age —', 20, 722, { font: `italic 12px ${SERIF}`, color: '#8FAE9F' });
  text(ctx, 'a faded tile lets', 20, 740, { font: `italic 12px ${SERIF}`, color: '#8FAE9F' });
  text(ctx, 'the horde advance', 20, 758, { font: `italic 12px ${SERIF}`, color: '#8FAE9F' });
  const used = new Set(state.forge.map((f) => f.tileId));
  state.tiles.forEach((tile, i) => {
    const x = 226 + i * 104;
    const y = 656;
    drawTile(ctx, x, y, 92, tile.letter, { wild: tile.wild, dim: used.has(tile.id) });
    // A tile already on the forge rests in the keep's shade, not in a
    // grey wash: a breath of deep pine over the parchment.
    if (used.has(tile.id)) {
      rr(ctx, x, y, 92, 92, 8);
      ctx.fillStyle = 'rgba(9,52,45,0.34)';
      ctx.fill();
    }
    // Order badge.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 14, y + 12, 11, 0, Math.PI * 2);
    ctx.fillStyle = INK.ember;
    ctx.fill();
    text(ctx, String(i + 1), x + 14, y + 17, { font: `bold 12px ${SANS}`, color: '#2A1E12', align: 'center' });
    // Rarity badge.
    ctx.beginPath();
    ctx.arc(x + 78, y + 12, 11, 0, Math.PI * 2);
    ctx.fillStyle = INK.teal;
    ctx.fill();
    text(ctx, tile.wild ? '★' : String(letterValue(state, tile.letter)), x + 78, y + 17, { font: `bold 12px ${SANS}`, color: '#07332F', align: 'center' });
    // The ladder's bonus letter wears a gold +1 at the tile's brow.
    if (tile.ladder) {
      ctx.beginPath();
      ctx.arc(x + 46, y + 12, 10, 0, Math.PI * 2);
      ctx.fillStyle = INK.gold;
      ctx.fill();
      text(ctx, '+1', x + 46, y + 16, { font: `bold 9px ${SANS}`, color: '#2A1E12', align: 'center' });
    }
    // Age bar — the ladder letter never fades, so its bar stays full gold.
    const frac = tile.ladder ? 1 : Math.max(0, 1 - (state.now - tile.bornAt) / tile.life);
    rr(ctx, x + 6, y + 82, 80, 7, 3);
    ctx.fillStyle = 'rgba(247,232,201,0.25)';
    ctx.fill();
    rr(ctx, x + 6, y + 82, Math.max(4, 80 * frac), 7, 3);
    ctx.fillStyle = tile.ladder ? INK.gold : frac < 0.25 ? INK.red : INK.teal;
    ctx.fill();
    ctx.restore();
  });
}

function drawFooter(ctx, state, ui) {
  ctx.save();
  paintFill(ctx, -6, 764, VIEW.W + 12, 42, 6, INK.deep);
  ctx.fillStyle = 'rgba(201,150,46,0.4)';
  ctx.fillRect(0, 764, VIEW.W, 1);
  text(ctx, `NIGHT ${state.night} OF ${NIGHTS} · WAVE ${state.wave} OF ${WAVES_PER_NIGHT} · BEST NIGHT ${Math.max(ui.best.night, state.bestNight)}`, 16, 788, { font: `bold 13px ${SANS}`, color: INK.cream });
  // The night's six waves as pips: spent waves burn ember, the rest wait.
  text(ctx, 'WAVES', 468, 788, { font: `bold 10px ${SANS}`, color: '#8FAE9F' });
  for (let i = 0; i < WAVES_PER_NIGHT; i++) {
    const cx = 528 + i * 20;
    ctx.beginPath();
    ctx.arc(cx, 783, 6, 0, Math.PI * 2);
    if (i < state.wave) { ctx.fillStyle = INK.ember; ctx.fill(); }
    else { ctx.strokeStyle = '#8FAE9F'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  text(ctx, 'CLICK or TYPE letters · ENTER volley · ↑ climb the ladder · ⌫ undo · S shuffle', VIEW.W - 16, 788, { font: `12px ${SANS}`, color: '#8FAE9F', align: 'right' });
  ctx.restore();
}

// ------------------------------------------------------------ full screens

/** The full-screen painting, weathered per screen: the menu stands
 *  before its own painted gate at torch-lit dusk, the end screen keeps
 *  the first gate painting under an ember dawn — each screen its own
 *  ground and its own hour, the code's weather laid over the paint so
 *  the light stays one light. */
function drawBackdropFull(ctx, mood = 'dusk') {
  const bg = (mood === 'dawn' ? sprite('backdrop') : sprite('backdropMenu')) ?? sprite('backdrop');
  if (bg) ctx.drawImage(bg, 0, 0, VIEW.W, VIEW.H);
  else {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.H);
    g.addColorStop(0, '#123B4A');
    g.addColorStop(0.6, INK.pine);
    g.addColorStop(1, '#051F1B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  }
  ctx.save();
  if (mood === 'dawn') {
    // Ember dawn breaking behind the gate: warmth rising off the
    // horizon, a low sun kindling at the left, the night thinning.
    const rise = ctx.createLinearGradient(0, VIEW.H, 0, VIEW.H * 0.28);
    rise.addColorStop(0, 'rgba(255,122,40,0.30)');
    rise.addColorStop(0.55, 'rgba(255,150,60,0.11)');
    rise.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = rise;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    const sun = ctx.createRadialGradient(290, 770, 20, 290, 770, 660);
    sun.addColorStop(0, 'rgba(255,180,90,0.32)');
    sun.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    const shade = ctx.createLinearGradient(0, 0, 0, VIEW.H);
    shade.addColorStop(0, 'rgba(26,10,22,0.44)');
    shade.addColorStop(0.5, 'rgba(26,10,22,0.15)');
    shade.addColorStop(1, 'rgba(34,13,4,0.5)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    brushStrokes(ctx, 0, 0, VIEW.W, VIEW.H, 4242, 220, 0.55);
  } else {
    // Torch-lit dusk: the gate's fire warm at the left, violet settling.
    const torch = ctx.createRadialGradient(150, 440, 30, 150, 440, 640);
    torch.addColorStop(0, 'rgba(255,160,70,0.17)');
    torch.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = torch;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    const shade = ctx.createLinearGradient(0, 0, 0, VIEW.H);
    shade.addColorStop(0, 'rgba(4,24,21,0.42)');
    shade.addColorStop(0.5, 'rgba(4,24,21,0.16)');
    shade.addColorStop(1, 'rgba(4,24,21,0.60)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
    brushStrokes(ctx, 0, 0, VIEW.W, VIEW.H, 1717, 220, 0.55);
  }
  ctx.restore();
}

/** The ladder's table on the menu: every rung from three letters to
 *  nine, its multiplier, and how many words of the book stand on it —
 *  with one true chain climbed across the top. */
function drawMenuLadder(ctx) {
  panel(ctx, 190, 344, 900, 62, 'rgba(10,61,54,0.92)');
  displayText(ctx, 'THE WORD LADDER — KEEP EVERY LETTER, ADD ONE MORE', 214, 366, { font: `13px ${SERIF}` });
  text(ctx, LADDER_CHAIN.map((w) => w.toUpperCase()).join(' → '), 1066, 366, { font: `italic 11px ${SERIF}`, color: INK.cream, align: 'right' });
  ctx.save();
  // The stair is struck in deepening gold: the higher the rung, the
  // richer the metal — the climb's pay reads before a word is read.
  LADDER_TIERS.forEach(({ tier, words }, i) => {
    const x = 214 + i * 124;
    const t = i / (LADDER_TIERS.length - 1);
    const top = tier >= 9;
    const grad = ctx.createLinearGradient(x, 376, x + 30, 400);
    if (top) {
      grad.addColorStop(0, '#FFD98A');
      grad.addColorStop(0.5, INK.gold);
      grad.addColorStop(1, '#C9962E');
    } else {
      grad.addColorStop(0, `rgba(242,179,61,${0.10 + t * 0.30})`);
      grad.addColorStop(1, `rgba(10,46,40,${0.92 - t * 0.25})`);
    }
    rr(ctx, x, 376, 116, 24, 6);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.fillStyle = grain(ctx);
    ctx.globalAlpha = 0.3;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = top ? 2 : 1.5;
    ctx.strokeStyle = top ? '#FFE9A8' : INK.panelEdge;
    ctx.stroke();
    text(ctx, `${tier} · ×${ladderMult(tier)} · ${words.toLocaleString('en-US')}`, x + 58, 392, { font: `bold 10px ${SANS}`, color: top ? '#2A1E12' : INK.cream, align: 'center' });
  });
  ctx.restore();
}

function drawMenu(ctx, ui) {
  drawBackdropFull(ctx);
  // The title is a painting now, not a font: struck-gold lettering
  // wrought for the gate and keyed off its stage, hung where the struck
  // display line stood. Until the painting arrives, the line is struck
  // in code as before.
  const titleImg = sprite('title');
  if (titleImg) {
    const tw = 740;
    const th = (tw * (titleImg.naturalHeight || titleImg.height)) / (titleImg.naturalWidth || titleImg.width);
    ctx.drawImage(titleImg, VIEW.W / 2 - tw / 2, 88 - th / 2, tw, th);
  } else {
    displayText(ctx, 'WORDWARDEN', VIEW.W / 2, 112, { font: `92px ${SERIF}`, align: 'center' });
  }
  text(ctx, 'S P E L L   T O   H O L D   T H E   G A T E', VIEW.W / 2, 150, { font: `bold 19px ${SANS}`, color: INK.cream, align: 'center' });
  text(ctx, 'EVERY WORD IS A VOLLEY — LENGTH IS AMMUNITION', VIEW.W / 2, 184, { font: `italic 16px ${SERIF}`, color: INK.teal, align: 'center' });
  text(ctx, `THE WARD BOOK HOLDS ${WORD_COUNT} WORDS · THE LADDER CLIMBS 3→9 FOR ×1–×21 · ${NIGHTS} NIGHTS · ${NIGHTS * WAVES_PER_NIGHT} WAVES · ${EVENTS.length} FATES · 5 MARKET WARES · 4 HORDE KINDS`, VIEW.W / 2, 208, { font: `bold 13px ${SANS}`, color: INK.cream, align: 'center' });
  const regs = regions(null, ui);
  ctx.save();
  metalButton(ctx, regs.play.x, regs.play.y, regs.play.w, regs.play.h, 10, INK.gold, '#7A4A12');
  struckLabel(ctx, '▶ PLAY — NIGHT 1', VIEW.W / 2, regs.play.y + 36, { font: `bold 19px ${SANS}` });
  rr(ctx, regs.howto.x, regs.howto.y, regs.howto.w, regs.howto.h, 10);
  ctx.strokeStyle = INK.teal;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', VIEW.W / 2, regs.howto.y + 29, { font: `bold 15px ${SANS}`, color: INK.teal, align: 'center' });
  ctx.restore();
  drawMenuLadder(ctx);
  displayText(ctx, 'CHOOSE YOUR WARDEN', VIEW.W / 2, 430, { font: `16px ${SERIF}`, align: 'center' });
  WARDENS.forEach((w, i) => {
    const x = 190 + i * 310;
    const y = 448;
    panel(ctx, x, y, 290, 150, 'rgba(10,61,54,0.92)');
    if (ui.wardenChoice === w.id) {
      rr(ctx, x - 4, y - 4, 298, 158, 14);
      ctx.strokeStyle = INK.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // The warden stands on the card's ground, in its light: a warm
    // medallion of torch-glow behind the figure and its shadow below.
    ctx.save();
    const glow = ctx.createRadialGradient(x + 145, y + 50, 6, x + 145, y + 50, 74);
    glow.addColorStop(0, 'rgba(255,180,90,0.28)');
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + 60, y - 6, 170, 118);
    ctx.fillStyle = 'rgba(3,14,10,0.4)';
    ctx.beginPath();
    ctx.ellipse(x + 145, y + 102, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const img = sprite(spriteForFile(w.portrait));
    if (img) ctx.drawImage(img, x + 80, y + 5, 130, 98);
    text(ctx, `${w.name} · ${w.title}`, x + 145, y + 118, { font: `bold 14px ${SANS}`, color: INK.cream, align: 'center' });
    text(ctx, w.trait, x + 145, y + 138, { font: `11px ${SANS}`, color: '#CBB98F', align: 'center' });
  });
  panel(ctx, 190, 622, 900, 108, 'rgba(10,61,54,0.92)');
  displayText(ctx, 'HOW IT WORKS', 214, 652, { font: `14px ${SERIF}` });
  ctx.save();
  ctx.font = `13px ${SANS}`;
  wrap(ctx, 'Forge words from the letter road and fire them: a word pushes the whole horde back by its length and rarity. Letters fade as they age — every faded tile and every few breaths, the horde steps closer. Spell the Ward Word exactly for +120 and a full pushback. Survive 7 nights of 6 waves; if the gate\'s integrity reaches zero, the night road takes the valley.', 214, 676, 852, 19, { font: `13px ${SANS}`, color: INK.cream });
  ctx.restore();
  text(ctx, 'CLICK or TYPE letters · ENTER fires the volley · ↑ climbs the Word Ladder · ⌫ undo · S shuffles the road for 5 ink', VIEW.W / 2, 748, { font: `12px ${SANS}`, color: '#CBB98F', align: 'center' });
  text(ctx, `BEST NIGHT ${ui.best.night} · BEST SCORE ${ui.best.score}`, VIEW.W / 2, 772, { font: `bold 13px ${SANS}`, color: INK.cream, align: 'center' });
  if (ui.showHowto) drawHowto(ctx, ui);
}

function drawHowto(ctx, ui) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,16,14,0.72)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  panel(ctx, 240, 90, 800, 620, '#F7E8C9');
  const dark = '#2A1E12';
  displayText(ctx, 'HOW TO PLAY', 640, 140, { font: `30px ${SERIF}`, align: 'center', palette: 'bronze' });
  const lines = [
    ['THE ROAD', 'Eight letter tiles wait on the road. Each shows its order, its rarity and its age bar. When a tile fades away, the horde steps closer — use letters or lose ground.'],
    ['THE FORGE', 'Click tiles (or type letters) to lay a word on the forge. A volley scores letters × rarity and pushes every enemy back 1 + rarity ÷ 8 steps. Words must live in the Ward Book; anything else is turned away.'],
    ['THE WORD LADDER', 'Lock a forged word on the ladder and the forge deals one extra letter. Keep every letter, add that one, and climb rung by rung to nine letters — the rung you fire from multiplies the volley: ×1 at three letters, ×2, ×3, ×5, ×8, ×13, up to ×21 at nine.'],
    ['THE WARD WORD', 'Each night one word is warded. Its letters drip onto the road all night. Spell it exactly: +120 score and every enemy is driven back to the ridge.'],
    ['THE HORDE', 'Imps, hounds and pale wraiths cost the gate 1 integrity, brutes 2. Enemies pushed past the ridge are banished for +25. The horde also creeps one step every few seconds.'],
    ['THE NIGHTS', 'Seven nights, six waves each. Between nights: a choice card with two fates, then the Dawn Market — ink buys golden letters, slower fades, gate timber and more.'],
    ['CONTROLS', 'Click or type letters · ENTER fires the volley · ↑ or CLIMB climbs the Word Ladder · Backspace undoes · S shuffles the road for 5 ink.'],
  ];
  let y = 178;
  ctx.save();
  for (const [head, body] of lines) {
    displayText(ctx, head, 280, y, { font: `14px ${SERIF}`, palette: 'bronze' });
    ctx.font = `13px ${SANS}`;
    y = wrap(ctx, body, 280, y + 20, 720, 18, { font: `13px ${SANS}`, color: dark }) + 30;
  }
  ctx.restore();
  const regs = regions(null, ui);
  paintFill(ctx, regs.closeHowto.x, regs.closeHowto.y, regs.closeHowto.w, regs.closeHowto.h, 10, INK.pine);
  rr(ctx, regs.closeHowto.x, regs.closeHowto.y, regs.closeHowto.w, regs.closeHowto.h, 10);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK.panelEdge;
  ctx.stroke();
  text(ctx, 'CLOSE', 640, regs.closeHowto.y + 29, { font: `bold 15px ${SANS}`, color: INK.cream, align: 'center' });
  ctx.restore();
}

/** What a fate does to the run's own numbers, projected from the state
 *  on the table: the choice's price and prize in the ledger's figures. */
function fateLine(state, fx) {
  const parts = [];
  if (fx.ink) parts.push(`ink ◆${state.ink} → ◆${Math.max(0, state.ink + fx.ink)}`);
  if (fx.integrity) parts.push(`gate ${state.integrity} → ${Math.min(GATE_MAX, state.integrity + fx.integrity)} of ${GATE_MAX}`);
  if (fx.score) parts.push(`score ${state.score} → ${state.score + fx.score}`);
  if (fx.wardBonus) parts.push(`the Ward Word pays ${WARD_BONUS} → ${WARD_BONUS + fx.wardBonus}`);
  if (fx.noWard) parts.push('tonight has no Ward Word to hunt');
  if (fx.hordeCloser) parts.push(`the horde starts ${fx.hordeCloser} step closer tonight`);
  if (fx.nightLifeMult) {
    parts.push(fx.nightLifeMult > 1
      ? `tiles live ${Math.round(fx.nightLifeMult * 100)}% as long tonight`
      : `tiles fade ${Math.round((1 - fx.nightLifeMult) * 100)}% faster tonight`);
  }
  return parts.join(' · ');
}

function drawEvent(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,16,14,0.6)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  // Night settling deeper over the scene while the choice is weighed.
  const hush = ctx.createRadialGradient(640, 120, 40, 640, 120, 760);
  hush.addColorStop(0, 'rgba(74,60,170,0.10)');
  hush.addColorStop(1, 'rgba(74,60,170,0)');
  ctx.fillStyle = hush;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  panel(ctx, 290, 160, 700, 480, '#F7E8C9');
  const ev = state.event;
  const dark = '#2A1E12';
  text(ctx, `NIGHT ${state.night} FALLS QUIET — A CHOICE`, 640, 208, { font: `bold 14px ${SANS}`, color: '#7A4A12', align: 'center' });
  displayText(ctx, ev.title, 640, 256, { font: `30px ${SERIF}`, align: 'center', palette: 'bronze' });
  ctx.save();
  ctx.font = `15px ${SERIF}`;
  wrap(ctx, ev.intro, 640, 292, 560, 22, { font: `italic 15px ${SERIF}`, color: dark, align: 'center' });
  ctx.restore();
  ev.choices.forEach((choice, i) => {
    const y = 388 + i * 98;
    paintFill(ctx, 370, y, 540, 84, 10, i === 0 ? '#0B4A42' : '#3A2A5A');
    rr(ctx, 370, y, 540, 84, 10);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = i === 0 ? 'rgba(53,196,160,0.55)' : 'rgba(201,150,46,0.55)';
    ctx.stroke();
    text(ctx, `${i + 1}. ${choice.label}`, 392, y + 32, { font: `bold 16px ${SANS}`, color: INK.gold });
    text(ctx, choice.detail, 392, y + 56, { font: `13px ${SANS}`, color: INK.cream });
    text(ctx, fateLine(state, choice.fx), 392, y + 75, { font: `11px ${SANS}`, color: '#FFE9A8' });
  });
  text(ctx, `THE GATE LEDGER — ◆ ${state.ink} ink · gate ${state.integrity} of ${GATE_MAX} · score ${state.score} · one of ${EVENTS.length} fates between nights`, 640, 594, { font: `bold 12px ${SANS}`, color: '#7A4A12', align: 'center' });
  text(ctx, 'click a fate, or press 1 / 2', 640, 618, { font: `italic 12px ${SERIF}`, color: '#7A4A12', align: 'center' });
  ctx.restore();
}

function drawShop(ctx, state) {
  ctx.save();
  // The market has its own ground now: a painted dawn courtyard —
  // stalls at the edges, the gate behind, first light at the left.
  // The panel stands in the courtyard; only a breath of shade is laid
  // over the paint to seat it. Without the painting, the old dark veil
  // over the night scene serves.
  const shopBg = sprite('backdropShop');
  if (shopBg) ctx.drawImage(shopBg, 0, 0, VIEW.W, VIEW.H);
  ctx.fillStyle = shopBg ? 'rgba(3,16,14,0.22)' : 'rgba(3,16,14,0.62)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  // The market opens at dawn: the first warmth of the day behind it.
  const dawn = ctx.createRadialGradient(640, 700, 30, 640, 700, 720);
  dawn.addColorStop(0, 'rgba(255,150,60,0.13)');
  dawn.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  panel(ctx, 90, 130, 1100, 540, 'rgba(10,61,54,0.97)');
  displayText(ctx, 'THE DAWN MARKET', 640, 178, { font: `30px ${SERIF}`, align: 'center' });
  text(ctx, `Night ${state.night} held. Spend the ink before night ${state.night + 1} — ◆ ${state.ink} ink in hand · gate integrity ${state.integrity}`, 640, 208, { font: `14px ${SANS}`, color: INK.cream, align: 'center' });
  const ownedNames = SHOP_ITEMS.filter((it) => it.once && state.upgrades[it.id]).map((it) => it.name);
  text(ctx, ownedNames.length ? `OWNED TONIGHT: ${ownedNames.join(' · ')}` : 'NOTHING OWNED YET — THE MARKET WAITS', 640, 232, { font: `bold 12px ${SANS}`, color: INK.teal, align: 'center' });
  SHOP_ITEMS.forEach((item, i) => {
    const x = 122 + i * 212;
    const y = 262;
    const owned = item.once && state.upgrades[item.id];
    const timberFull = item.id === 'timber' && state.integrity >= 6;
    paintFill(ctx, x, y, 196, 238, 10, owned ? 'rgba(15,80,68,0.97)' : 'rgba(9,52,45,0.97)');
    rr(ctx, x, y, 196, 238, 10);
    ctx.strokeStyle = INK.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rr(ctx, x + 4, y + 4, 188, 230, 8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(201,150,46,0.3)';
    ctx.stroke();
    text(ctx, String(i + 1), x + 98, y + 44, { font: `bold 26px ${SERIF}`, color: INK.ember, align: 'center' });
    ctx.save();
    ctx.font = `bold 15px ${SANS}`;
    wrap(ctx, item.name, x + 98, y + 78, 168, 19, { font: `bold 15px ${SANS}`, color: INK.cream, align: 'center' });
    ctx.font = `12px ${SANS}`;
    wrap(ctx, item.detail, x + 98, y + 128, 168, 17, { font: `12px ${SANS}`, color: '#CBB98F', align: 'center' });
    ctx.restore();
    // The ware's emblem and its arithmetic, in the card's open middle —
    // each emblem sits on a struck medallion of torch-lit metal.
    ctx.save();
    const medal = ctx.createRadialGradient(x + 98, y + 163, 3, x + 98, y + 163, 36);
    medal.addColorStop(0, 'rgba(255,205,110,0.32)');
    medal.addColorStop(0.75, 'rgba(201,150,46,0.14)');
    medal.addColorStop(1, 'rgba(201,150,46,0)');
    ctx.fillStyle = medal;
    ctx.beginPath();
    ctx.arc(x + 98, y + 163, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(201,150,46,0.45)';
    ctx.beginPath();
    ctx.arc(x + 98, y + 163, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (item.id === 'gilded') drawTile(ctx, x + 81, y + 148, 34, 'Q', {});
    else if (item.id === 'slower') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 85, y + 150); ctx.lineTo(x + 111, y + 150); ctx.lineTo(x + 98, y + 166);
      ctx.lineTo(x + 111, y + 182); ctx.lineTo(x + 85, y + 182); ctx.lineTo(x + 98, y + 166);
      ctx.closePath();
      ctx.strokeStyle = INK.gold; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = INK.ember;
      ctx.beginPath(); ctx.arc(x + 98, y + 160, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (item.id === 'timber') drawHeart(ctx, x + 98, y + 158, 13, true);
    else if (item.id === 'wild2') text(ctx, '★', x + 98, y + 176, { font: `32px ${SERIF}`, color: INK.gold, align: 'center' });
    else if (item.id === 'inkwell') {
      ctx.save();
      ctx.fillStyle = INK.teal;
      ctx.beginPath();
      ctx.moveTo(x + 98, y + 148); ctx.lineTo(x + 90, y + 165); ctx.lineTo(x + 106, y + 165);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 98, y + 168, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const rawLife = Math.round(tileLifeMs(state) / (state.upgrades.slower ? 1.25 : 1) / 100) / 10;
    const wildNow = state.warden.wildPerWave + (state.upgrades.wild2 ? 1 : 0);
    const effect = {
      gilded: 'every rarity ×2 — the Q pays 9 → 18',
      slower: `a tile lives ${rawLife}s → ${Math.round(rawLife * 12.5) / 10}s on the road`,
      timber: `gate integrity ${state.integrity} → ${Math.min(GATE_MAX, state.integrity + 1)} of ${GATE_MAX}`,
      wild2: `WILD tiles each wave ${wildNow} → ${wildNow + 1}`,
      inkwell: '+2 ink on every volley you fire',
    }[item.id];
    text(ctx, effect, x + 98, y + 200, { font: `11px ${SANS}`, color: '#CBB98F', align: 'center' });
    const foot = owned ? 'OWNED' : timberFull ? 'GATE IS WHOLE' : `◆ ${item.cost} INK`;
    text(ctx, foot, x + 98, y + 216, { font: `bold 14px ${SANS}`, color: owned || timberFull ? INK.teal : INK.gold, align: 'center' });
  });
  const regs = regions(state, { screen: 'game' });
  metalButton(ctx, regs.begin.x, regs.begin.y, regs.begin.w, regs.begin.h, 10, INK.gold, '#7A4A12');
  struckLabel(ctx, `BEGIN NIGHT ${state.night + 1}`, 640, regs.begin.y + 36, { font: `bold 17px ${SANS}` });
  text(ctx, 'click a card to buy · ENTER to march on', 640, 632, { font: `italic 12px ${SERIF}`, color: '#8FAE9F', align: 'center' });
  ctx.restore();
}

function drawEnd(ctx, state, ui) {
  drawBackdropFull(ctx, 'dawn');
  const won = state.phase === 'won';
  panel(ctx, 240, 96, 800, 540, 'rgba(10,61,54,0.95)');
  displayText(ctx, won ? 'THE GATE STANDS' : 'THE GATE FALLS', 640, 168, { font: `44px ${SERIF}`, align: 'center', palette: won ? 'gold' : 'ember' });
  const grade = won
    ? (state.integrity >= 5 ? 'WARDEN OF THE SEVEN NIGHTS' : state.integrity >= 3 ? 'GATEKEEPER, SCARRED AND STANDING' : 'THE LAST WARDEN')
    : (state.night >= 5 ? 'THE ROAD REMEMBERS YOU' : state.night >= 3 ? 'A BRAVE STAND' : 'THE MIST WAS HUNGRY');
  text(ctx, grade, 640, 204, { font: `bold 16px ${SANS}`, color: INK.teal, align: 'center' });
  const s = state.stats;
  const rows = [
    ['NIGHTS HELD', `${state.bestNight} OF ${NIGHTS}`],
    ['FINAL SCORE', String(state.score)],
    ['VOLLEYS FIRED', String(s.volleys)],
    ['WORDS FORGED', String(s.words)],
    ['LONGEST WORD', s.longest || '—'],
    ['WARD WORDS SPELLED', String(s.wardWords)],
    ['ENEMIES BANISHED', String(s.banished)],
    ['GATE INTEGRITY LEFT', String(state.integrity)],
  ];
  rows.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 300 + col * 360;
    const y = 262 + row * 62;
    text(ctx, k, x, y, { font: `bold 12px ${SANS}`, color: '#8FAE9F' });
    displayText(ctx, v, x, y + 30, { font: `22px ${SERIF}`, palette: 'pale' });
  });
  // The seven torches of the nights.
  for (let n = 1; n <= NIGHTS; n++) {
    const x = 430 + (n - 1) * 70;
    const lit = n <= state.bestNight;
    ctx.save();
    if (lit) {
      const halo = ctx.createRadialGradient(x, 540, 4, x, 540, 34);
      halo.addColorStop(0, 'rgba(255,150,60,0.4)');
      halo.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, 540, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, 540, 16, 0, Math.PI * 2);
    ctx.fillStyle = lit ? INK.ember : 'rgba(247,232,201,0.15)';
    ctx.fill();
    text(ctx, String(n), x, 546, { font: `bold 13px ${SANS}`, color: lit ? '#2A1E12' : '#8FAE9F', align: 'center' });
    ctx.restore();
  }
  text(ctx, won ? 'seven nights, seven torches — the valley sleeps safe' : `the gate fell on night ${state.night} — its torches burn for those who held`, 640, 596, { font: `italic 13px ${SERIF}`, color: '#CBB98F', align: 'center' });
  const regs = regions(state, ui);
  metalButton(ctx, regs.playAgain.x, regs.playAgain.y, regs.playAgain.w, regs.playAgain.h, 10, INK.gold, '#7A4A12');
  struckLabel(ctx, 'PLAY AGAIN', 640, regs.playAgain.y + 33, { font: `bold 16px ${SANS}` });
}

/** Paint the whole frame for the shell's current screen and run. */
export function draw(ctx, state, ui) {
  ctx.save();
  ctx.fillStyle = INK.deep;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  if (ui.screen === 'menu' || !state) {
    drawMenu(ctx, ui);
    ctx.restore();
    return;
  }
  drawField(ctx);
  drawBanner(ctx, state);
  drawScene(ctx, state, ui);
  drawRoster(ctx, state);
  drawLetterCard(ctx, state, ui);
  drawLedger(ctx, state);
  drawForge(ctx, state);
  drawRoad(ctx, state);
  drawFooter(ctx, state, ui);
  if (state.phase === 'event') drawEvent(ctx, state);
  else if (state.phase === 'shop') drawShop(ctx, state);
  else if (state.phase === 'won' || state.phase === 'lost') drawEnd(ctx, state, ui);
  ctx.restore();
}
