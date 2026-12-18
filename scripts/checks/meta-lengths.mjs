// usage: node scripts/checks/meta-lengths.mjs [outDir=dist] — built pages: <title> ≤ 60 (EN error, ES/IT warning), description 50–160, descriptions unique, one JSON-LD that parses.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, walk, reporter } from './_lib.mjs';

const out = path.resolve(ROOT, process.argv[2] ?? 'dist');
const r = reporter('meta lengths');
if (!fs.existsSync(out)) {
  console.log(`- meta lengths: skipped, ${out} does not exist (run a build first)`);
  process.exit(0);
}
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const seen = new Map();
let pages = 0;
for (const f of walk(out, '.html')) {
  const page = path.relative(out, f).replaceAll('\\', '/');
  if (page.startsWith('cite/')) continue;
  const html = fs.readFileSync(f, 'utf8');
  const title = unesc(html.match(/<title>(.*?)<\/title>/s)?.[1] ?? '');
  const desc = unesc(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  pages++;
  if (!title) r.error(`${page}: no <title>`);
  else if (title.length > 60) {
    if (page.startsWith('es/') || page.startsWith('it/')) console.warn(`  ! ${page}: title is ${title.length} chars (>60): ${title}`);
    else r.error(`${page}: title is ${title.length} chars (>60): ${title}`);
  }
  if (desc.length < 50 || desc.length > 160) r.error(`${page}: description is ${desc.length} chars (want 50–160)`);
  if (seen.has(desc)) r.error(`${page}: description identical to ${seen.get(desc)}`);
  else seen.set(desc, page);
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try { JSON.parse(m[1]); } catch { r.error(`${page}: JSON-LD does not parse`); }
  }
}
r.done(`${pages} pages: titles, descriptions and JSON-LD fine`);
