// Tags: "@Biscuit" (a pal) or "@Front end" (a group) in a message. Used by the page (the list while you type, the colour in the Log)
// and by the server (which tells Claude who you mean).

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Cuts a text at its tags -> [{ text }, { text: '@biscuit', name: 'Biscuit' }, …]. Names can have spaces, so they come from a list.
// An email address or a file path (@bean/readme.md) is not a tag.
export function splitTags(text, names) {
  const byLow = new Map(names.filter(Boolean).map((n) => [n.toLowerCase(), n])), parts = [];
  if (!byLow.size || !text.includes('@')) return [{ text }];
  const any = [...byLow.values()].sort((a, b) => b.length - a.length).map(escaped).join('|');   // the longest first: "Front end" before "Front"
  let from = 0;
  for (const m of text.matchAll(new RegExp(`(^|[^\\p{L}\\p{N}_./-])@(${any})(?![\\p{L}\\p{N}_-]|/[^@\\s]|\\.[\\p{L}\\p{N}])`, 'giu'))) {
    const at = m.index + m[1].length;
    if (at > from) parts.push({ text: text.slice(from, at) });
    from = m.index + m[0].length;
    parts.push({ text: text.slice(at, from), name: byLow.get(m[2].toLowerCase()) ?? m[2] });
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}

// The tag you are typing, up to the cursor -> { at: where its @ is, q: what follows, in lower case } or null
export function openTag(before) {
  const m = /(?:^|[^\p{L}\p{N}_./-])@([^@\n]{0,24})$/u.exec(before);
  return m && { at: before.length - m[1].length - 1, q: m[1].toLowerCase() };
}

// What fits it, best first. A name counts from its start, or from the start of one of its words.
export function matchTags(list, q) {
  const rank = (name) => { const n = name.toLowerCase(); return n === q ? 0 : n.startsWith(q) ? 1 : q && n.includes(` ${q}`) ? 2 : 9; };
  return list.map((t) => [rank(t.name), t]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
}

// What Claude reads below your message, so it knows who the tags are. '' without tags.
// me: the pal that gets the message · pals: [{ name, role, cwd, group }] · groups: [{ id, name }] · canWrite: it may use the message_pal tool
export function tagNote(text, me, pals, groups, canWrite) {
  const names = [...new Set(splitTags(text, [...pals, ...groups].map((x) => x.name)).filter((p) => p.name).map((p) => p.name.toLowerCase()))];
  const who = (p) => (p === me ? `${p.name} (you)` : `${p.name} (${p.role || 'no job yet'}; folder ${p.cwd})`), lines = [];
  for (const n of names) {
    for (const p of pals) if (p.name.toLowerCase() === n) lines.push(p === me ? `- @${p.name} is you.` : `- @${p.name} is a pal: ${who(p)}`);
    for (const g of groups) if (g.name.toLowerCase() === n) lines.push(`- @${g.name} is a group of pals: ${pals.filter((p) => p.group === g.id).map(who).join(', ') || 'nobody is in it right now'}`);
  }
  if (!lines.length) return '';
  return `\n\n[Added by Claude Pals: the user tagged pals (other Claude Code sessions in the same yard), not files.\n${lines.join('\n')}`
    + (canWrite ? '\nA tag only says who is meant. If the user wants you to ask, tell or involve them, use the message_pal tool, once for each pal.' : '') + ']';
}
