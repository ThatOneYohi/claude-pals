// Draws a QR code, for the link that pairs your phone. Only what that needs: plain text up to 106 bytes (versions 1 to 5, error correction L).
const SIZES = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]];              // per version: bytes of data, bytes of error correction
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function correction(data, n) {                                                 // what is left after dividing by the generator polynomial
  let gen = [1]; for (let i = 0; i < n; i++) gen = [...gen, 0].map((c, k) => c ^ mul(gen[k - 1] || 0, EXP[i]));
  const rest = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) gen.forEach((c, k) => { rest[i + k] ^= mul(c, f); }); }
  return rest.slice(data.length);
}

// text -> rows of true (dark) and false, or null when it is too long
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(([d]) => bytes.length + 2 <= d); if (v < 0) return null;
  const [room, extra] = SIZES[v], size = 21 + 4 * v;
  const bits = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap((b) => [b >> 4, b & 15]), 0], data = [];   // in halves of a byte: "bytes follow", how many, the text, the end
  for (let i = 0; i < bits.length; i += 2) data.push(bits[i] << 4 | bits[i + 1]);
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
  const all = [...data, ...correction(data, extra)];

  const grid = Array.from({ length: size }, () => Array(size).fill(null)), put = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) grid[y][x] = !!on; };
  const square = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 2 - (r === 2) && d !== 4); } };
  for (let i = 8; i < size - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4);
  if (v) square(size - 7, size - 7, 2);
  // error correction L and mask 0, written twice around the corners
  const format = 0b111011111000100, f = (i) => format >> i & 1;
  for (let i = 0; i < 8; i++) { put(i < 6 ? i : i + 1, 8, f(14 - i)); put(size - 1 - i, 8, f(i)); }
  for (let i = 0; i < 7; i++) { put(8, i < 6 ? i : i + 1, f(i)); put(8, size - 1 - i, f(14 - i)); }
  put(8, 7, f(6)); put(8, 8, f(7)); put(7, 8, f(8)); put(8, size - 8, true);
  for (let i = 0; i < 6; i++) { put(8, i, f(i)); put(i, 8, f(14 - i)); }

  let n = 0;
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {     // two columns at a time, up and down, around what is there already
    if (right === 6) right--;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) {
      const y = up ? size - 1 - i : i; if (grid[y][x] !== null) continue;
      const bit = n >> 3 < all.length ? all[n >> 3] >> 7 - (n & 7) & 1 : 0; n++;
      grid[y][x] = !!(bit ^ ((x + y) % 2 === 0));
    }
  }
  return grid;
}
export function qrSvg(text) {
  const g = qr(text); if (!g) return '';
  const size = g.length + 8, path = g.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#1b1626" d="${path}"/></svg>`;
}
