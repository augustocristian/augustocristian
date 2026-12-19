// usage: node scripts/checks/courses-checksum.mjs — every year in data/teaching/courses.yaml sums to its official_total.
import path from 'node:path';
import { DATA, readYaml, reporter } from './_lib.mjs';

const r = reporter('courses checksum');
const { courses } = readYaml(path.join(DATA, 'teaching', 'courses.yaml'));
for (const c of courses) {
  const sum = c.teaching.reduce((a, t) => a + t.hours, 0);
  if (Math.abs(sum - c.official_total) > 0.001) r.error(`${c.year}: hours sum to ${sum}, official_total is ${c.official_total}`);
}
r.done(`${courses.length} academic years match the certificate totals`);
