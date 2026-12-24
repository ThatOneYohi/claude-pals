// Aiming in the wheel, and where the arrow keys go.
import test from 'node:test';
import assert from 'node:assert/strict';
import { steer, aimAt, RING } from '../public/wheel.js';
import { nearest } from '../public/keys.js';

test('arrows go around the wheel one step at a time, and straight across', () => {
  assert.equal(steer(RING, 0, 'ArrowRight'), 1);
  assert.equal(steer(RING, 0, 'ArrowLeft'), 7);
  assert.equal(steer(RING, 0, 'ArrowDown'), 4, 'both ways are as good: across');
  assert.equal(steer(RING, 2, 'ArrowRight'), -1, 'nothing further to the right');
  assert.equal(steer(RING, 3, 'ArrowDown'), 4);
});

test("the ends of the manager's fan don't meet", () => {
  const fan = [2, 46, 90];
  assert.equal(steer(fan, 0, 'ArrowDown', true), 1);
  assert.equal(steer(fan, 2, 'ArrowUp', true), 1);
  assert.equal(steer(fan, 2, 'ArrowDown', true), -1);
});

test('a flick picks the closest direction, and a small move picks nothing', () => {
  assert.equal(aimAt(RING, 0, -90), 0);
  assert.equal(aimAt(RING, 60, 65), 3);
  assert.equal(aimAt(RING, -5, -90), 0, 'just left of the top is still the top');
  assert.equal(aimAt(RING, 20, 20), -1);
});

test('arrows prefer what is in the same row or column', () => {
  const box = (left, top) => ({ left, top, right: left + 100, bottom: top + 40 }), from = box(0, 0);
  assert.equal(nearest(from, [box(60, 60), box(300, 0)], 'ArrowRight'), 1, 'the same row wins over something closer below');
  assert.equal(nearest(from, [box(300, 0), box(0, 200)], 'ArrowDown'), 1);
  assert.equal(nearest(from, [box(300, 0)], 'ArrowLeft'), -1);
});
