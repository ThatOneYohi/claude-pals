// The weather. It is made up: it changes by itself now and then, and nothing is looked up or sent anywhere.
// One canvas. A kind of weather is a few numbers; a scenery only lists what is different there.
import { world, sceneId, calm } from './worlds.js';
import { setGloom } from './sky.js';

// n: how many · vx, vy: speed · sway · size · c: colours · splash: on the ground · gloom: how grey the sky gets · bolt: lightning
export const AIR = {
  clear: { name: 'Clear' },
  rain: { name: 'Rain', n: 150, vx: -90, vy: 860, shape: 'line', size: [12, 22], c: ['#cfeaff', '#8cc6f2'], splash: true, gloom: .6 },
  storm: { name: 'Storm', n: 240, vx: -280, vy: 1080, shape: 'line', size: [16, 28], c: ['#cfeaff', '#8cc6f2'], splash: true, gloom: 1, bolt: '#fff6c9' },
  snow: { name: 'Snow', n: 130, vx: -18, vy: 62, sway: 26, shape: 'dot', size: [2, 5.5], c: ['#fff'], gloom: .35 },
  wind: { name: 'Windy', n: 34, vx: 430, vy: 46, sway: 60, shape: 'leaf', size: [6, 11], c: ['#7dd694', '#5cbf79', '#ffd04d'], gusts: 9, gloom: .08 },
};
export const LOCAL = {
  beach: { wind: { name: 'Sea breeze', c: ['#fff', '#d8f3ff', '#ffe066'] } },
  autumn: { wind: { name: 'Falling leaves', n: 60, c: ['#f2843d', '#d9532f', '#ffc53d'] } },
  night: { rain: { name: 'Glow rain', c: ['#3df5e6', '#ff4fd8', '#b9ff57'], gloom: 0 }, storm: { name: 'Light storm', c: ['#3df5e6', '#ff4fd8'], gloom: 0, bolt: '#8ffcf2' }, snow: { name: 'Spore fall', c: ['#3df5e6', '#ff4fd8', '#b9ff57', '#ffd95e'], gloom: 0 }, wind: { name: 'Swirl', c: ['#3df5e6', '#ff4fd8', '#b9ff57'] } },
  city: { wind: { name: 'Paper wind', shape: 'pix', c: ['#fff', '#ffc53d', '#5cc8ff'] } },
  space: { rain: { name: 'Meteors', n: 16, vx: -560, vy: 420, shape: 'comet', size: [60, 130], c: ['#ffd98a', '#7ff0ff', '#ff8fc0'], splash: false, gloom: 0 }, storm: { name: 'Meteor storm', n: 46, vx: -760, vy: 560, shape: 'comet', size: [70, 170], c: ['#ffd98a', '#ff8a3d', '#ff8fc0'], splash: false, gloom: 0, bolt: '' }, snow: { name: 'Stardust', vy: 26, c: ['#ffd98a', '#fff', '#7ff0ff'], gloom: 0 }, wind: { name: 'Solar wind', shape: 'pix', c: ['#ffd98a', '#fff3cf'], gloom: 0 } },
  lava: { rain: { name: 'Ember rain', n: 70, vx: -40, vy: 260, shape: 'pix', size: [4, 9], c: ['#ffc53d', '#ff8a3d', '#ff5a2e'], gloom: 0 }, storm: { name: 'Eruption', n: 170, vx: 60, vy: -420, sway: 40, shape: 'pix', size: [4, 13], c: ['#ffc53d', '#ff8a3d', '#ff5a2e'], splash: false, gloom: 0, bolt: '' }, snow: { name: 'Ash', c: ['#b9a3a8', '#7a6068'], gloom: .3 }, wind: { name: 'Hot wind', shape: 'pix', c: ['#ff8a3d', '#ffc53d'], gloom: 0 } },
  green: { rain: { name: 'Code rain', n: 54, vx: 0, vy: 230, shape: 'glyph', size: [16, 16], c: ['#39ff6a'], splash: false, gloom: 0 }, storm: { name: 'Overflow', n: 110, vx: 0, vy: 420, shape: 'glyph', size: [16, 16], c: ['#39ff6a', '#d8ff5c'], splash: false, gloom: 0, bolt: '#d8ff5c' }, snow: { name: 'Static', c: ['#39ff6a', '#8dffab'], gloom: 0 }, wind: { name: 'Data stream', shape: 'pix', vy: 0, sway: 0, c: ['#39ff6a', '#d8ff5c'], gloom: 0 } },
  morning: {}, blossom: { wind: { name: 'Petal wind', n: 80, c: ['#ff9dbf', '#ffc4da', '#fff'] } }, snow: { storm: { name: 'Blizzard', n: 300, vx: -420, vy: 230, shape: 'dot', size: [2, 6], c: ['#fff'], splash: false, gloom: .8, bolt: '' }, wind: { name: 'Snow drift', shape: 'dot', size: [2, 5], n: 90, c: ['#fff'] } },
  cave: { rain: { name: 'Dripping', n: 26, vx: 0, vy: 620, size: [8, 14], c: ['#8fe6ff', '#4fe3e6'], gloom: 0 }, storm: { name: 'Rumble', n: 80, vx: 0, vy: 560, shape: 'stone', size: [4, 11], c: ['#34467a', '#5673b8', '#4fe3e6'], gloom: 0, bolt: '' }, snow: { name: 'Crystal dust', vy: 30, c: ['#4fe3e6', '#c68bff', '#ff8fd0', '#8dffb8'], gloom: 0 }, wind: { name: 'Cave draft', shape: 'dot', size: [2, 4], c: ['#8fe6ff', '#c68bff'], gloom: 0 } },
};
for (const t of ['paper', 'ink', 'blueprint', 'copper']) { const c = [{ paper: '#8d9099', ink: '#8b919d', blueprint: '#c4d2f7', copper: '#d99a5f' }[t]]; LOCAL[t] = {
  rain: { name: 'Bit rain', n: 46, vx: 0, vy: 150, shape: 'glyph', tail: 1, size: [16, 16], c, splash: false, gloom: 0 }, storm: { name: 'Surge', n: 120, vx: 0, vy: 420, shape: 'glyph', tail: 2, size: [16, 16], c, splash: false, gloom: 0, bolt: c[0], thin: true },
  snow: { name: 'Dust', n: 70, size: [1.5, 2.6], c, gloom: 0 }, wind: { name: 'Flow', n: 0.5, gusts: 0, shape: 'dash', vx: 380, vy: 0, sway: 0, size: [20, 70], c, gloom: 0 } }; LOCAL[t].wind.n = 26; }
