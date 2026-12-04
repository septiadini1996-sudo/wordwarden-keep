// wardens.js — the three wardens of the gate. One stands the watch each
// night; the trait on their card is a working rule of the game, not flavour:
// the logic reads these fields when it prices a volley or ages a tile.

export const WARDENS = [
  {
    id: 'mira',
    name: 'MIRA',
    title: 'THE LEXICOGRAPHER',
    trait: 'Vowels count double rarity in every volley.',
    portrait: 'warden-mira.png',
    vowelDouble: true,
    tileLifeMult: 1,
    wildPerWave: 0,
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'THE PORTER',
    trait: 'Letter tiles live 50% longer on the road.',
    portrait: 'warden-bram.png',
    vowelDouble: false,
    tileLifeMult: 1.5,
    wildPerWave: 0,
  },
  {
    id: 'sella',
    name: 'SELLA',
    title: 'THE WILDCARD',
    trait: 'One free WILD tile every wave — it becomes any letter.',
    portrait: 'warden-sella.png',
    vowelDouble: false,
    tileLifeMult: 1,
    wildPerWave: 1,
  },
];

/** The warden standing the watch, by id (Mira when the id is unknown). */
export function wardenById(id) {
  return WARDENS.find((w) => w.id === id) ?? WARDENS[0];
}
