// Shared helpers for the checks in this folder (run via `npm run check`; every check exits 1 on errors).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = path.join(ROOT, 'data');

export const readText = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
export const readYaml = (f) => load(readText(f));

export function walk(dir, ext, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, ext, out);
    else if (!ext || e.name.endsWith(ext)) out.push(p);
  }
  return out;
}

export const rel = (f) => path.relative(ROOT, f).replaceAll('\\', '/');

// Collects problems, prints them, and sets the exit code.
export function reporter(name) {
  const errors = [];
  return {
    error: (msg) => errors.push(msg),
    done(okMessage) {
      if (errors.length) {
        console.error(`✗ ${name}: ${errors.length} problem(s)`);
        for (const e of errors) console.error(`  - ${e}`);
        process.exitCode = 1;
      } else console.log(`✓ ${name}: ${okMessage}`);
    },
  };
}
