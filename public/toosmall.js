// The page needs room for the yard, the houses, the manager and the shop. In a smaller window it says so and waits.
// Phones and tablets are left alone: this is only for a window that you can make bigger.
import { paint } from './worlds.js';
import { LOOKS } from './pet.js';

export const MIN = { width: 1140, height: 620 };                               // it has to be bigger than this
const small = matchMedia(`(hover: hover) and (pointer: fine) and (max-width: ${MIN.width}px), (hover: hover) and (pointer: fine) and (max-height: ${MIN.height}px)`);

const box = Object.assign(document.createElement('dialog'), { className: 'toosmall', innerHTML: `<div class="pet" data-action="idle" data-species="${LOOKS[0].species}" data-hat="none" data-outfit="dress"></div><h2>This window is too small</h2><p>Claude Pals only works in a window bigger than <b>${MIN.width} × ${MIN.height}</b>. Yours is <b class="now"></b>.</p><p>Make the window bigger, or zoom out. Your pals keep working in the meantime.</p>` });
box.setAttribute('aria-label', 'This window is too small'); box.tabIndex = -1;
box.addEventListener('cancel', (e) => e.preventDefault());                     // (Esc does not close it)
for (const e of ['keydown', 'click']) box.addEventListener(e, (ev) => ev.stopPropagation());

function check() {
  box.querySelector('.now').textContent = `${innerWidth} × ${innerHeight}`;
  if (small.matches === box.open) return;
  if (small.matches) box.showModal(); else box.close();
}
export function watchSize() {
  document.body.append(box); paint(box.querySelector('.pet'), LOOKS[0], { round: true });
  addEventListener('resize', check); small.addEventListener('change', check); box.addEventListener('close', check); check();
}
