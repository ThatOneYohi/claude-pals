// The Claude Code line in the settings: which version, is there a newer one, and updating it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createClaude, newer } from '../claude.mjs';

test('newer means newer', () => {
  for (const [a, b, yes] of [['2.1.360', '2.1.358', true], ['2.1.358', '2.1.358', false], ['2.1.9', '2.1.10', false], ['3.0.0', '2.9.9', true], ['2.1.352', '2.1.358', false], ['', '2.1.1', false], ['<html>', '2.1.1', false], ['2.1.1', '', false]]) assert.equal(newer(a, b), yes, `${a} > ${b}`);
});

// A Claude Code that updates itself like the real one: a new file next to the old one, and a link that moves
function install(t, { stuck = false } = {}) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-claude-')), dir = path.join(home, 'claude', 'versions'), bin = path.join(home, 'claude-link'), next = path.join(dir, '2.1.360');
  t.after(() => rmSync(home, { recursive: true, force: true })); mkdirSync(dir, { recursive: true });
  const code = (v) => `#!${process.execPath}
const fs = require('fs'), bin = ${JSON.stringify(bin)}, next = ${JSON.stringify(next)};
if (process.argv[2] === '--version') console.log('${v} (Claude Code)');
else if (${stuck}) console.log('Updates are disabled');
else { fs.copyFileSync(next + '.new', next); fs.chmodSync(next, 0o755); fs.unlinkSync(bin); fs.symlinkSync(next, bin); console.log('Successfully updated from 2.1.358 to version 2.1.360'); }
`;
  writeFileSync(path.join(dir, '2.1.358'), code('2.1.358'), { mode: 0o755 }); writeFileSync(`${next}.new`, code('2.1.360')); symlinkSync(path.join(dir, '2.1.358'), bin);
  return { bin, old: path.join(dir, '2.1.358') };
}
const unix = { skip: process.platform === 'win32' };

test('a new version is noticed, and one press gets it', unix, async (t) => {
  const { bin, old } = install(t), before = readFileSync(old, 'utf8'); let told = 0, asked = 0;
  const c = createClaude({ bin, onChange: () => told++, ask: async () => { asked++; return '2.1.360\n'; } });
  await c.look(); assert.deepEqual(c.info(), { version: '2.1.358', newest: '2.1.360', updating: false }); assert.equal(told, 1);
  await c.look(); assert.equal(asked, 1, 'not asked again right away'); assert.equal(told, 1);
  assert.equal(c.safe(), true, 'a pal that is working keeps its own file');
  const going = c.update(); assert.equal(c.info().updating, true); await assert.rejects(c.update(), /Already/);
  assert.deepEqual(await going, { version: '2.1.360' }); assert.deepEqual(c.info(), { version: '2.1.360', newest: '', updating: false });
  assert.equal(readFileSync(old, 'utf8'), before);
});

test('it says so when it did not work, and stays quiet when you turned the check off', unix, async (t) => {
  const { bin } = install(t, { stuck: true }), c = createClaude({ bin, ask: async () => '2.1.360' });
  await c.look(); await assert.rejects(c.update(), /Updates are disabled/); assert.equal(c.info().updating, false); assert.equal(c.info().newest, '2.1.360');
  const quiet = createClaude({ bin, enabled: false, ask: () => assert.fail('asked anyway') }); await quiet.look(); assert.deepEqual(quiet.info(), { version: '2.1.358', newest: '', updating: false });
  const offline = createClaude({ bin, ask: async () => { throw new Error('offline'); } }); await offline.look(); assert.equal(offline.info().newest, '');
  const none = createClaude({ bin: '/nowhere/claude', ask: async () => '2.1.360' }); await none.look(); assert.equal(none.info().version, ''); assert.equal(none.safe(), false);
});
