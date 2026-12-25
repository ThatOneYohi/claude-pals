// Small helpers for drawing with SVG text: everything in the worlds (pals, houses, shops, scenery) is made of these.
// Nothing here needs a page until it is called, so the server can load the shop's items too.

export const K = '#0b1030', B = '#1f3f45';                                     // the outlines in the Arcade and on the Trail
// a rectangle with stepped corners, and little pictures made of squares
export const px = (x, y, w, h, s) => `M${x + s} ${y}H${x + w - s}V${y + s}H${x + w}V${y + h - s}H${x + w - s}V${y + h}H${x + s}V${y + h - s}H${x}V${y + s}H${x + s}Z`;
export const bits = (rows, cx, y, s, cls = 'led') => { const w = rows[0].length, x = cx - w * s / 2; return rows.map((r, j) => [...r].map((c, i) => c === 'X' ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s + .3}" height="${s + .3}" class="${cls}"/>` : '').join('')).join(''); };
export const two = (rows, y, s = 6) => bits(rows, 74, y, s) + bits(rows, 126, y, s);
export const mirror = (g) => `${g}<g transform="translate(200 0) scale(-1 1)">${g}</g>`;
export function mirrorAt(x, g) { return `${g}<g transform="translate(${2 * x} 0) scale(-1 1)">${g}</g>`; }
export const INKS = { R: '#ff5d73', B: '#5cc8ff', Y: '#ffc53d', G: '#4fd17a', W: '#eef4ff', S: '#a9bddb', D: '#46568f', P: '#ff8fc0', O: '#e58a4e', C: '#7ff0ff', K: '#0b1030' };
// pixel art with its own dark outline; it stands on `bottom`
export const pic = (rows, cx, bottom, s) => { const x0 = cx - rows[0].length * s / 2, y0 = bottom - rows.length * s, cells = rows.flatMap((r, j) => [...r].map((c, i) => [c, x0 + i * s, y0 + j * s])).filter(([c]) => c !== '.'); return cells.map(([, x, y]) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="${s + 7}" height="${s + 7}" fill="${K}"/>`).join('') + cells.map(([c, x, y]) => `<rect x="${x}" y="${y}" width="${s + .4}" height="${s + .4}" fill="${INKS[c]}"/>`).join(''); };
export const E = '#3a2a3c';
export const ln = (d, c, w) => `<path d="${d}" fill="none" stroke="${E}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const soft = (g) => `<g stroke="${E}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${g}</g>`;
export const leaf = (x, y, r, k = 1, c = '#7ccf68') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" stroke-width="${(4 / k).toFixed(1)}"><path d="M0 0C8-16 30-18 42 0C30 18 8 16 0 0Z" fill="${c}"/><path d="M4 0H32" fill="none" stroke-width="2.6"/></g>`;
export const flower = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" stroke-width="2.6">${[0, 72, 144, 216, 288].map((a) => `<circle r="6.5" cx="${(8 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(-8 * Math.cos(a / 57.3)).toFixed(1)}" fill="${c}"/>`).join('')}<circle r="5" fill="#ffd95e"/></g>`;
export const dot = (x, y, r, c, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${x2}/>`, eyes2 = (x, y, d = 5, r = 2) => dot(x - d, y, r, E, 'stroke="none"') + dot(x + d, y, r, E, 'stroke="none"');
export const LN = 'fill="var(--pg)" stroke="var(--ln)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"', art1 = (g) => `<g ${LN}>${g}</g>`;
export const seed = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;   // the same "random" numbers every time

// SVG text -> nodes, and a group around them
export const parse = (html) => { const s = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${html}</svg>`, 'image/svg+xml').documentElement; return [...s.childNodes].map((n) => document.importNode(n, true)); };
export const group = (cls, html) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', cls); g.append(...parse(html)); return g; };
