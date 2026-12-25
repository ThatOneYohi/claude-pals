// Where a pal's helpers stand: around it, half on each side, up to three above each other and then in a wider ring.
// The space above the head stays free (for the speech bubble), and so does the space below the feet (for the name).

const FEET = 385, WIDTH = 84;                                                  // in the pal's own box, which is 220 wide
const BESIDE = [88, 98, 84];                                                   // how far from the middle: at the feet, at the arms, next to the ears

// top: how high they may stand, perSide: how many above each other (a world can have its own: world.helpers)
export function helperSpots(n, { top = 72, perSide = 3 } = {}) {               // -> spots: { x: from the middle, y: from the top }, size: of a helper, room: needed on each side
  const rows = Math.min(perSide, Math.ceil(n / 2)), step = (FEET - top) / perSide, tall = Math.min(150, (FEET - top) / Math.max(rows, 1));
  const spots = Array.from({ length: n }, (_, i) => {
    const place = Math.floor(i / 2), row = place % perSide, ring = Math.floor(place / perSide), side = i % 2 ? -1 : 1;   // right, left, right, left…
    const y = rows === perSide ? FEET - (row + 1) * step : FEET - (row + 1) * tall;
    return { x: side * (BESIDE[row] + WIDTH / 2 + ring * (WIDTH + 4)), y };
  });
  return { spots, size: Math.round((tall - 34) / 1.35), room: n ? Math.max(...spots.map((s) => Math.abs(s.x))) + WIDTH / 2 - 110 : 0 };
}

export function placeHelpers(wrap, box, fit) {
  const kids = [...box.children].filter((k) => !k.classList.contains('leaving')), { spots, size, room } = helperSpots(kids.length, fit);
  kids.forEach((k, i) => { k.style.left = `calc(50% + ${spots[i].x - WIDTH / 2}px)`; k.style.top = `${spots[i].y}px`; });
  box.style.setProperty('--kid', `${size}px`); wrap.style.setProperty('--room', `${room}px`);
  return room;
}