export const airOf = (id, scene) => ({ ...AIR[id], ...LOCAL[scene]?.[id] });

// What it is like at this moment. Worked out from the clock, so every tab agrees and a reload changes nothing.
// Most of the time it is clear, and bad weather is always followed by a clear sky.
const TURN = 20 * 60_000, KINDS = [['clear', 40], ['wind', 26], ['rain', 18], ['snow', 10], ['storm', 6]];
export function weatherAt(time, scene, south = false) {
  const turn = Math.floor(time / TURN); if (turn % 2) return 'clear';
  let x = Math.imul(turn ^ 0x9e3779b9, 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; x ^= x >>> 16;
  let left = (x >>> 0) % 100, kind = KINDS.find(([, share]) => (left -= share) < 0)[0];
  const month = (new Date(time).getMonth() + (south ? 6 : 0)) % 12;
  if (kind === 'snow' && !LOCAL[scene]?.snow && scene !== 'snow' && month > 2 && month < 10) kind = 'rain';   // (real snow is for the winter)
  return kind;
}

const rand = (a, b) => a + Math.random() * (b - a);
let cv, cx, weather = 'clear', on = true, picked = null, south = false, drops = [], splashes = [], bolt = null, air = AIR.clear, airTime = 0, airLoop = 0;
const drop = (first) => {
  const up = air.vy < 0, w = innerWidth, h = innerHeight, flat = air.vx > 300, y = first || flat ? rand(-20, h * (flat ? .75 : 1)) : up ? h - 290 : rand(-80, -10), b = { x: first ? rand(-100, w + 200) : flat ? rand(-160, -20) : rand(-50, w + Math.max(0, -air.vx) * h / Math.max(60, Math.abs(air.vy))), y, z: rand(.6, 1), s: rand(...air.size), c: air.c[Math.floor(Math.random() * air.c.length)], p: rand(0, 6.3), end: h - rand(130, 300) }; if (air.shape === 'glyph') b.x = Math.round(b.x / 22) * 22; return b; };

export function setWeather(id) {                                               // null: the one of this moment
  picked = id; const next = !on ? 'clear' : id || weatherAt(Date.now(), sceneId(), south), bow = document.getElementById('bow'), wet = ['rain', 'storm'].includes(weather);
  bow.classList.toggle('on', next === 'clear' && (wet || bow.classList.contains('on')) && document.querySelector('#sky:not([hidden]) > .sun')?.style.opacity > 0);   // the sun after the rain
  weather = next; air = airOf(next, sceneId()); splashes = []; bolt = null; drops = Array.from({ length: Math.round((air.n || 0) * Math.max(.25, Math.min(1, innerWidth * innerHeight / 1e6))) }, () => drop(true));   // (less of it on a small screen, so it looks just as thick)
  document.documentElement.dataset.weather = next; setGloom(air.gloom || 0);
  cancelAnimationFrame(airLoop); cx.clearRect(0, 0, innerWidth, innerHeight); airTime = performance.now();
  if (air.n) { if (calm.matches) airFrame(airTime); else airLoop = requestAnimationFrame(airTick); }   // reduced motion: a still picture of it
}
export function weatherOn(want) { if (want === on) return; on = want; setWeather(picked); }
export const placeWeather = (place) => { south = place?.lat < 0; };
function size() { const d = Math.min(devicePixelRatio, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); if (calm.matches && air.n) airFrame(airTime); }
export function setupWeather() {
  cv = document.getElementById('air'); cx = cv.getContext('2d'); size(); addEventListener('resize', size);
  setWeather(null);
  document.addEventListener('worldchange', () => setWeather(picked));          // the same weather, as it looks over there
  setInterval(() => { if (!picked && on && weatherAt(Date.now(), sceneId(), south) !== weather) setWeather(null); }, 15_000);
}

function airTick(t) { airLoop = requestAnimationFrame(airTick); if (!document.hidden) airFrame(t); }
function airFrame(t) {
  const dt = Math.min(.05, (t - airTime) / 1000), W = innerWidth, H = innerHeight, retro = world().id === 'robot', snap = (v) => (retro ? Math.round(v / 4) * 4 : v); airTime = t; cx.clearRect(0, 0, W, H); cx.lineCap = retro ? 'butt' : 'round';
  drops.forEach((b, i) => {
    b.x += (air.vx * b.z + (air.sway ? Math.sin(t / 900 + b.p) * air.sway : 0)) * dt; b.y += (air.vy * b.z + (air.gusts ? Math.cos(t / 500 + b.p) * 40 : 0)) * dt;
    const low = air.splash && b.y > b.end;
    if (low) splashes.push({ x: b.x, y: b.end, t: 0, c: b.c });
    if (low || b.y > H + 60 || (air.vy < 0 && b.y < -40) || b.x < -260 || (air.vx > 0 && b.x > W + 200)) { drops[i] = drop(false); return; }
    cx.globalAlpha = .35 + b.z * .6; cx.fillStyle = cx.strokeStyle = b.c; const x = snap(b.x), y = snap(b.y), s = b.s * b.z;
    if (air.shape === 'line') { const l = Math.hypot(air.vx, air.vy); if (retro) { cx.fillRect(x, y, 4, Math.round(s / 4) * 4); } else { cx.lineWidth = 2.4 * b.z; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - air.vx / l * s, y - air.vy / l * s); cx.stroke(); } }
    else if (air.shape === 'comet') { const l = Math.hypot(air.vx, air.vy), n = Math.floor(s / 9); for (let k = 0; k < n; k++) { cx.globalAlpha = (1 - k / n) * .9; const q = k < 2 ? 8 : 4; cx.fillRect(snap(b.x - air.vx / l * k * 9), snap(b.y - air.vy / l * k * 9), q, q); } }
    else if (air.shape === 'glyph') { cx.font = '700 16px ui-monospace, Menlo, monospace'; const tail = air.tail || 7; for (let k = 0; k < tail; k++) { cx.globalAlpha = (1 - k / tail) * .8 * b.z; cx.fillText((i * 7 + k * 3 + Math.floor(b.y / 60)) % 3 ? '0' : '1', x, y - k * 18); } }
    else if (air.shape === 'pix' || (retro && air.shape === 'dot')) { const q = Math.max(4, Math.round(s / 4) * 4); cx.fillRect(x, y, q, q); }
    else if (air.shape === 'dash') { cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - s, y); cx.stroke(); }
    else if (air.shape === 'dot') { cx.beginPath(); cx.arc(x, y, s, 0, 6.3); cx.fill(); }
    else { cx.save(); cx.translate(x, y); cx.rotate(t / 400 + b.p); cx.beginPath(); if (air.shape === 'stone') { cx.moveTo(-s, 0); cx.lineTo(-s * .3, -s); cx.lineTo(s, -s * .4); cx.lineTo(s * .6, s * .8); } else { cx.moveTo(-s, 0); cx.quadraticCurveTo(0, -s * .9, s, 0); cx.quadraticCurveTo(0, s * .9, -s, 0); } cx.fill(); cx.restore(); }
  });
  if (air.gusts) { cx.strokeStyle = '#fff'; cx.lineWidth = retro ? 4 : 3; for (let i = 0; i < air.gusts; i++) { const f = (t / 2600 + i * .37) % 1, x = snap(f * (W + 500) - 250), y = snap(110 + (i * 157) % (H * .55)), l = 90 + (i * 53) % 110; cx.globalAlpha = Math.sin(f * Math.PI) * .5; if (retro) { cx.fillStyle = '#fff'; cx.fillRect(x, y, snap(l), 4); continue; } cx.beginPath(); cx.moveTo(x - l, y); cx.bezierCurveTo(x - l * .5, y - 14, x, y + 12, x + l * .3, y - 4); if (i % 3 === 0) cx.arc(x + l * .3, y - 16, 12, 1.6, -2.6, true); cx.stroke(); } }
  splashes = splashes.filter((p) => (p.t += dt) < .32); for (const p of splashes) { cx.globalAlpha = 1 - p.t / .32; cx.strokeStyle = cx.fillStyle = p.c; if (retro) { const k = snap(p.t * 50); cx.fillRect(snap(p.x) - k - 4, snap(p.y) - 4, 4, 4); cx.fillRect(snap(p.x) + k + 4, snap(p.y) - 4, 4, 4); } else { cx.lineWidth = 1.8; cx.beginPath(); cx.ellipse(p.x, p.y, 3 + p.t * 34, 1.4 + p.t * 11, 0, 0, 6.3); cx.stroke(); } }
  // lightning: one soft flash every now and then, never a strobe
  if (air.bolt && !calm.matches) {
    if (!bolt || t - bolt.t > bolt.wait) { let x = rand(W * .25, W * .9), y = 0; const pts = [[x, y]]; while (y < H * .6) { x += rand(-46, 46); y += rand(28, 62); pts.push([snap(x), snap(y)]); } bolt = { t: bolt ? t : t - 5000, wait: rand(6000, 10000), pts }; }
    const age = (t - bolt.t) / 520; if (age < 1) { if (!air.thin) { cx.globalAlpha = (1 - age) * .16; cx.fillStyle = air.bolt; cx.fillRect(0, 0, W, H); } cx.globalAlpha = 1 - age; cx.strokeStyle = air.bolt; cx.lineWidth = air.thin ? 2 : retro ? 8 : 5; cx.lineJoin = retro ? 'miter' : 'round'; cx.beginPath(); bolt.pts.forEach(([a, b], i) => (i ? retro ? (cx.lineTo(a, bolt.pts[i - 1][1]), cx.lineTo(a, b)) : cx.lineTo(a, b) : cx.moveTo(a, b))); cx.stroke(); }
  }
  cx.globalAlpha = 1;
}
