import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLDS as THEMES } from '../themes.mjs';
import { FACE, SPECIES, speciesOf } from '../public/face.js';
import { SHOPS, YARD_HATS, cleanGear, itemFits, itemKnown, itemOf, worldPrice, THEME_PRICE } from '../public/items.js';
import { KIND_NAMES, kindOf } from '../public/kinds.js';
import { EGGS, EGG_CHANCE, rollEgg } from '../public/eggs.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// just enough of a page to load the drawings
Object.assign(globalThis, { document: { documentElement: { dataset: {} }, getElementById: () => ({}), createElement: () => ({ setAttribute() {} }), addEventListener() {} }, matchMedia: () => ({ matches: false }) });
const { LOOKS, lookNumber, lookOf, petSVG } = await import('../public/pet.js'), { WORLDS } = await import('../public/worlds.js'), { AIR, LOCAL, airOf, weatherAt } = await import('../public/weather.js');

test('every world is complete', async () => {
  assert.deepEqual(WORLDS.map((w) => w.id).sort(), Object.keys(THEMES).sort());
  for (const w of WORLDS) {
    for (const k of ['name', 'about', 'sky', 'ground', 'shop', 'hand']) assert.ok(typeof w[k] === 'string' && w[k], `${w.id}: ${k}`);
    for (const k of ['build', 'house', 'place', 'sign', 'trip']) assert.equal(typeof w[k], 'function', `${w.id}: ${k}`);
    assert.match(w.mail, /var\(--accent\)/, `${w.id}: a mailbox in the colours of the theme`);
    for (const k of ['away', 'give', 'booked', 'back']) assert.ok(w.words[k], `${w.id}: words.${k}`);
    assert.equal(w.theme, THEMES[w.id].theme); assert.equal(w.scene, THEMES[w.id].scene);
    assert.ok(w.meetup.icon && w.meetup.back.length >= 3 && w.meetup.signs.length >= 4 && w.meetup.signs.every((l) => l.length <= 26), `${w.id}: where pals go during an update`);
    assert.ok(w.gone.any.length >= 5 && Object.values(w.gone).flat().every((l) => l.length <= 26), `${w.id}: short lines for the sign`);
    for (const cls of ['house-svg']) assert.match(w.house({ species: 'cat', dress: '#fff' }, w.kind?.(0)), new RegExp(cls));
    assert.ok(!/NaN|undefined/.test(w.place(300, 432, 0) + w.sign(1) + w.shop + w.hand), `${w.id}: a drawing has a hole in it`);
    assert.ok(SHOPS[w.id].slots.length >= 4, `${w.id}: its own shop`);
  }
  const page = await readFile(path.join(root, 'public/index.html'), 'utf8');
  for (const w of WORLDS) assert.match(page, new RegExp(`href="${w.id}\\.css"`));
});

test('no shelf in a shop has the name of a section', () => {
  for (const [w, shop] of Object.entries(SHOPS)) { const names = shop.slots.map((s) => s.name); assert.equal(new Set(names).size, names.length, w); assert.ok(!names.some((n) => /^(tools|themes)$/i.test(n)), w); }
});

test('everything in the shops can be bought and worn', () => {
  for (const [w, shop] of Object.entries(SHOPS)) for (const s of shop.slots) {
    assert.equal(new Set(s.items.map(([id]) => id)).size, s.items.length, `${w}/${s.id}: every id once`);
    assert.ok(s.at || s.color, `${w}/${s.id}: where it hangs`);
    for (const [id, name, price, draw] of s.items) {
      assert.ok(name && price > 0 && typeof draw === 'string' && !/NaN|undefined/.test(draw), `${w}/${s.id}/${id}`);
      assert.ok(itemKnown(`${w}:${s.id}:${id}`)); assert.equal(cleanGear({ [w]: { [s.id]: id } })[w][s.id], id);
    }
  }
  assert.deepEqual(cleanGear({ robot: { top: 'crown of nothing', led: 'pink' }, moon: { top: 'x' } }), { robot: { led: 'pink' } });
  assert.deepEqual(cleanGear(null), {});
  for (const bad of ['', 'robot', 'robot:top', 'robot:top:nope', 'robot:top:siren:x', '__proto__:a:b']) assert.equal(itemKnown(bad), false, bad);
  assert.equal(YARD_HATS.length, 9); assert.equal(itemOf('constructor', 'top', 'x'), null);
});

