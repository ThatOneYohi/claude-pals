// The sky follows the clock of your computer: sunrise, day, sunset, night, with a sun and a moon that cross it.
// By day it is exactly the theme's own sky. The rest of the day is mixed over it (see sky.css), so it works with every theme.

// hour, the colours mixed over the sky (top, middle, low), how much of them, how dark the ground is, how bright the stars are
const NIGHT = ['#0d1033', '#232a63', '#47457f'];
const TIMES = [
  [0, NIGHT, .94, .5, 1],
  [4.75, NIGHT, .94, .5, 1],
  [5.75, ['#3d4a94', '#b9809f', '#f7b79b'], .9, .25, .3],
  [6.5, ['#6f8fd0', '#f6b8a4', '#ffdfae'], .8, .08, 0],
  [8, ['#7fb4e8', '#ffd9b8', '#fff0cf'], 0, 0, 0],
  [16.5, ['#6f9fd8', '#ffc98f', '#ffe0a0'], 0, 0, 0],
  [18, ['#5a66ae', '#f58f6f', '#ffc56e'], .86, .12, 0],
  [19, ['#2b2f6b', '#7a4f8f', '#d9819a'], .92, .32, .35],
  [20.5, NIGHT, .94, .5, 1],
  [24, NIGHT, .94, .5, 1],
];
const SUNRISE = 5.75, SUNSET = 18.75;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const between = (a, b, f) => a + (b - a) * f;
const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(between(v, y[i], f))).join(' ')})`; };
// Where the sun or the moon stands: x and y in % of the window, or null when it is down.
function arc(f) { return f < 0 || f > 1 ? null : { x: 6 + 88 * f, y: 82 - 70 * Math.sin(Math.PI * f) ** 0.7 }; }

export function skyAt(hour) {                                                  // 0 to 24, like 18.5 for half past six in the evening
  const i = Math.max(1, TIMES.findIndex(([h]) => h > hour)), [h0, c0, a0, g0, s0] = TIMES[i - 1], [h1, c1, a1, g1, s1] = TIMES[i], f = (hour - h0) / (h1 - h0);
  return {
    colors: c0.map((c, k) => mix(c, c1[k], f)), amount: between(a0, a1, f), dim: between(g0, g1, f), stars: between(s0, s1, f),
    sun: arc((hour - SUNRISE) / (SUNSET - SUNRISE)), moon: arc(((hour - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE)),
  };
}

// A theme with its own picture, or with --sky-cycle: off, keeps its sky the same all day.
export function setupSky() {
  const root = document.documentElement, sky = document.getElementById('sky');
  const place = (el, at) => { el.style.opacity = at ? 1 : 0; if (at) { el.style.left = `${at.x}%`; el.style.top = `${at.y}%`; } };
  const update = () => {
    const theme = getComputedStyle(root), setting = (name) => theme.getPropertyValue(name).trim();
    const on = setting('--sky-cycle') !== 'off' && ['', 'none'].includes(setting('--backdrop'));
    const d = new Date(), now = skyAt(d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600);
    sky.hidden = !on;
    ['top', 'mid', 'low'].forEach((k, i) => root.style.setProperty(`--time-${k}`, now.colors[i]));
    root.style.setProperty('--time-mix', `${on ? (now.amount * 100).toFixed(1) : 0}%`);
    root.style.setProperty('--time-dim', on ? now.dim.toFixed(3) : 0);
    sky.querySelector('.stars').style.opacity = now.stars;
    place(sky.querySelector('.sun'), now.sun); place(sky.querySelector('.moon'), now.moon);
  };
  // the stars are sprinkled the same way every time
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sky.querySelector('.stars').append(...Array.from({ length: 70 }, () => {
    const s = document.createElement('i'), size = 1.5 + rnd() * 2.5;
    Object.assign(s.style, { left: `${rnd() * 100}%`, top: `${rnd() * 100}%`, width: `${size}px`, height: `${size}px`, animationDelay: `${-rnd() * 8}s` }); return s;
  }));
  update();
  setInterval(update, 20_000);
  document.addEventListener('visibilitychange', update);                       // (back from sleep: catch up right away)
  document.addEventListener('themechange', update);
}
