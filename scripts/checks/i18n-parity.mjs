// usage: node scripts/checks/i18n-parity.mjs — data/i18n/{en,es,it}.yaml have the same keys in the same order.
import path from 'node:path';
import { DATA, readYaml, reporter } from './_lib.mjs';

const r = reporter('i18n parity');
const langs = ['en', 'es', 'it'];
const keys = Object.fromEntries(langs.map((l) => [l, Object.keys(readYaml(path.join(DATA, 'i18n', `${l}.yaml`)))]));
for (const l of ['es', 'it']) {
  const missing = keys.en.filter((k) => !keys[l].includes(k));
  const extra = keys[l].filter((k) => !keys.en.includes(k));
  if (missing.length) r.error(`${l}.yaml is missing: ${missing.join(', ')}`);
  if (extra.length) r.error(`${l}.yaml has keys not in en.yaml: ${extra.join(', ')}`);
  if (!missing.length && !extra.length) {
    const i = keys.en.findIndex((k, n) => keys[l][n] !== k);
    if (i >= 0) r.error(`${l}.yaml key order differs from en.yaml at #${i + 1} (en "${keys.en[i]}", ${l} "${keys[l][i]}")`);
  }
}
r.done(`${keys.en.length} keys, identical set and order in en/es/it`);
