import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import { incidentFiles, incidentPath, root } from './validate.mjs';

// published_onに合わせてJSONを移し、docs内のリンクも現在の置き場所へ揃える。
const paths = new Map();
const moves = [];
for (const file of await incidentFiles()) {
  const item = JSON.parse(await readFile(`${root}data/incidents/${file}`, 'utf8'));
  const target = incidentPath(item);
  if (basename(file) !== basename(target)) throw new Error(`Filename mismatch: ${file}`);
  if (paths.has(item.id)) throw new Error(`Duplicate ID: ${item.id}`);
  paths.set(item.id, target);
  if (file !== target) moves.push([file, target]);
}
for (const [from, to] of moves) {
  await mkdir(dirname(`${root}data/incidents/${to}`), { recursive: true });
  await rename(`${root}data/incidents/${from}`, `${root}data/incidents/${to}`);
}
let documents = 0;
for (const file of (await readdir(`${root}docs`, { recursive: true })).filter(f => f.endsWith('.md'))) {
  const text = await readFile(`${root}docs/${file}`, 'utf8');
  const next = text.replace(/(\.\.\/data\/incidents\/)(?:\d{4}\/\d{2}\/)?([a-z0-9-]+)\.json/g,
    (link, prefix, id) => paths.has(id) ? prefix + paths.get(id) : link);
  if (next !== text) { await writeFile(`${root}docs/${file}`, next); documents++; }
}
console.log(`Moved ${moves.length} incidents; updated links in ${documents} documents.`);
