// Checks content.js against its own limits: node design/guide/check.mjs
// This is what test/docs.test.mjs would enforce for the real guide.
import { readFileSync } from 'node:fs';
const window = {}; new Function('window', readFileSync(new URL('content.js', import.meta.url), 'utf8'))(window);
const { limits: L, tour, chapters, pages } = window.GUIDE, bad = [];
const words = (s) => s.replace(/[*`]/g, '').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length, all = (p) => words(p.say) + p.more.reduce((n, m) => n + words(m), 0);
const max = (what, n, limit) => { if (n > limit) bad.push(`${what}: ${n}, the limit is ${limit}. Shorten, split or merge; don't raise the limit.`); };
max('stops in the tour', tour.length, L.stops);
tour.forEach((s, i) => { for (const k of ['text', 'then', 'ask']) if (s[k]) max(`words in stop ${i + 1}`, words(s[k]), L.stopWords); });
const tips = pages.filter((p) => p.tip); max('tips', tips.length, L.tips);
for (const c of chapters) max(`pages in "${c.name}"`, pages.filter((p) => p.in === c.id).length, L.chapterPages);
if (new Set(pages.map((p) => p.id)).size < pages.length) bad.push('two pages have the same id');
for (const p of pages) {
  max(`words in the answer of "${p.id}"`, words(p.say), L.sayWords); max(`words on page "${p.id}"`, all(p), L.pageWords); max(`detail lines on "${p.id}"`, p.more.length, L.more);
  if (p.tip) max(`words in the tip of "${p.id}"`, words(p.tip.text), L.tipWords);
  if (!chapters.some((c) => c.id === p.in)) bad.push(`"${p.id}" is in no chapter`);
}
console.log(bad.join('\n') || `Fine: ${tour.length} stops, ${pages.length} pages with ${pages.reduce((n, p) => n + all(p), 0)} words, ${tips.length} tips.`); process.exitCode = bad.length ? 1 : 0;
