// The action wheel: what you can do with a pal (or the manager) blooms around it. Every action keeps its own direction, so your hand learns it.
// Click it, press its number, steer to it with the arrow keys, or press on a pal, move towards the action and let go.
const el = (tag, className, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), { className, ...props }); n.append(...kids.filter(Boolean)); return n; };
const rad = (deg) => deg * Math.PI / 180, spot = (deg) => [Math.sin(rad(deg)), -Math.cos(rad(deg))];
export const RING = [0, 45, 90, 135, 180, 225, 270, 315];                      // degrees, clockwise from the top

// Where an arrow key goes from slot i: one step around in that direction, or straight across when both ways are as good. -1: nowhere.
export function steer(angles, i, key, open = false) {                          // open: a fan, whose ends don't meet
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key], n = angles.length;
  const along = (k) => { const [x, y] = spot(angles[k]); return d[0] * x + d[1] * y; };
  const next = (open ? [i + 1, i - 1].filter((k) => k >= 0 && k < n) : [(i + 1) % n, (i + n - 1) % n]).filter((k) => along(k) - along(i) > .05);
  if (next.length === 2) return angles.map((_, k) => k).sort((a, b) => along(b) - along(a))[0];
  return next.length ? next[0] : -1;
}
// The slot closest to where the mouse went, or -1 when it hardly moved
export function aimAt(angles, dx, dy) {
  if (Math.hypot(dx, dy) < 45) return -1;
  const to = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, off = (a) => Math.min(Math.abs(a - to), 360 - Math.abs(a - to));
  return angles.map((_, k) => k).sort((a, b) => off(angles[a]) - off(angles[b]))[0];
}