test('every kind of pal has things of its own in every world, and nobody else can wear them', () => {
  for (const w of WORLDS) {
    const kinds = [...new Set(LOOKS.map((_, n) => kindOf(w.id, n)))]; assert.deepEqual(kinds.sort(), Object.keys(KIND_NAMES[w.id]).sort());
    for (const k of kinds) assert.ok(SHOPS[w.id].slots.flatMap((s) => s.items).filter((i) => i[4] === k).length >= 2, `${w.id}: ${k}`);
    LOOKS.forEach((l, n) => { if (['yard', 'robot'].includes(w.id)) assert.equal(kindOf(w.id, n), l.species); if (w.id === 'trail') assert.equal(kindOf('trail', n), w.kind(n)); });
  }
  assert.ok(itemFits('trail', 'top', 'sugar', 0)); assert.ok(!itemFits('trail', 'top', 'sugar', 1)); assert.ok(itemFits('trail', 'top', 'acorn', 1)); assert.ok(itemFits('yard', 'hat', 'bow', 3));
});

test('the easter eggs always have the same name with the same look', () => {
  assert.deepEqual(EGGS.map((e) => e.name), ['Cat', 'Chuchi', 'Patryk']); assert.deepEqual(EGGS.map((e) => e.species), ['cat', 'cat', 'bunny']);
  for (const e of EGGS) {
    assert.equal(lookOf(e.palette), e); assert.ok(!LOOKS.includes(e)); assert.equal(speciesOf(e.palette), e.species); assert.equal(kindOf('yard', e.palette), e.species);
    assert.equal(lookNumber(e), e.palette % LOOKS.length); assert.equal(!!LOOKS[lookNumber(e)].boy, !!e.boy, 'the server and the page agree on boy or girl');
    for (const w of WORLDS) if (w.kind) assert.equal(w.kind(lookNumber(e)), kindOf(w.id, e.palette));
  }
  LOOKS.forEach((l, n) => { assert.equal(lookOf(n), l); assert.equal(lookNumber(l), n); });
  const [cat, chuchi, patryk] = EGGS, dice = (...rolls) => () => rolls.shift();
  assert.equal(rollEgg([], dice(EGG_CHANCE)), null, 'mostly an ordinary pal');
  assert.equal(rollEgg([], dice(0, 0)), cat); assert.equal(rollEgg([], dice(0, .99)), patryk);
  assert.equal(rollEgg([cat], dice(0, 0)), chuchi, 'never the same one twice'); assert.equal(rollEgg(EGGS, dice(0, 0)), null);
});

test('every tool comes for every pal, for each kind of pal and for the worlds that sell tools', () => {
  for (const kind of ['laptop', 'book', 'glass', 'hammer', 'flash']) {
    for (const sp of SPECIES) assert.ok(FACE[kind].some((i) => i.species === sp), `${kind}: one for a ${sp}`);
    for (const i of FACE[kind]) assert.match(petSVG(LOOKS.find((l) => !i.species || l.species === i.species)), new RegExp(`class="fv \\w+-${i.id}"`), `${kind}/${i.id} is drawn`);
    for (const w of ['robot', 'trail']) assert.ok(SHOPS[w].slots.find((s) => s.id === (kind === 'laptop' ? 'gadget' : kind)).items.length >= 3, `${w}: ${kind}`);
  }
});

