// ---------- suggestion for the shop: one window, two tabs ----------
// Dress up: only what you bought, one click and the pal wears it. Shop: only what you don't have yet. A click tries it on, one button buys it.
// The things for sale are the app's own lists. Bought things are yours for every pal, as today.
const SECTIONS = [['wear', '👗 Wear', ['hat', 'outfit']], ['body', '🧸 Body', ['eyes', 'nose', 'mouth', 'skin', 'hair']], ['tools', '🧰 Tools', ['laptop', 'book', 'glass', 'hammer', 'flash']]];
const KIND = { hat: '🎩 Hats', outfit: '👗 Clothes', eyes: '👀 Eyes', nose: '👃 Nose', mouth: '👄 Mouth', skin: '🎨 Skin', hair: '💇 Hair', laptop: '💻 Laptop', book: '📚 Books', glass: '🔍 Lens', hammer: '🔨 Hammer', flash: '🔦 Flashlight' };
const HOLDS = { laptop: 'run', book: 'read', glass: 'search', hammer: 'edit', flash: 'web' };   // show a tool in its hands
const bought = new Set(['hat:bow', 'hat:beanie', 'hat:flowers', 'outfit:overalls', 'outfit:hoodie', 'eyes:sparkle', 'laptop:kitty']);
let shopView = 'shop', section = 'wear', kindOf = { wear: 'hat', body: 'eyes', tools: 'laptop' }, trying = null, shopFor = null, lastKind = 'hat';
const stock = (kind, p) => (kind === 'hat' ? STOCK.HATS : kind === 'outfit' ? STOCK.OUTFITS : M_face.FACE[kind].filter((i) => M_face.faceFits(i, p.look.species, !!p.look.boy)));
const mine = (kind, i) => !i.price || bought.has(`${kind}:${i.id}`), worn = (kind, p) => p.el.dataset[kind] || (kind === 'hat' ? 'none' : 'default');
function wear(p, kind, id) { p.el.dataset[kind] = id; (p.gear ||= {})[kind] = id; if (kind === 'hat') p.hat = id; change(); hop(p); }
function shopWindow(view) {
  const box = $('shop'), p = selected || pals[0]; if (!p) return;
  if (view) { shopView = view; trying = null; box.classList.add('dresser'); $('logpanel').hidden = true; if (hiring) closeHire(); box.hidden = false; } else if (shopFor === p.id) return;   // the yard changes all the time: only draw again for another pal
  if (shopFor !== p.id) trying = null; drawShopWindow(p); if (view && byKey) goTo(box.querySelector('.item.on') || box.querySelector('.item'));
}
function drawShopWindow(p = selected) {
  const box = $('shop'), at = box.contains(document.activeElement) ? document.activeElement.dataset.act : null, top = box.querySelector('.hp-main')?.scrollTop || 0, dress = shopView === 'dress', same = box.dataset.view === shopView + section + kindOf[section]; shopFor = p.id;
  const seg = (items) => { const s = el('div', { className: 'seg' }); for (const [act, name, on, run] of items) { const b = btn(on ? 'on' : '', name, () => { run(); trying = null; drawShopWindow(); }, { data: { act } }); b.setAttribute('aria-pressed', on); s.append(b); } return s; };
  const kind = kindOf[section], sale = (k) => stock(k, p).filter((i) => !mine(k, i));
  const tile = (k, i) => { const on = dress ? worn(k, p) === i.id : trying?.i === i; const b = btn(`item ${on ? 'on' : ''}`, [el('span', { className: 'e' }, i.sw ? el('span', { className: 'sw', style: `background:${i.fur}` }) : i.e), el('span', { className: 't', textContent: i.name + (on && dress ? ' ✓' : '') }), dress ? null : el('span', { className: `pr ${coins < i.price ? 'much' : ''}`, textContent: `🪙${i.price}` })].filter(Boolean), () => {
    lastKind = k; if (dress) wear(p, k, i.id); else trying = trying?.i === i ? null : { k, i }; drawShopWindow(p); }, { data: { act: `${k}-${i.id}` } }); b.setAttribute('aria-pressed', on); return b; };
  // the mirror: the pal itself, with what you try on
  const mirror = el('div', { className: 'pet', innerHTML: petSVG(p.look, `s${uid++}`), data: { outfit: p.look.boy ? 'tee' : 'dress', ...p.gear, hat: p.hat, species: p.look.species, mood: 'ok', action: HOLDS[trying?.k || (dress ? lastKind : kind)] || 'idle', ...(trying ? { [trying.k]: trying.i.id } : {}) } }); for (const [k, v] of Object.entries(lookVars(p.look))) mirror.style.setProperty(k, v);
  const side = el('div', { className: 'mirror' }, mirror, el('b', { textContent: p.name }), el('small', { textContent: trying ? `Trying on: ${trying.i.name}` : dress ? 'Click and it wears it' : 'Click to try it on' }));
  let main, foot;
  if (dress) {
    const kinds = Object.keys(KIND).filter((k) => stock(k, p).some((i) => i.price && mine(k, i)) || k === 'outfit');   // nothing bought of a kind: no heading for it
    main = kinds.flatMap((k) => [el('h4', { textContent: KIND[k] }), el('div', { className: 'items' }, ...stock(k, p).filter((i) => mine(k, i)).map((i) => tile(k, i)))]);
    foot = [el('small', { textContent: 'Only what you have. Every pal can wear it.' }), btn('go main-act', '✓ Done', () => { box.hidden = true; settleSoon(); }, { data: { act: 'done' } })];
  } else {
    const kinds = SECTIONS.find((s) => s[0] === section)[2], list = sale(kind), left = trying ? trying.i.price - coins : 0;
    main = [el('div', { className: 'kinds' }, ...kinds.map((k) => { const b = btn(`chip ${k === kind ? 'on' : ''}`, KIND[k], () => { kindOf[section] = k; trying = null; drawShopWindow(p); }, { data: { act: `k-${k}` } }); b.setAttribute('aria-pressed', k === kind); return b; })), list.length ? el('div', { className: 'items' }, ...list.map((i) => tile(kind, i))) : el('p', { className: 'dim', textContent: '🎉 You have them all! Find them under Dress up.' })];
    const buy = btn('go main-act', !trying ? 'Pick something' : left > 0 ? `🪙${left} short` : `Buy for 🪙${trying.i.price}`, () => {
      const { k, i } = trying; coins -= i.price; $('coins').textContent = coins; bought.add(`${k}:${i.id}`); trying = null; lastKind = k; wear(p, k, i.id); toast(`🎉 ${p.name} wears the ${i.name}. It's in Dress up now.`); drawShopWindow(p); if (byKey) goTo(box.querySelector('.item') || box.querySelector('.kinds .on')); }, { data: { act: 'buy' }, disabled: !trying || left > 0 });
    foot = [el('small', { textContent: left > 0 ? 'Finished tasks earn coins.' : trying ? 'Yours for good, for every pal.' : 'Trying on is free.' }), el('b', { className: 'purse', textContent: `🪙 ${coins}` }), buy];
  }
  box.setAttribute('aria-label', dress ? `Dress up ${p.name}` : 'Shop'); box.dataset.view = shopView + section + kindOf[section];
  box.replaceChildren(el('div', { className: 'hp-head' }, seg([['v-dress', '🎩 Dress up', dress, () => { shopView = 'dress'; }], ['v-shop', '🛍️ Shop', !dress, () => { shopView = 'shop'; }]]), !dress && seg(SECTIONS.map(([id, name]) => [`c-${id}`, name, id === section, () => { section = id; }])), btn('x', '✕', () => { box.hidden = true; settleSoon(); }, { ariaLabel: 'Close' })),
    el('div', { className: 'hp-body' }, side, el('div', { className: 'hp-main' }, ...main)), el('div', { className: 'hp-foot' }, ...foot));
  if (same) box.querySelector('.hp-main').scrollTop = top; if (at) box.querySelector(`[data-act="${at}"]:not(:disabled)`)?.focus({ preventScroll: true });
}
wheelConcept.shop = shopWindow;