// open({ owner, label, angles, fan, radius, items, at, from, hub, back, letter }):
//   items(): [{ icon, label, act, run(slot), stay, off, badge, key }]   stay: the wheel stays open · off: why it can't be used now
//   at(): { x, y, away }   the middle, and whether the pal itself is not in it (then hub.face() is shown there)
//   from(): what it belongs to, and where the focus goes when it closes · back(): what Esc does, when it isn't closing · letter(): you started typing
export function setupWheel({ toast }) {
  const box = document.getElementById('wheel');
  let cur = null, slots = [], items = [], drawn = '', shut = null;
  const isOpen = () => !!cur;
  function close(focus = false) {
    if (!cur) return;
    const c = cur; cur = null; box.hidden = true; box.replaceChildren(); c.closed?.();
    if (focus) c.from()?.focus({ preventScroll: true });
  }
  function place() {
    if (!cur) return;
    const { x, y, away } = cur.at(), hub = box.querySelector('.hub');
    box.style.left = `${x}px`; box.style.top = `${y}px`;
    if (hub && hub.classList.contains('face') !== !!away) { hub.classList.toggle('face', !!away); hub.replaceChildren(...(away ? [cur.hub.face()] : [])); }
  }
  function open(opts, { focus = true } = {}) {
    if (shut && shut === opts.from()) { shut = null; return false; }           // (a second click on the same pal only closes it)
    close(); cur = opts; drawn = '';
    Object.assign(box, { className: `wheel${opts.fan ? ' fan' : ''}`, hidden: false }); box.style.setProperty('--r', `${opts.radius}px`);
    box.setAttribute('aria-label', opts.label);
    draw(); place(); if (focus) slots[0].focus({ preventScroll: true });
    return true;
  }
  function draw() {
    items = cur.items();
    const key = JSON.stringify(items.map((i) => [i.label, i.off, i.badge])); if (key === drawn) return;
    const was = slots.indexOf(document.activeElement), again = !!drawn; drawn = key;
    slots = items.map((it, i) => {
      const [x, y] = spot(cur.angles[i]);
      const s = el('button', `slot act-${it.act}${it.off ? ' off' : ''}`, { type: 'button', title: it.off || '', onclick: (e) => { e.stopPropagation(); choose(i); } },
        it.icon, el('small', '', { textContent: it.label }), el('span', 'key', { textContent: it.key || i + 1, ariaHidden: 'true' }), it.badge ? el('span', 'newdot', { textContent: it.badge }) : null);
      s.setAttribute('role', 'menuitem'); s.setAttribute('aria-label', it.label); if (it.off) s.setAttribute('aria-disabled', 'true');
      s.style.setProperty('--i', i); s.style.setProperty('--x', x.toFixed(4)); s.style.setProperty('--y', y.toFixed(4));
      return s;
    });
    const hub = cur.hub && el('button', 'hub', { type: 'button', title: cur.hub.label, onclick: (e) => { e.stopPropagation(); cur.hub.run(); } });
    hub?.setAttribute('aria-label', cur.hub.label);
    box.classList.toggle('still', again);                                      // (something changed while it was open: no second entrance)
    box.replaceChildren(el('div', 'ring'), ...(hub ? [hub] : []), ...slots);
    if (again) { place(); if (was >= 0) slots[Math.min(was, slots.length - 1)].focus({ preventScroll: true }); }
  }
  function choose(i) {
    const it = items[i], s = slots[i]; if (!it) return;
    if (it.off) { toast(it.off); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); return; }
    if (it.stay) return it.run(s);
    close(true); it.run(s);
  }

  document.addEventListener('pointerdown', (e) => {
    shut = null; if (!cur || box.contains(e.target) || e.target.closest?.('.tour')) return;
    if (cur.from()?.contains(e.target)) shut = cur.from();
    close();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!cur) { shut = null; return; }
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('touring')) return;
    const i = slots.indexOf(document.activeElement); document.body.classList.add('kb');
    if (e.key.length === 1 && /[\p{L}/@]/u.test(e.key)) { const { letter } = cur; close(); letter?.(); return; }   // just start typing: the letter lands in the message box
    if (/^Arrow/.test(e.key)) { const to = i < 0 ? 0 : steer(cur.angles, i, e.key, cur.fan); if (to >= 0) slots[to].focus(); }
    else if (e.key === '0') box.querySelector('.hub')?.click();
    else if (/^[1-9]$/.test(e.key)) choose(items.findIndex((it, k) => String(it.key || k + 1) === e.key));
    else if (e.key === 'Escape') { if (cur.back) cur.back(); else close(true); }
    else if (e.key === 'Tab') close(true);
    else if ((e.key === 'Enter' || e.key === ' ') && !box.contains(document.activeElement)) slots[0].focus();
    else return;                                                               // (Enter and Space press the button you are on)
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  addEventListener('resize', place); document.addEventListener('scroll', place, true);

  // Press on something, move towards an action and let go. Mouse only: on a touch screen the same move scrolls the yard.
  function flick(find, show) {                                                 // find(what you pressed) -> whose wheel, or null
    let press = null, eat = false;
    document.addEventListener('pointerdown', (e) => { const who = e.button === 0 && e.pointerType === 'mouse' ? find(e.target) : null; press = who ? { who, x: e.clientX, y: e.clientY } : null; });
    document.addEventListener('pointermove', (e) => {
      if (!press) return;
      const dx = e.clientX - press.x, dy = e.clientY - press.y;
      if (!press.open) { if (Math.hypot(dx, dy) < 12) return; shut = null; press.open = true; show(press.who); }
      press.i = cur ? aimAt(cur.angles, dx, dy) : -1; slots.forEach((s, k) => s.classList.toggle('aim', k === press.i));
    });
    const end = (go) => { const p = press; press = null; if (!p?.open) return; eat = true; setTimeout(() => { eat = false; }); if (go && p.i >= 0) choose(p.i); };
    document.addEventListener('pointerup', () => end(true)); document.addEventListener('pointercancel', () => end(false));
    document.addEventListener('click', (e) => { if (eat) { eat = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // (letting go is not a click as well)
    document.addEventListener('dragstart', (e) => { if (press) e.preventDefault(); });
  }
  return { open, close, isOpen, flick, box, owner: () => cur?.owner ?? null, refresh: () => { if (cur) { if (cur.gone?.()) close(); else { draw(); place(); } } } };
}
