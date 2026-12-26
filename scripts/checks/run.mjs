// usage: node scripts/checks/run.mjs [outDir=dist] — runs every check in this folder; exits 1 if any fails.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const checks = ['i18n-parity', 'courses-checksum', 'data-links', 'banned-strings', 'meta-lengths', 'content-rendering'];
let failed = 0;
for (const c of checks) {
  const r = spawnSync(process.execPath, [`${here}${c}.mjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
  if (r.status) failed++;
}
if (failed) { console.error(`\n${failed} of ${checks.length} checks failed`); process.exit(1); }
console.log(`\nAll ${checks.length} checks passed`);
