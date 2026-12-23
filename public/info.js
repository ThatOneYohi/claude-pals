// The information card of a pal: how burnt out it is (its memory) and its salary (the tokens it used).
export const count = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));
export const money = (usd) => (usd > 0 && usd < 0.01 ? 'less than $0.01' : `$${usd.toFixed(2)}`);
// "claude-haiku-5-5" -> "Haiku 5.5", "opus" -> "Opus"
export function modelName(id) {
  const [, name, version] = /^(?:claude-)?([a-z]+)((?:-\d{1,2}(?!\d))*)/.exec(id || '') || [];
  return name ? `${name[0].toUpperCase()}${name.slice(1)} ${version.slice(1).replaceAll('-', '.')}`.trim() : '';
}
export function mood(full, tired) { return tired && full >= 90 ? '🥵 Exhausted' : tired ? '😮‍💨 Burnt out' : full >= 40 ? '🙂 A bit busy' : '😄 Fresh'; }

const el = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, ...(textContent === undefined ? {} : { textContent }) });
function row(name, value) { const r = el('div', 'ic-row'); r.append(el('span', '', name), el('b', '', value)); return r; }

export function setupInfo({ button, card, pal }) {
  let shown = '';
  const show = (open) => { card.hidden = !open; shown = ''; draw(); };
  function draw() {
    const p = pal();
    if (card.hidden) return;
    if (!p) { card.hidden = true; return; }
    const i = p.info || { pay: {} }, pay = i.pay, key = JSON.stringify([p.id, p.name, p.role, p.cwd, p.tired, i]);
    if (key !== shown) {
      shown = key;
      const full = i.ctx && i.window ? Math.min(100, Math.round((i.ctx / i.window) * 100)) : 0;
      const bar = el('div', 'ic-bar'), fill = el('i', p.tired ? 'hot' : full >= 40 ? 'warm' : ''); fill.style.width = `${full}%`; bar.append(fill);
      const parts = [el('h4', 'ic-name', `🪪 ${p.name}`)];
      if (p.role) parts.push(el('div', 'ic-role', p.role));
      parts.push(el('h5', '', 'Burn-out'));
      if (i.window) parts.push(bar, row(mood(full, p.tired), `${full}%`), el('small', '', `${count(i.ctx)} of ${count(i.window)} tokens of memory in use`));
      else parts.push(el('small', '', 'Not known yet. It shows up after the first task.'));
      parts.push(el('h5', '', 'Salary'));
      if (pay.tokens) parts.push(row(`💸 ${count(pay.tokens)} tokens`, `${pay.usd >= 0.01 ? '≈ ' : ''}${money(pay.usd)}`), row('Written by the pal', count(pay.output)), row('Read, new', count(pay.input + pay.write)), row('Read again (cheap)', count(pay.read)),
        el('small', '', 'What it would cost at API prices. With a Claude subscription you do not pay this per task.'));
      else parts.push(el('small', '', 'Nothing counted yet. It shows up after the next task.'));
      parts.push(el('h5', '', 'Contract'), row('Model', [modelName(i.model) || 'your default', i.effort && `${i.effort} effort`].filter(Boolean).join(', ')), row('Jobs done', String(i.jobs ?? 0)), row('Hired', i.created ? new Date(i.created).toLocaleDateString() : '?'));
      const dir = el('small', 'ic-dir', `📁 ${p.cwd}`); parts.push(dir);
      card.replaceChildren(...parts);
    }
    const r = button.getBoundingClientRect();
    card.style.left = `${Math.max(8, Math.min(r.left, innerWidth - card.offsetWidth - 8))}px`;
    card.style.bottom = `${innerHeight - r.top + 8}px`;
  }
  button.onclick = (e) => { e.stopPropagation(); show(card.hidden); };
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card) && !e.target.closest?.('.pet-wrap')) show(false); });   // (click another pal to see its card)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) show(false); });
  return draw;
}
