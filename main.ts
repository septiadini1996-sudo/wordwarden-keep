// WORDWARDEN — hand-in program for the make.fun word game bounty.
//
// What this program does, in order:
//   1. Finds the entry root (the directory this file lives in, which holds
//      game/ and screenshots/ beside it).
//   2. Copies game/ and screenshots/ into the output directory — the
//      grader's /output, or $MAKEFUN_OUTPUT_DIR when run outside it.
//   3. Builds the dossier from the entry root with the house library
//      (vendor/makefun-game.ts) and writes it as dossier.json in the
//      output directory, byte for byte as the library produces it.
//
// Node 22 standard library only; nothing here touches the network.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The gate's caps, as the competition's rules print them: the dossier text
// is cut at 160 KiB, screenshots are at most 4 files of 256 KiB, and game/
// holds at most 993 entries, 48 MiB in all, with paths of at most 1,000
// UTF-8 bytes. buildDossier is called with exactly these so the dossier
// written here matches the one the gate rebuilds from the same files.
const GATE_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
} as const;

/** The entry root: this file's directory when it holds game/, else the cwd. */
function entryRoot(): string {
  const beside = dirname(fileURLToPath(import.meta.url));
  return existsSync(join(beside, 'game')) ? beside : process.cwd();
}

/** Where the hand-in goes: $MAKEFUN_OUTPUT_DIR outside the grader, else /output. */
function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : '/output');
}

/** Total bytes of a file or a whole directory tree, for the run report. */
function treeBytes(path: string): number {
  const stats = statSync(path);
  if (!stats.isDirectory()) return stats.size;
  let total = 0;
  for (const name of readdirSync(path)) total += treeBytes(join(path, name));
  return total;
}

function main(): void {
  const root = entryRoot();
  const out = outputDir();
  mkdirSync(out, { recursive: true });
  // Clear the previous hand-in first: a stale file left in the output would
  // be counted by the gate as part of this entry, so the output must hold
  // exactly what this run copies and writes, nothing older.
  for (const name of ['game', 'screenshots', 'dossier.json'] as const) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
  for (const name of ['game', 'screenshots'] as const) {
    cpSync(join(root, name), join(out, name), { recursive: true });
  }
  const dossier = buildDossier(root, GATE_CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(
    `wordwarden: game ${treeBytes(join(out, 'game'))} bytes, ` +
      `screenshots ${treeBytes(join(out, 'screenshots'))} bytes, ` +
      `dossier.json ${dossier.length} bytes -> ${out}`,
  );
}

main();
