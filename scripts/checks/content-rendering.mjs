import assert from 'node:assert/strict';
import path from 'node:path';
import { DATA, ROOT, readText, readYaml } from './_lib.mjs';
import { richTextBlocks } from '../../src/lib/richtext.js';

assert.deepEqual(richTextBlocks('One\nline\n\nTwo\n\n- A\n- B\n\nEnd'), [
  '<p>One line</p>', '<p>Two</p>', '<ul><li>A</li><li>B</li></ul>', '<p>End</p>',
]);

const output = path.resolve(ROOT, process.argv[2] || 'dist');
const profile = readYaml(path.join(DATA, 'profile.yaml'));
for (const lang of ['', 'es', 'it']) {
  const bio = profile[lang ? 'bio_' + lang : 'bio'];
  const html = readText(path.join(output, lang, 'experience', 'index.html'));
  const block = html.match(/class="exp-bio">([\s\S]*?)<\/div>/)?.[1];
  assert.equal(block?.match(/<p>/g)?.length, bio.trim().split(/\n\s*\n/).length, 'Biography paragraphs ' + lang);
}

for (const id of ['testeamos', 'testbus', 'equavel', 'meris']) {
  const project = readYaml(path.join(DATA, 'projects', id + '.yaml'));
  const ministry = id === 'testeamos' ? 'ministeriocienciainov' : 'ministeriocienciainovuniv';
  assert.equal(project.image, 'img/projects/' + ministry + '.svg');
  assert.equal(project.image_preview, 'img/projects/' + ministry + '.webp');
  assert.equal(project.funding_body_es.includes('Universidades'), id !== 'testeamos');
}
console.log('✓ Biography paragraphs and ministry artwork');
