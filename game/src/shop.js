// shop.js — the Dawn Market, open between nights. Five numbered cards,
// priced in ink; the logic owns the purse and applies each card's rule.

export const SHOP_ITEMS = [
  {
    id: 'gilded',
    name: 'GILDED LETTERS',
    detail: 'Every letter value doubles.',
    cost: 40,
    once: true,
  },
  {
    id: 'slower',
    name: 'SLOWER ROAD',
    detail: 'Tiles live 25% longer.',
    cost: 35,
    once: true,
  },
  {
    id: 'timber',
    name: 'GATE TIMBER',
    detail: '+1 gate integrity now.',
    cost: 50,
    once: false,
  },
  {
    id: 'wild2',
    name: 'SECOND WILD',
    detail: 'One more WILD tile every wave.',
    cost: 45,
    once: true,
  },
  {
    id: 'inkwell',
    name: 'INK WELL',
    detail: '+2 ink from every volley.',
    cost: 30,
    once: true,
  },
];

/** The market card by id. */
export function shopItem(id) {
  return SHOP_ITEMS.find((item) => item.id === id) ?? null;
}
