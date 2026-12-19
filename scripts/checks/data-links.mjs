// usage: node scripts/checks/data-links.mjs — no duplicate publication links.pdf, no http:// URLs anywhere in data/*.yaml.
import path from 'node:path';
import { DATA, readText, readYaml, walk, rel, reporter } from './_lib.mjs';

const r = reporter('data links');
const pdfs = new Map();
for (const f of walk(path.join(DATA, 'publications'), '.yaml')) {
  const pdf = readYaml(f)?.links?.pdf;
  if (!pdf) continue;
  if (pdfs.has(pdf)) r.error(`links.pdf shared by ${rel(pdfs.get(pdf))} and ${rel(f)}: ${pdf}`);
  else pdfs.set(pdf, f);
}
let files = 0;
for (const f of walk(DATA, '.yaml')) {
  files++;
  readText(f).split(/\r?\n/).forEach((line, i) => {
    if (/^\s*#/.test(line)) return;
    for (const m of line.matchAll(/http:\/\/[^\s"')\]]+/g)) r.error(`${rel(f)}:${i + 1} insecure link ${m[0]}`);
  });
}
r.done(`${pdfs.size} distinct links.pdf, no http:// links in ${files} data files`);
