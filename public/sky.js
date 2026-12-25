// The sky follows the clock of your computer and the season: sunrise, day, sunset, night, with a sun and a moon that cross it.
// By day it is exactly the theme's own sky. The rest of the day is mixed over it (see sky.css), so it works with every theme.

// hours before (-) or after sunrise or sunset, the colours mixed over the sky (top, middle, low), how much of them,
// how dark the ground is, how bright the stars are
const NIGHT = [['#0d1033', '#232a63', '#47457f'], .94, .5, 1];
const MORNING = [
  [-1, ...NIGHT],
  [0, ['#3d4a94', '#b9809f', '#f7b79b'], .9, .25, .3],
  [.75, ['#6f8fd0', '#f6b8a4', '#ffdfae'], .8, .08, 0],
  [2.25, ['#7fb4e8', '#ffd9b8', '#fff0cf'], 0, 0, 0],
];
const EVENING = [
  [-2.25, ['#6f9fd8', '#ffc98f', '#ffe0a0'], 0, 0, 0],
  [-.75, ['#5a66ae', '#f58f6f', '#ffc56e'], .86, .12, 0],
  [.25, ['#2b2f6b', '#7a4f8f', '#d9819a'], .92, .32, .35],
  [1.75, ...NIGHT],
];
const USUAL = { rise: 5.75, set: 18.75 };                                      // when we don't know where you are

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const between = (a, b, f) => a + (b - a) * f;
const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(between(v, y[i], f))).join(' ')})`; };
const wrap = (h) => ((h % 24) + 24) % 24;
// Where the sun or the moon stands: x and y in % of the window, or null when it is down.
function arc(f) { return f < 0 || f > 1 ? null : { x: 6 + 88 * f, y: 70 - 58 * Math.sin(Math.PI * f) ** 0.7 }; }

// Sunrise and sunset on this day, in hours on a clock that is `ahead` hours ahead of UTC (the usual formula, good to a minute or two).
// Close to the poles the sun can stay up or down all day: then the day is made 23.5 or 0.5 hours long.
export function sunTimes(year, month, day, { lat, lon }, ahead) {              // month: 1 to 12
  const n = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 864e5, g = (2 * Math.PI / 365) * n, rad = Math.PI / 180;
  const late = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const c = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(tilt)) - Math.tan(lat * rad) * Math.tan(tilt);
  const half = Math.max(.25, Math.min(11.75, Math.acos(Math.max(-1, Math.min(1, c))) / rad / 15)), noon = 12 - lon / 15 - late / 60 + ahead;
  return { rise: noon - half, set: noon + half };
}

export function skyAt(hour, { rise, set } = USUAL) {                           // 0 to 24, like 18.5 for half past six in the evening
  const noon = (rise + set) / 2, half = (set - rise) / 2, at = wrap(hour - noon + 12) - 12;   // counted from the middle of the day
  const k = Math.min(1, half / 2.3, (12 - half) / 1.8);                         // very short days and nights have a quicker dawn and dusk
  const times = [[-12, ...NIGHT], ...MORNING.map(([h, ...r]) => [-half + h * k, ...r]), ...EVENING.map(([h, ...r]) => [half + h * k, ...r]), [12, ...NIGHT]];
  const i = times.findIndex(([h]) => h > at), [h0, c0, a0, g0, s0] = times[i - 1], [h1, c1, a1, g1, s1] = times[i], f = (at - h0) / (h1 - h0);
  return {
    colors: c0.map((c, n) => mix(c, c1[n], f)), amount: between(a0, a1, f), dim: between(g0, g1, f), stars: between(s0, s1, f),
    sun: arc((at + half) / (2 * half)), moon: arc(wrap(at - half) / (24 - 2 * half)),
  };
}

let place = null, update = () => {};
let gloom = 0;
export function setPlace(p) { place = p || null; update(); }                   // { lat, lon } from the server
export function setGloom(g) { gloom = g; update(); }                           // clouds in front of the sky, 0 to 1 (weather.js)

// A theme with its own picture, or with --sky-cycle: off, keeps its sky the same all day. --sky-cycle: 60% follows the clock, but more gently.
export function setupSky() {
  const root = document.documentElement, sky = document.getElementById('sky');
  const put = (el, at) => { el.style.opacity = at ? 1 - gloom * .85 : 0; if (at) { el.style.left = `${at.x}%`; el.style.top = `${at.y}%`; } };
  update = () => {
    const theme = getComputedStyle(root), setting = (name) => theme.getPropertyValue(name).trim();
    const picture = !['', 'none'].includes(setting('--backdrop')), cycle = setting('--sky-cycle'), on = cycle !== 'off' && !picture;
    const k = on ? (/^[\d.]+%$/.test(cycle) ? Math.min(1, parseFloat(cycle) / 100) : 1) : 0;
    const d = new Date(), times = place ? sunTimes(d.getFullYear(), d.getMonth() + 1, d.getDate(), place, -d.getTimezoneOffset() / 60) : undefined;
    const now = skyAt(d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, times);
    sky.hidden = !on;
    ['top', 'mid', 'low'].forEach((k, i) => root.style.setProperty(`--time-${k}`, now.colors[i]));
    root.style.setProperty('--time-mix', `${k ? (now.amount * k * 100).toFixed(1) : 0}%`);
    const dim = now.dim * k + gloom * (k ? .16 : .1);
    root.style.setProperty('--time-dim', dim ? dim.toFixed(3) : 0);
    root.style.setProperty('--gloom', `${picture ? 0 : Math.round(gloom * (k === 1 ? 62 : 24))}%`);
    root.style.setProperty('--starry', on ? now.stars * (1 - gloom) : 0);                // (fireflies come out with the stars)
    root.toggleAttribute('data-shade', dim > .01); root.toggleAttribute('data-dark', k === 1 && now.dim > .11); root.toggleAttribute('data-picture', picture);
    put(sky.querySelector('.sun'), now.sun); put(sky.querySelector('.moon'), now.moon);
  };
  // the stars are sprinkled the same way every time
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sky.querySelector('.stars').append(...Array.from({ length: 70 }, () => {
    const s = document.createElement('i'), size = 1.5 + rnd() * 2.5;
    Object.assign(s.style, { left: `${rnd() * 100}%`, top: `${rnd() * 100}%`, width: `${size}px`, height: `${size}px`, animationDelay: `${-rnd() * 8}s` }); return s;
  }));
  update();
  setInterval(() => update(), 20_000);
  document.addEventListener('visibilitychange', () => update());                 // (back from sleep: catch up right away)
  document.addEventListener('themechange', () => update());
}
