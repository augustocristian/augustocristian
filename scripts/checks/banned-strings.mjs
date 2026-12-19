// usage: node scripts/checks/banned-strings.mjs — wording the copy review removed must not come back (COPY §5), plus mojibake.
import path from 'node:path';
import { DATA, readText, walk, rel, reporter } from './_lib.mjs';

const BANNED = ['Triennale', 'Internship', 'Computación Dependable', 'Tesi di master', 'PhD.', 'Msc.', 'imparting', ' : ', 'Ã©', 'Ã³', 'Ã¡', 'Ã­', 'Ã±', 'â€'];
// Reported but not failing: wording that waits on an owner decision (D15: the 2026 stay is titled "Research Internship").
const WARN = [];
const r = reporter('banned strings');
const warnings = [];
const files = walk(DATA, '.yaml').concat(walk(DATA, '.bib'));
for (const f of files) {
  readText(f).split(/\r?\n/).forEach((line, i) => {
    for (const b of BANNED) if (line.includes(b) && !(b === ' : ' && f.endsWith('.bib'))) r.error(`${rel(f)}:${i + 1} contains "${b}"`);
    for (const w of WARN) if (line.includes(w)) warnings.push(`${rel(f)}:${i + 1}`);
  });
}
r.done(`none of ${BANNED.length} banned strings in ${files.length} data files`);
if (warnings.length) console.log(`  (warning: "${WARN.join('", "')}" kept pending owner decision D15 at ${warnings.length} line(s): ${warnings.join(', ')})`);
