// Keeps the docs in step with the code. The rules behind these checks are in AGENTS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');
const pages = readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.md'));
const links = (f) => [...read(f).replace(/^(`{3,})[\s\S]*?^\1/gm, '').matchAll(/\]\(([^)\s]+)\)/g)]
  .map((m) => m[1].split('#')[0]).filter((l) => l && !/^[a-z]+:/i.test(l));

test('every setting is in docs/settings.md', () => {
  const names = new Set();
  for (const f of readdirSync(root).filter((x) => x.endsWith('.mjs'))) for (const m of read(f).matchAll(/process\.env\.([A-Z_]+)/g)) names.add(m[1]);
  for (const m of read('launch.sh').matchAll(/\$\{((?:PET|PALS)_[A-Z_]+|PORT)\b/g)) names.add(m[1]);
  assert.ok(names.size >= 9, 'found too few settings: did the way they are read change? Update this test.');
  const doc = read('docs/settings.md');
  for (const n of names) assert.ok(doc.includes(`| \`${n}\` |`), `${n} is read by the code but has no row in docs/settings.md. Add one.`);
});

test('links in the docs point to files that exist', () => {
  for (const f of ['README.md', 'AGENTS.md', 'CHANGELOG.md', ...pages.map((p) => `docs/${p}`)]) {
    for (const l of links(f)) assert.ok(existsSync(path.join(root, path.dirname(f), decodeURIComponent(l))), `${f} links to ${l}, which does not exist. Fix or remove the link.`);
  }
});

test('every page in docs/ is listed in docs/README.md', () => {
  const listed = links('docs/README.md');
  for (const p of pages) if (p !== 'README.md') assert.ok(listed.includes(p), `docs/${p} is not linked from docs/README.md. Add a line saying when to read it.`);
});

test('every built-in slash command is in the /explain guide', () => {
  // server.mjs recognises them with patterns like /^\/btw.../ ("summari[sz]e" is found by its first letters)
  const names = [...read('server.mjs').matchAll(/\/\^\\\/([a-z]+)/g)].map((m) => m[1]);
  assert.ok(names.length >= 5, 'found too few commands: did the way they are recognised change? Update this test.');
  for (const n of names) assert.ok(read('guide.mjs').includes(`/${n}`), `/${n} is a built-in command but guide.mjs does not explain it. Add it there.`);
});

test('every stop of the /explain tour points at something that exists', async () => {
  const { TOUR } = await import('../guide.mjs'), { DEMOS } = await import('../public/tour.js');
  const html = read('public/index.html');
  for (const { at, demo, text } of TOUR) {
    assert.ok(text, 'a tour step has no text');
    if (demo) assert.ok(DEMOS[demo], `the tour uses the demo "${demo}", which is not in DEMOS in public/tour.js`);
    if (!at || at.startsWith('.tour-')) continue;                                // (the tour draws those itself)
    const name = at.slice(1), found = at[0] === '#' ? html.includes(`id="${name}"`) : new RegExp(`class="(?:[^"]* )?${name}[ "]`).test(html);
    assert.ok(found, `the tour points at ${at}, which is not in public/index.html. Update TOUR in guide.mjs.`);
  }
});

test('the front page and the rules stay short', () => {
  for (const [f, max] of [['README.md', 80], ['AGENTS.md', 60]]) {
    const n = read(f).trimEnd().split('\n').length;
    assert.ok(n <= max, `${f} has ${n} lines, the limit is ${max}. Move details to docs/ and link to them.`);
  }
});
