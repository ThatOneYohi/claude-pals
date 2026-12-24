import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setPlace, setupSky, skyAt, sunTimes } from '../public/sky.js';
import { parsePlace, zonePlace } from '../place.mjs';

const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.05, `${what}: ${a.toFixed(2)}, expected ${b.toFixed(2)}`);   // 3 minutes
const JERUSALEM = { lat: 31.78, lon: 35.22 };

test('the sky goes through the whole day without jumps', () => {
  assert.equal(skyAt(12).amount, 0, "by day it is the theme's own sky");
  assert.ok(skyAt(12).sun && !skyAt(12).moon && skyAt(12).stars === 0);
  for (const h of [0, 3, 22, 23.99]) { const s = skyAt(h); assert.ok(s.moon && !s.sun && s.stars === 1 && s.amount > .9, `night at ${h}`); }
  assert.ok(skyAt(9).sun.x < skyAt(16).sun.x && skyAt(21).moon.x < skyAt(3).moon.x, 'both cross the sky from left to right');

  const days = { usual: undefined, winter: { rise: 6.6, set: 16.65 }, late: { rise: 7, set: 22 }, polarDay: sunTimes(2026, 6, 21, { lat: 78, lon: 15 }, 2), polarNight: sunTimes(2026, 12, 21, { lat: 78, lon: 15 }, 1) };
  for (const [name, times] of Object.entries(days)) {
    const nums = (h) => { const s = skyAt(h % 24, times); return s.colors.flatMap((c) => c.match(/\d+/g).map((n) => n / 255)).concat(s.amount, s.dim, s.stars); };
    const limit = name.startsWith('polar') ? 0.25 : 0.03;                      // (their dawn takes minutes)
    for (let m = 0; m < 1440; m++) {
      const a = nums(m / 60), b = nums((m + 1) / 60);
      a.forEach((v, i) => assert.ok(Number.isFinite(v) && Math.abs(v - b[i]) < limit, `${name}: jump at ${Math.floor(m / 60)}:${m % 60}`));
    }
  }
});

test('sunrise and sunset follow the season and the place', () => {
  for (const [what, [y, m, d, place, ahead], rise, set] of [
    ['Jerusalem in June', [2026, 6, 21, JERUSALEM, 3], 5 + 34 / 60, 19 + 47 / 60],
    ['Jerusalem in December', [2026, 12, 21, JERUSALEM, 2], 6 + 34 / 60, 16 + 39 / 60],
    ['New York in December', [2026, 12, 21, { lat: 40.71, lon: -74.01 }, -5], 7 + 17 / 60, 16 + 32 / 60],
    ['Sydney in December', [2026, 12, 21, { lat: -33.87, lon: 151.21 }, 11], 5 + 41 / 60, 20 + 5 / 60],
  ]) { const s = sunTimes(y, m, d, place, ahead); near(s.rise, rise, `${what}, sunrise`); near(s.set, set, `${what}, sunset`); }
});

test('the place comes from the setting or the time zone', (t) => {
  assert.deepEqual(parsePlace(' 31.78, 35.22 '), JERUSALEM);
  assert.deepEqual(parsePlace('-33.87,151.21'), { lat: -33.87, lon: 151.21 });
  for (const bad of [undefined, '', 'Jerusalem', '91,0', '0,181', '31.78']) assert.equal(parsePlace(bad), null, String(bad));

  const dir = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), file = path.join(dir, 'zone.tab'); t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(file, '# list\nIL\t+314650+0351326\tAsia/Jerusalem\nIN\t+2232+08822\tAsia/Kolkata\nUS\t+404251-0740023\tAmerica/New_York\tEastern\n');
  const il = zonePlace('Asia/Jerusalem', file), ny = zonePlace('America/New_York', file), old = zonePlace('Asia/Calcutta', file);
  near(il.lat, 31.78, 'lat'); near(il.lon, 35.22, 'lon'); near(ny.lon, -74.01, 'west is minus'); near(old.lon, 88.37, 'an old zone name');
  assert.equal(zonePlace('Mars/Base', file), null);
  assert.equal(zonePlace('Asia/Jerusalem', path.join(dir, 'nope')), null, 'no list on this computer');
});

test('the page draws the sky, before and after it knows the place', (t) => {
  const vars = {}, parts = {}, el = () => ({ style: {}, append() {} });          // just enough of a page
  const sky = { querySelector: (q) => (parts[q] ||= el()) }, theme = { '--sky-cycle': 'on', '--backdrop': 'none' };
  Object.assign(globalThis, {
    document: { documentElement: { style: { setProperty: (k, v) => { vars[k] = v; } }, toggleAttribute() {} }, getElementById: () => sky, createElement: el, addEventListener() {} },
    getComputedStyle: () => ({ getPropertyValue: (k) => theme[k] || '' }),
  });
  t.after(() => { delete globalThis.document; delete globalThis.getComputedStyle; });
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: new Date(2026, 11, 21, 17, 30) });
  setupSky();
  assert.equal(parts['.sun'].style.opacity, 1, 'the usual times: the sun is still up at 17:30');
  const ahead = -new Date().getTimezoneOffset() / 60;
  setPlace({ lat: 31.78, lon: ahead * 15 });                                    // (a place in the middle of the time zone this test runs in)
  assert.equal(parts['.sun'].style.opacity, 0, 'in December it is down by then'); assert.equal(parts['.moon'].style.opacity, 1);
  assert.notEqual(vars['--time-mix'], '0%');
  const full = parseFloat(vars['--time-mix']); theme['--sky-cycle'] = '50%'; setPlace({ lat: 31.78, lon: ahead * 15 });
  assert.ok(Math.abs(parseFloat(vars['--time-mix']) - full / 2) < .2, 'a theme can follow the clock more gently');
  theme['--sky-cycle'] = 'off'; setPlace(null);
  assert.equal(vars['--time-mix'], '0%'); assert.equal(sky.hidden, true, 'a theme can turn it off');
});