test('the weather is mostly clear, never bad twice in a row, and every scenery has its own', () => {
  const count = {}, step = 20 * 60_000; let last = 'clear';
  for (let i = 0; i < 6000; i++) { const w = weatherAt(1.79e12 + i * step, 'meadow'); assert.ok(w in AIR); assert.ok(w === 'clear' || last === 'clear'); last = w; count[w] = (count[w] || 0) + 1; }
  assert.ok(count.clear / 6000 > .6, 'mostly clear'); for (const w of Object.keys(AIR)) assert.ok(count[w], `${w} happens`);
  assert.equal(weatherAt(1.79e12, 'cave'), weatherAt(1.79e12 + 1000, 'cave'), 'every tab agrees');
  for (const scene of Object.keys(LOCAL)) for (const id of ['rain', 'storm', 'snow', 'wind']) { const a = airOf(id, scene); assert.ok(a.name && a.n > 0 && a.size.length === 2 && a.c.length, `${scene}: ${id}`); }
});

// a server with its own folder, that can be stopped and started again
async function app(t, state) {
  const home = await mkdtemp(path.join(os.tmpdir(), 'pals-test-')), port = 20_000 + Math.floor(Math.random() * 20_000), url = `http://localhost:${port}`;
  const start = async () => {
    const s = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PALS_HOME: home, PORT: String(port), PET_TOKEN: 'test', CLAUDE_BIN: '/no/claude/in/tests' } });
    await new Promise((ok, no) => { s.stdout.on('data', (d) => String(d).includes('Open:') && ok()); s.once('exit', () => no(new Error('server stopped'))); }); return s;
  };
  const stop = (s) => new Promise((r) => { if (s.exitCode !== null) return r(); s.once('exit', r); s.kill(); });
  if (state) await writeFile(path.join(home, 'state.json'), JSON.stringify(state(home)));
  const run = { server: await start() }; t.after(async () => { await stop(run.server); await rm(home, { recursive: true, force: true }); });
  const post = (p, body) => fetch(`${url}${p}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pet-token': 'test' }, body: JSON.stringify(body) });
  const hello = async () => { const c = new AbortController(), r = await fetch(`${url}/events?t=test`, { signal: c.signal }); let buf = ''; for await (const x of r.body) { buf += Buffer.from(x); if (buf.includes('\n\n')) break; } c.abort(); return JSON.parse(buf.slice(6, buf.indexOf('\n\n'))); };
  return { post, hello, restart: async () => { await new Promise((r) => setTimeout(r, 700)); await stop(run.server); run.server = await start(); } };
}

test('what a pal wears and what you bought is kept', { timeout: 40_000 }, async (t) => {
  const { post, hello, restart } = await app(t, (home) => ({ version: 1, save: { xp: 0, coins: 5, owned: ['none', 'chef'], gear: ['robot:top:siren', 'robot:top:fake'] }, theme: 'lava', looks: { trail: 'cave' }, worlds: ['robot', 'trail', 'mars'], themes: ['lava', 'cave'], weather: false, pets: [{ id: 'p1', name: 'Mochi', cwd: home, palette: 0, hat: 'chef', gear: { bin: { led: 'blue' } } }] }));
  let h = await hello();
  assert.deepEqual(h.worlds, ['robot', 'trail']); assert.equal(h.price, 200);
  assert.deepEqual(h.save.gear, ['robot:top:siren']); assert.deepEqual(h.pets[0].gear, { bin: { led: 'blue' } }); assert.equal(h.pets[0].hat, 'chef');
  assert.equal(h.look.theme, 'lava'); assert.equal(h.look.weather, false);
  assert.equal((await post('/api/gear', { petId: 'p1', world: 'robot', slot: 'top', id: 'siren' })).status, 200);
  assert.equal((await post('/api/gear', { petId: 'p1', world: 'bin', slot: 'led', id: null })).status, 200);
  for (const bad of [{ world: 'robot', slot: 'top', id: 'nope' }, { world: 'moon', slot: 'top', id: null }, { world: 'yard', slot: 'hat', id: 'chef' }, { world: '__proto__', slot: 'x', id: 'y' }]) assert.equal((await post('/api/gear', { petId: 'p1', ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await post('/api/gear', { petId: 'p1', world: 'robot', slot: 'top', id: 'bone8' })).status, 400, 'only for dog-bots');
  assert.equal((await post('/api/gear', { petId: 'who', world: 'robot', slot: 'top', id: 'siren' })).status, 404);
  assert.equal((await post('/api/prefs', { world: 'trail' })).status, 200);
  await restart();
  h = await hello(); assert.equal(h.look.theme, 'cave', 'the theme you had there last'); assert.deepEqual(h.pets[0].gear, { robot: { top: 'siren' } });
});

test('the first world is free, and every next one costs more', { timeout: 40_000 }, async (t) => {
  assert.deepEqual([0, 1, 2, 3].map(worldPrice), [0, 100, 200, 400]);
  const { post, hello, restart } = await app(t), get = async (id) => (await post('/api/world', { id })).status;
  let h = await hello(); assert.deepEqual(h.worlds, []); assert.equal(h.price, 0); assert.equal(h.look.theme, 'meadow');
  assert.equal((await post('/api/prefs', { world: 'bin' })).status, 403, 'no travelling before you have it');
  assert.equal(await get('bin'), 200); h = await hello(); assert.equal(h.look.theme, 'paper'); assert.equal(h.price, 100);
  assert.equal(await get('bin'), 409); assert.equal(await get('robot'), 402); assert.equal(await get('moon'), 404); assert.equal(await get('constructor'), 404);
  assert.equal((await post('/api/prefs', { theme: 'city' })).status, 403); assert.equal((await post('/api/prefs', { world: 'yard' })).status, 403, 'the Yard is a world like the others');
  await post('/api/save', { save: { coins: 350 } });
  assert.equal(await get('robot'), 200); assert.equal((await hello()).save.coins, 250); assert.equal(await get('trail'), 200); assert.equal((await hello()).save.coins, 50);
  assert.equal(await get('yard'), 402); await restart();
  h = await hello(); assert.deepEqual([...h.worlds].sort(), ['bin', 'robot', 'trail']); assert.equal(h.price, 400); assert.equal(h.look.theme, 'islands');
});

test('whoever was here before there were worlds keeps the Yard', { timeout: 40_000 }, async (t) => {
  const { hello } = await app(t, () => ({ version: 1, theme: 'night', pets: [] })), h = await hello();
  assert.deepEqual(h.worlds, ['yard']); assert.equal(h.look.theme, 'night'); assert.equal(h.price, 100);
  assert.ok(h.look.themes.filter((x) => x.world === 'yard').every((x) => x.price === 0), 'and the themes there were');
});

test('a world comes with one theme, and the shop sells the others', { timeout: 40_000 }, async (t) => {
  const { post, hello, restart } = await app(t), get = async (id) => (await post('/api/theme', { id })).status, wear = async (theme) => (await post('/api/prefs', { theme })).status;
  await post('/api/world', { id: 'yard' }); const price = async (id) => (await hello()).look.themes.find((x) => x.id === id).price;
  assert.equal(await price('meadow'), 0); assert.equal(await price('night'), THEME_PRICE); assert.equal(await wear('night'), 403); assert.equal(await get('night'), 402);
  await post('/api/save', { save: { coins: THEME_PRICE + 5 } });
  assert.equal(await get('lava'), 403, 'not without its world'); assert.equal(await get('nope'), 404); assert.equal(await get(null), 404); assert.equal(await get('meadow'), 409);
  assert.equal(await get('night'), 200); assert.equal(await get('night'), 409); await restart();
  const h = await hello(); assert.equal(h.look.theme, 'night'); assert.equal(h.save.coins, 5); assert.equal(await price('night'), 0); assert.equal(await price('beach'), THEME_PRICE);
});
