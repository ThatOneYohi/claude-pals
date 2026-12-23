// A small Markdown renderer for pal messages. It builds DOM nodes directly (never innerHTML), so nothing a pal
// writes, or anything it quotes from a file or web page, can inject markup or scripts.
// Handles: headings, paragraphs, bold/italic/strikethrough, `code`, fenced code, lists (nested, ordered, tasks),
// tables, blockquotes, horizontal rules, links (http/https/mailto only), and bare URLs.

const SAFE_URL = /^(https?:\/\/|mailto:)/i;
const LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const HR_RE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const FENCE_RE = /^\s*(```+|~~~+)\s*([\w+#.-]*)\s*$/;
const SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const LINK_RE = /\[([^\]\n]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/y;      // sticky: matched at an exact position, no slicing
const URL_RE = /https?:\/\/[^\s<>]+/y;

const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const indentOf = (l) => /^\s*/.exec(l)[0].replace(/\t/g, '    ').length;

// ---------- inline ----------
// A closing marker must follow something that isn't a space and the span must not be empty.
function findClose(text, marker, from) {
  for (let j = text.indexOf(marker, from + 1); j !== -1; j = text.indexOf(marker, j + 1)) {
    if (/\s/.test(text[j - 1] || '')) continue;
    if (marker.length === 1 && marker === '_' && /[A-Za-z0-9]/.test(text[j + 1] || '')) continue;      // snake_case_names
    if (marker.length === 1 && text[j + 1] === marker) { j++; continue; }                                  // part of a ** pair
    return j;
  }
  return -1;
}

function inline(text, parent, depth = 0) {
  let buf = '', i = 0;
  const n = text.length;
  const push = () => { if (buf) { parent.append(document.createTextNode(buf)); buf = ''; } };
  const wrap = (tag, inner) => { push(); const e = el(tag); if (depth < 6) inline(inner, e, depth + 1); else e.textContent = inner; parent.append(e); };
  while (i < n) {
    const c = text[i];
    if (c === '\n') { push(); parent.append(el('br')); i++; continue; }
    if (c === '\\' && i + 1 < n && /[\\`*_{}[\]()#+\-.!|~>]/.test(text[i + 1])) { buf += text[i + 1]; i += 2; continue; }
    if (c === '`') {                                                                       // `code`
      let run = 1; while (text[i + run] === '`') run++;
      const fence = '`'.repeat(run), end = text.indexOf(fence, i + run);
      if (end > i + run) {
        push(); const code = el('code'); code.textContent = text.slice(i + run, end).replace(/^ (.+) $/s, '$1'); parent.append(code);
        i = end + run; continue;
      }
      buf += fence; i += run; continue;
    }
    if ((c === '*' || c === '_') && text[i + 1] === c && !/\s/.test(text[i + 2] || ' ')) {  // **bold**
      const end = findClose(text, c + c, i + 1);
      if (end > i + 2) { wrap('strong', text.slice(i + 2, end)); i = end + 2; continue; }
    }
    if (c === '~' && text[i + 1] === '~' && !/\s/.test(text[i + 2] || ' ')) {              // ~~strike~~
      const end = findClose(text, '~~', i + 1);
      if (end > i + 2) { wrap('del', text.slice(i + 2, end)); i = end + 2; continue; }
    }
    if ((c === '*' || c === '_') && !/\s/.test(text[i + 1] || ' ') && !(c === '_' && /[A-Za-z0-9]/.test(text[i - 1] || ''))) { // *italic*
      const end = findClose(text, c, i);
      if (end > i + 1) { wrap('em', text.slice(i + 1, end)); i = end + 1; continue; }
    }
    if (c === '[') {                                                                       // [text](https://…)
      LINK_RE.lastIndex = i; const m = LINK_RE.exec(text);
      if (m && SAFE_URL.test(m[2])) {
        push(); const a = el('a'); a.href = m[2]; a.target = '_blank'; a.rel = 'noopener noreferrer'; inline(m[1], a, depth + 1); parent.append(a);
        i += m[0].length; continue;
      }
    }
    if (c === 'h' && text.startsWith('http', i)) {                                         // bare https://…
      URL_RE.lastIndex = i; const m = URL_RE.exec(text);
      if (m) {
        const url = m[0].replace(/[.,;:!?'")\]]+$/, '');
        if (/^https?:\/\/[^/\s]+/.test(url)) { push(); const a = el('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = url; parent.append(a); i += url.length; continue; }
      }
    }
    buf += c; i++;
  }
  push();
}

// ---------- blocks ----------
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = []; let cur = '';
  for (let k = 0; k < s.length; k++) {
    if (s[k] === '\\' && s[k + 1] === '|') { cur += '|'; k++; }
    else if (s[k] === '|') { cells.push(cur.trim()); cur = ''; }
    else cur += s[k];
  }
  cells.push(cur.trim());
  return cells;
}
const isTableStart = (lines, i) => lines[i].includes('|') && i + 1 < lines.length && lines[i + 1].includes('-') && SEP_RE.test(lines[i + 1]) && splitRow(lines[i]).length >= 2;
const startsBlock = (lines, i) => FENCE_RE.test(lines[i]) || HEADING_RE.test(lines[i]) || HR_RE.test(lines[i]) || /^\s{0,3}>/.test(lines[i]) || LIST_RE.test(lines[i]) || isTableStart(lines, i);

function parseList(lines, i, parent, base) {
  const first = LIST_RE.exec(lines[i]);
  const ordered = /\d/.test(first[2]);
  const list = el(ordered ? 'ol' : 'ul');
  if (ordered) { const start = parseInt(first[2], 10); if (start > 1) list.start = start; }
  parent.append(list);
  let li = null, text = [];
  const flush = () => {
    if (li && text.length) {
      let t = text.join('\n');
      t = t.replace(/^\[( |x|X)\]\s+/, (_, m) => (m === ' ' ? '☐ ' : '☑ '));
      inline(t, li); text = [];
    }
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {                                         // a blank line keeps the list going only if another item follows
      let j = i + 1; while (j < lines.length && !lines[j].trim()) j++;
      const nx = j < lines.length ? LIST_RE.exec(lines[j]) : null;
      if (nx && (indentOf(lines[j]) >= base + 2 || (indentOf(lines[j]) >= base && /\d/.test(nx[2]) === ordered))) { i = j; continue; }
      break;
    }
    const m = LIST_RE.exec(line), ind = indentOf(line);
    if (m) {
      if (ind < base) break;                                    // belongs to the outer list
      if (ind >= base + 2 && li) { flush(); i = parseList(lines, i, li, ind); continue; }   // nested list
      if (/\d/.test(m[2]) !== ordered) break;                    // 1. after a bullet (or the reverse) is a new list
      flush(); li = el('li'); list.append(li); text = [m[3]]; i++; continue;
    }
    if (li && ind > base) { text.push(line.trim()); i++; continue; }   // a wrapped line of the current item
    break;
  }
  flush();
  return i;
}

function blocks(lines, out) {
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    let m = FENCE_RE.exec(line);
    if (m) {                                                    // ``` code ```
      const mark = m[1][0], len = m[1].length, close = new RegExp(`^\\s*${mark === '`' ? '`' : '~'}{${len},}\\s*$`), buf = [];
      i++;
      while (i < lines.length && !close.test(lines[i])) buf.push(lines[i++]);
      i++;
      const pre = el('pre'), code = el('code'); code.textContent = buf.join('\n'); pre.append(code);
      if (m[2]) pre.dataset.lang = m[2];
      out.append(pre); continue;
    }
    m = HEADING_RE.exec(line);
    if (m) { const h = el(`h${Math.min(6, m[1].length + 2)}`); inline(m[2], h); out.append(h); i++; continue; }
    if (HR_RE.test(line)) { out.append(el('hr')); i++; continue; }
    if (/^\s{0,3}>/.test(line)) {                               // > quote
      const buf = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) buf.push(lines[i++].replace(/^\s{0,3}> ?/, ''));
      const q = el('blockquote'); blocks(buf, q); out.append(q); continue;
    }
    if (isTableStart(lines, i)) {
      const head = splitRow(lines[i]), aligns = splitRow(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : ''));
      i += 2;
      const wrap = el('div', 'md-table'), table = el('table'), thead = el('thead'), tr = el('tr');
      head.forEach((h, k) => { const th = el('th'); if (aligns[k]) th.style.textAlign = aligns[k]; inline(h, th); tr.append(th); });
      thead.append(tr); table.append(thead);
      const tbody = el('tbody');
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const row = el('tr'), cells = splitRow(lines[i++]);
        for (let k = 0; k < head.length; k++) { const td = el('td'); if (aligns[k]) td.style.textAlign = aligns[k]; inline(cells[k] ?? '', td); row.append(td); }
        tbody.append(row);
      }
      table.append(tbody); wrap.append(table); out.append(wrap); continue;
    }
    if (LIST_RE.test(line)) { i = parseList(lines, i, out, indentOf(line)); continue; }

    const buf = [];                                             // paragraph: runs until a blank line or another block
    while (i < lines.length && lines[i].trim() && (buf.length === 0 || !startsBlock(lines, i))) buf.push(lines[i++]);
    const p = el('p'); inline(buf.join('\n'), p); out.append(p);
  }
}

export function renderMarkdown(src) {
  const frag = document.createDocumentFragment();
  blocks(String(src ?? '').replace(/\r\n?/g, '\n').split('\n'), frag);
  return frag;
}

// The same text with the formatting characters removed, for places that can't show formatting (the speech bubble).
export function plainMarkdown(src) {
  return String(src ?? '')
    .replace(/^\s*(```|~~~).*$/gm, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*\|?\s*:?-{2,}:?(\s*\|\s*:?-{2,}:?)*\s*\|?\s*$/gm, '')
    .replace(/\|/g, ' · ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_]([^*_\n]+)[*_]/g, '$1$2')
    .replace(/`+([^`]+)`+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
