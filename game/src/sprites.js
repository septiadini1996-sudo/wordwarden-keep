// sprites.js — the painted cast of the gate: three wardens, three horrors
// and the night road itself, all painted on magenta and keyed to sprites.
// The renderer asks for an image by name and draws its vector stand-in
// until the painting arrives, so the game never waits on an empty stage.

const FILES = {
  backdrop: 'backdrop-gate.jpg',
  backdropMenu: 'backdrop-menu.jpg',
  backdropScene: 'backdrop-scene.jpg',
  backdropShop: 'backdrop-shop.jpg',
  title: 'title-wordwarden.png',
  mira: 'warden-mira.png',
  bram: 'warden-bram.png',
  sella: 'warden-sella.png',
  imp: 'enemy-imp.png',
  hound: 'enemy-hound.png',
  brute: 'enemy-brute.png',
  wraith: 'enemy-wraith.png',
  tile: 'tile-gold.png',
};

const images = new Map();
let readyPromise = null;

/** Begin loading every painting (idempotent) and return the ready promise. */
export function loadSprites(base = 'assets/') {
  if (readyPromise) return readyPromise;
  const jobs = Object.entries(FILES).map(([name, file]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { images.set(name, img); resolve(true); };
    img.onerror = () => resolve(false);
    img.src = base + file;
  }));
  readyPromise = Promise.all(jobs).then(() => true);
  return readyPromise;
}

/** Resolves when every painting has either loaded or failed honestly. */
export function whenSpritesReady() {
  return loadSprites();
}

/** The loaded image for a sprite name, or null while it is still coming. */
export function sprite(name) {
  return images.get(name) ?? null;
}

/** Map a file name from the game data to its sprite name. */
export function spriteForFile(file) {
  for (const [name, f] of Object.entries(FILES)) if (f === file) return name;
  return null;
}
