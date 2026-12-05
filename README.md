# WORDWARDEN — spell to hold the gate

[![Competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/septiadini1996-sudo/wordwarden-keep/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/septiadini1996-sudo/wordwarden-keep/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the make.fun bounty [Build a word game people want to play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

**Every word is a volley — length is ammunition.** A painted night road runs
from a torch-lit gate into the mist, and the horde is walking it. You hold
eight letter tiles that fade as they age; every faded tile, and every few
breaths, the horde steps closer. Forge words from the road and fire them: a
word scores its length × its letters' rarity and drives the whole horde back.
Spell the night's Ward Word exactly for +120 and a full pushback. Between
nights, one of eight traveller's fates and the Dawn Market — ink buys golden
letters, slower fades, gate timber and wild stars. The Ward Book holds
3,031 curated words, and behind it stands the Great Lexicon: the forge
accepts 240,840 words in all. The horde marches in four kinds — shadow
imps, ember hounds,
pale wraiths and dusk brutes. Survive seven nights of six waves,
with one of three wardens on watch:

- **MIRA OF THE QUILL** — vowelcraft: every vowel counts double rarity.
- **BRAM THE GATEWARDEN** — the ward-stone: letter tiles live half again as long.
- **SELLA THE WILD READER** — a WILD tile rides at the head of every wave.

## Play

Open `game/index.html` in a browser (serve the folder, e.g. `node serve.ts`,
then visit http://127.0.0.1:8901). Click tiles or type letters, ENTER fires
the volley, Backspace undoes, Shift+S shuffles the road.

## Build

`node main.ts` copies `game/` and `screenshots/` to the output directory and
writes the competition dossier. `node selftest.mjs` proves the build: the
Ward Book accepts QUELL and turns away ZXQW, each warden's trait moves real
numbers, a greedy letter-bot holds all seven nights, an idle gate falls, and
two runs of one seed replay byte for byte.
