// Lanternmere hand-in program.
//
// The grader runs this file with Node 22 in a sandbox where the repository
// is read-only and /output is writable. Our whole job is to mirror the two
// payload folders (the playable game and its screenshots) into that output
// directory and to drop a dossier.json beside them, produced by the kit's
// own buildDossier so the sealed gate can rebuild and compare it byte for
// byte. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output, which
// lets us rehearse the exact same hand-in locally.
//
// Everything here is Node standard library: no network, no child processes,
// no dependencies to install. The copy is a plain recursive walk so the
// output tree matches the repository tree file for file, and the dossier is
// written last, after both folders are in place, because buildDossier reads
// the copied game/ and screenshots/ from the output directory itself.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is wherever this file sits, never the caller's cwd:
// the grader may launch us from anywhere.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// /output in the grader; a local folder when rehearsing the hand-in.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

// Recursively copy one folder tree, creating directories as needed and
// copying regular files byte for byte. Entries are visited in sorted order
// so the walk is deterministic run over run.
function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let copied = 0;
  for (const name of readdirSync(fromDir).sort()) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    if (statSync(from).isDirectory()) {
      copied += copyTree(from, to);
    } else {
      copyFileSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });

  // The game itself, then the screenshots that show it. Both must exist:
  // a missing folder means the repository is incomplete, and failing loudly
  // beats handing in a dossier the gate would refuse anyway.
  let files = 0;
  for (const folder of ['game', 'screenshots']) {
    const source = join(repoRoot, folder);
    if (!existsSync(source)) {
      throw new Error(`Lanternmere hand-in: missing ${folder}/ beside main.ts`);
    }
    files += copyTree(source, join(outputDir, folder));
  }

  // Sanity-check the screenshots before sealing the dossier: the gate wants
  // three or four images, and catching a stray fifth file here — in our own
  // rehearsal — is kinder than learning about it from a refused entry.
  const shots = readdirSync(join(outputDir, 'screenshots'))
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`Lanternmere hand-in: expected 3-4 screenshots, found ${shots.length}`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(outputDir, 'screenshots', shot)).size;
    if (bytes > 262144) {
      throw new Error(`Lanternmere hand-in: ${shot} is ${bytes} bytes, over the 256 KiB cap`);
    }
  }

  // The dossier caps the gate rebuilds with: 160 KiB of source text and at
  // most four screenshots of at most 256 KiB each.
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  console.log(`Lanternmere: copied ${files} files, dossier ${dossier.length} bytes -> ${outputDir}`);
}

handIn();
