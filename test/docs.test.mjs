// Keeps the docs in step with the code. The rules behind these checks are in AGENTS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOUR, HELLO, CHAPTERS, PAGES, LIMITS } from '../public/guide.js';
import { DEMOS } from '../public/tour.js';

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

const code = ['server.mjs', ...readdirSync(path.join(root, 'public')).filter((f) => f.endsWith('.js') && f !== 'guide.js').map((f) => `public/${f}`)].map(read).join('\n');

test('every built-in slash command is in the guide book', () => {
  // server.mjs recognises them with patterns like /^\/btw.../ ("summari[sz]e" is found by its first letters)
  const names = [...read('server.mjs').matchAll(/\/\^\\\/([a-z]+)/g)].map((m) => m[1]);
  assert.ok(names.length >= 5, 'found too few commands: did the way they are recognised change? Update this test.');
  for (const n of names) assert.ok(read('public/guide.js').includes(`/${n}`), `/${n} is a built-in command but public/guide.js does not explain it. Add it to a page there.`);
});

test('the guide stays short', () => {
  const words = (s) => s.replace(/[*`]/g, '').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  const max = (what, n, limit) => assert.ok(n <= limit, `${what}: ${n}, the limit is ${limit}. Shorten, split or merge in public/guide.js. Don't raise the limit: ask the user.`);
  max('stops in the tour', TOUR.length, LIMITS.stops);
  TOUR.forEach((s, i) => { for (const k of ['text', 'then']) max(`words in stop ${i + 1}`, words(s[k] || ''), LIMITS.stopWords); });
  for (const t of Object.values(HELLO)) max('words in a hello', words(t), LIMITS.tipWords);
  max('tips', PAGES.filter((p) => p.tip).length, LIMITS.tips);
  for (const c of CHAPTERS) max(`pages in "${c.name}"`, PAGES.filter((p) => p.in === c.id).length, LIMITS.chapterPages);
  for (const p of PAGES) {
    max(`words in the answer of "${p.id}"`, words(p.say), LIMITS.sayWords); max(`lines of detail on "${p.id}"`, p.more.length, LIMITS.more);
    max(`words on page "${p.id}"`, words(p.say) + p.more.reduce((n, m) => n + words(m), 0), LIMITS.pageWords);
    if (p.tip) max(`words in the tip of "${p.id}"`, words(p.tip.text), LIMITS.tipWords);
  }
});

test('every page of the guide is complete, and the app knows when to stamp it', () => {
  assert.equal(new Set(PAGES.map((p) => p.id)).size, PAGES.length, 'two pages in public/guide.js have the same id');
  for (const p of PAGES) {
    assert.ok(p.icon && p.name && p.say, `the page "${p.id}" needs an icon, a name and an answer`);
    assert.ok(CHAPTERS.some((c) => c.id === p.in), `the page "${p.id}" is in no chapter`);
    if (p.stamp !== false) assert.ok(code.includes(`used('${p.id}')`), `nothing calls used('${p.id}'), so that page never gets its stamp. Call it where the feature does its work, or set stamp: false when there is nothing to try.`);
    if (p.tip) assert.ok(code.includes(`moment('${p.tip.when}'`), `nothing calls moment('${p.tip.when}', …), so the tip of "${p.id}" never shows.`);
  }
  for (const [, id] of code.matchAll(/\bused\('([a-z]+)'\)/g)) assert.ok(PAGES.some((p) => p.id === id), `the code calls used('${id}'), but public/guide.js has no page "${id}".`);
});

test('every "Show me" and stop of the tour points at something that exists', () => {
  const html = read('public/index.html'), drawn = `${html}\n${code}`;           // (some things are drawn by the code)
  for (const { at, demo, text, say } of [...TOUR, ...PAGES, ...PAGES.map((p) => p.tip).filter(Boolean)]) {
    assert.ok(text || say, 'a stop or tip has no text');
    if (demo) assert.ok(DEMOS[demo], `public/guide.js uses the demo "${demo}", which is not in DEMOS in public/tour.js`);
    for (const one of (at || '').split(',').map((x) => x.trim()).filter(Boolean)) for (const [, kind, name] of one.matchAll(/([#.])([\w-]+)/g)) {
      const found = kind === '#' ? html.includes(`id="${name}"`) : new RegExp(`class(?:Name)?(?:="|: ')(?:[^"']* )?${name}[ "']`).test(drawn);
      assert.ok(found, `public/guide.js points at ${one}, which is not on the page any more.`);
    }
  }
});

test('the front page and the rules stay short', () => {
  for (const [f, max] of [['README.md', 80], ['AGENTS.md', 60]]) {
    const n = read(f).trimEnd().split('\n').length;
    assert.ok(n <= max, `${f} has ${n} lines, the limit is ${max}. Move details to docs/ and link to them.`);
  }
});

test('no test can use the real Claude, which costs money', () => {
  const dir = new URL('./', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs'))) {
    for (const line of readFileSync(new URL(f, dir), 'utf8').split('\n')) if (/spawn\(process\.execPath, \['server\.mjs'\]/.test(line)) assert.match(line, /CLAUDE_BIN/, `${f} starts the app without a stand-in for Claude`);
  }
});
