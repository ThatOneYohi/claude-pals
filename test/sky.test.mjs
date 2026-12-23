import test from 'node:test';
import assert from 'node:assert/strict';
import { skyAt } from '../public/sky.js';

test('the sky goes through the whole day without jumps', () => {
  assert.equal(skyAt(12).amount, 0, "by day it is the theme's own sky");
  assert.ok(skyAt(12).sun && !skyAt(12).moon && skyAt(12).stars === 0);
  for (const h of [0, 3, 22, 23.99]) { const s = skyAt(h); assert.ok(s.moon && !s.sun && s.stars === 1 && s.amount > .9, `night at ${h}`); }
  assert.ok(skyAt(9).sun.x < skyAt(16).sun.x && skyAt(21).moon.x < skyAt(3).moon.x, 'both cross the sky from left to right');

  const nums = (h) => { const s = skyAt(h % 24); return s.colors.flatMap((c) => c.match(/\d+/g).map((n) => n / 255)).concat(s.amount, s.dim, s.stars); };
  for (let m = 0; m < 1440; m++) {
    const a = nums(m / 60), b = nums((m + 1) / 60);
    a.forEach((v, i) => assert.ok(Number.isFinite(v) && Math.abs(v - b[i]) < 0.03, `jump at ${Math.floor(m / 60)}:${m % 60}`));
  }
});
