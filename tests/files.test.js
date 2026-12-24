import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { incidentFiles, incidentPath, root } from '../scripts/validate.mjs';

test('incident folders follow the publication month, not the date in the ID', () => {
  assert.equal(incidentPath({ id: 'example-20260427', published_on: '2026-01-16' }), '2026/01/example-20260427.json');
  assert.throws(() => incidentPath({ id: 'example', published_on: '2026-13-01' }));
});
test('documents link to existing incident files', async () => {
  const files = new Set((await incidentFiles()).map(file => `data/incidents/${file}`));
  const broken = [];
  for (const file of (await readdir(`${root}docs`, { recursive: true })).filter(f => f.endsWith('.md'))) {
    const path = `docs/${file.replaceAll('\\', '/')}`;
    const text = await readFile(root + path, 'utf8');
    for (const [, link] of text.matchAll(/\]\(((?:\.\.\/)+data\/incidents\/[^)#]+\.json)\)/g)) {
      if (!files.has(posix.join(posix.dirname(path), link))) broken.push(`${path}: ${link}`);
    }
  }
  assert.deepEqual(broken, []);
});
