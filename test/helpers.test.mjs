import test from 'node:test';
import assert from 'node:assert/strict';
import { helperSpots } from '../public/helpers.js';
import bin from '../public/world-bin.js';

test('helpers stand around their pal without covering it or each other', () => {
  assert.equal(helperSpots(0).room, 0);
  for (const fit of [undefined, bin.helpers]) for (let n = 1; n <= 14; n++) {
    const { spots, size, room } = helperSpots(n, fit), tall = size * 1.35 + 33;
    assert.equal(spots.length, n);
    const right = spots.filter((s) => s.x > 0).length;
    assert.ok(right - (n - right) <= 1 && right >= n - right, `${n}: both sides`);
    spots.forEach((a, i) => {
      assert.ok(Math.abs(a.x) - 42 >= 80, `${n}: clear of the pal`);
      assert.ok(Math.abs(a.x) + 42 <= 110 + room + .01, `${n}: inside the room it asks for`);
      assert.ok(a.y >= (fit?.top ?? 66) && a.y + tall <= 390, `${n}: below the bubble, above the name`);
      for (const b of spots.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= 70 || Math.abs(a.y - b.y) >= tall - 1, `${n}: two helpers overlap`);
    });
  }
});
