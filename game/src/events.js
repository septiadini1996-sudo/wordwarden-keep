// events.js — the choice that falls between one night and the next.
// Every card offers two numbered ways, and each way prints exactly what it
// costs and what it buys; the logic applies the effect fields verbatim:
//   ink / integrity / score  — added to the run's totals at once
//   hordeCloser              — the next night's horde starts this many steps nearer
//   noWard                   — the next night has no Ward Word to hunt
//   wardBonus                — extra score when the next Ward Word is spelled
//   nightLifeMult            — the next night's tiles age at this rate

export const EVENTS = [
  {
    id: 'library',
    title: 'BURN THE LIBRARY',
    intro:
      'The old library leans over the gate road. Its dry pages would burn ' +
      'bright enough to blind the horde — or light a hundred more nights of reading.',
    choices: [
      { label: 'Burn it', detail: '+60 ink now · tonight has NO Ward Word', fx: { ink: 60, noWard: true } },
      { label: 'Guard it', detail: 'Keep the Ward Word · the horde starts 1 step closer tonight', fx: { hordeCloser: 1 } },
    ],
  },
  {
    id: 'toll-bell',
    title: 'THE TOLL BELL',
    intro:
      'The bell-keeper offers a bargain: oil for the gate bell, and she will ' +
      'ring the horde back at dusk. Her price is ink, and she does not haggle.',
    choices: [
      { label: 'Pay the keeper', detail: '−30 ink · +1 gate integrity', fx: { ink: -30, integrity: 1 } },
      { label: 'Let it toll dry', detail: 'Keep your ink · the horde starts 1 step closer tonight', fx: { hordeCloser: 1 } },
    ],
  },
  {
    id: 'stray-lantern',
    title: 'A STRAY LANTERN',
    intro:
      'A lantern drifts down the road, lit, with no hand to carry it. Whatever ' +
      'it was guiding has gone. The flame leans toward the gate, waiting.',
    choices: [
      { label: 'Hang it at the gate', detail: "Tonight's Ward Word pays +60 extra when spelled", fx: { wardBonus: 60 } },
      { label: 'Sell the oil', detail: '+25 ink now', fx: { ink: 25 } },
    ],
  },
  {
    id: 'cracked-timber',
    title: 'CRACKED TIMBER',
    intro:
      'Dawn shows a crack running the height of the gate timber. The carpenters ' +
      'can sister it with fresh oak before dark — for a price in ink.',
    choices: [
      { label: 'Mend it now', detail: '−40 ink · +1 gate integrity', fx: { ink: -40, integrity: 1 } },
      { label: 'March on', detail: 'Keep your ink · +80 score for the bold road', fx: { score: 80 } },
    ],
  },
  {
    id: 'quiet-archive',
    title: 'THE QUIET ARCHIVE',
    intro:
      'Below the gatehouse, the archive keeps every Ward Word ever spoken over ' +
      'this road. The keeper will open it for one hour before the night falls.',
    choices: [
      { label: 'Study the margins', detail: "Tonight's tiles live 25% longer", fx: { nightLifeMult: 1.25 } },
      { label: 'Rest the wardens', detail: '+1 gate integrity', fx: { integrity: 1 } },
    ],
  },
  {
    id: 'smugglers-cache',
    title: 'THE SMUGGLERS’ CACHE',
    intro:
      'A loose stone by the road hides a cache of ink flasks, left by smugglers ' +
      'who never came back for them. The road feels watched tonight.',
    choices: [
      { label: 'Open the cache', detail: '+45 ink · the horde starts 1 step closer tonight', fx: { ink: 45, hordeCloser: 1 } },
      { label: 'Leave it sealed', detail: '+100 score · the road stays quiet', fx: { score: 100 } },
    ],
  },
  {
    id: 'ember-smith',
    title: 'THE EMBER SMITH',
    intro:
      'The smith who shoes the gate horses works by night, and her coals are ' +
      'still white at dawn. She offers the forge-fire freely — or banked, ' +
      'banked coals burn the road letters faster.',
    choices: [
      { label: 'Bank the coals', detail: '+120 score · tonight’s tiles fade 20% faster', fx: { score: 120, nightLifeMult: 0.8 } },
      { label: 'Douse the forge', detail: '+35 ink now · the road keeps its usual pace', fx: { ink: 35 } },
    ],
  },
  {
    id: 'pilgrims-map',
    title: 'THE PILGRIM’S MAP',
    intro:
      'A pilgrim leaves a map of the night road at the gatehouse: every ' +
      'ridge the horde must cross, inked in a careful hand. Copying it ' +
      'costs ink; burning it would warm the wardens’ hands.',
    choices: [
      { label: 'Copy the map', detail: '−15 ink · tonight’s Ward Word pays +40 extra', fx: { ink: -15, wardBonus: 40 } },
      { label: 'Burn it for warmth', detail: '+60 score · the wardens march rested', fx: { score: 60 } },
    ],
  },
];
