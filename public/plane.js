// A message between two pals: the sender throws a paper plane and it glides over in an arc, nose first, until the other one catches it.

// The way it flies, as evenly timed steps: { x, y, angle } (angle in degrees, 0 = nose to the right).
export function flight([x1, y1], [x2, y2], steps = 24) {
  const cx = (x1 + x2) / 2, top = Math.max(-40, Math.min(y1, y2) - Math.min(260, 20 + Math.abs(x2 - x1) * .45));   // the point that pulls the curve up: neighbours get a flat throw
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, u = 1 - t;
    const dx = u * (cx - x1) + t * (x2 - cx), dy = u * (top - y1) + t * (y2 - top);
    return { x: u * u * x1 + 2 * u * t * cx + t * t * x2, y: u * u * y1 + 2 * u * t * top + t * t * y2, angle: Math.atan2(dy, dx) * 180 / Math.PI };
  });
}

const PLANE = '<svg viewBox="0 0 48 32" width="66" height="44" stroke="#4a3550" stroke-width="2" stroke-linejoin="round"><path d="M46 16 2 3l10 12z" fill="#fff"/><path d="M46 16 12 15l2 14z" fill="#d5e3f5"/><path d="M46 16 14 29l8-10z" fill="#fff"/></svg>';

// from, to: { el: what it leaves from or lands on, pet: the drawing that throws or catches (missing when it sleeps in its house) }
export function throwPlane(from, to) {
  if (document.hidden || !from.el.offsetWidth || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = (el) => el.getBoundingClientRect(), a = box(from.el), b = box(to.el);
  const right = b.left + b.width / 2 >= a.left + a.width / 2;
  const pose = (pet, name, side, ms) => { if (!pet) return; pet.dataset[name] = side; setTimeout(() => { delete pet.dataset[name]; }, ms); };
  pose(from.pet, 'throw', right ? 'right' : 'left', 650);
  setTimeout(() => {                                                           // it leaves the hand at the end of the swing
    const start = [a.left + a.width * (right ? .75 : .25), a.top + a.height * .3], end = [b.left + b.width * (right ? .25 : .75), b.top + b.height * .4];
    const plane = Object.assign(document.createElement('div'), { className: 'plane', innerHTML: PLANE }), path = flight(start, end);
    document.body.append(plane);
    const ms = Math.min(2400, 1100 + Math.abs(end[0] - start[0]));
    // flying left it is mirrored, so the paper is not upside down
    const frames = path.map(({ x, y, angle }) => ({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}deg) scaleY(${right ? 1 : -1})` }));
    plane.animate(frames, { duration: ms, easing: 'cubic-bezier(.25,.5,.6,1)', fill: 'forwards' }).onfinish = () => {
      pose(to.pet, 'catch', right ? 'left' : 'right', 500);
      plane.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = () => plane.remove();
    };
  }, 380);
}
