// "Always allow" rules for commands (and a few tools). Deliberately conservative: a rule is only ever offered for commands whose
// shape we fully understand, and a rule only ever matches a command made entirely of understood pieces.
//
// A rule is a short text:  "glab mr view"  (a command prefix)  or  "tool:mcp__slack__read_channel"  (one tool).
// A command is covered when EVERY piece of it (split on && || ; |) is either harmless plumbing or matches a rule.
// Anything we can't read with certainty (command substitution, redirects to files, heredocs, background &, multi-line) is never
// covered and never offered, so it keeps asking.

// Programs that are fine to allow as just their name (they read, list or print).
const PLAIN = new Set(['ls', 'cat', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'grep', 'rg', 'echo', 'pwd', 'which', 'file', 'stat', 'du', 'df',
  'tree', 'basename', 'dirname', 'realpath', 'date', 'diff', 'jq', 'true', 'false', 'mkdir', 'touch', 'whoami', 'uname', 'sleep', 'test', 'seq']);
// Harmless as a piece of a bigger command without needing any rule (they only pass text along or change directory).
const PLUMBING = new Set(['cd', 'head', 'tail', 'wc', 'uniq', 'cut', 'tr', 'echo', 'true', 'false', 'sleep', 'seq', 'test']);
// Programs with sub-commands: only these sub-commands can become rules (the rule is "program sub[ third]").
const SUBS = {
  git: ['status', 'diff', 'log', 'show', 'fetch', 'pull', 'rev-parse', 'rev-list', 'ls-files', 'ls-remote', 'describe', 'blame', 'shortlog', 'branch',
    'worktree list', 'add', 'commit', 'merge-base', 'cat-file', 'remote -v', 'stash list', 'tag -l'],
  glab: ['auth status', 'mr view', 'mr list', 'mr diff', 'ci status', 'ci view', 'issue view', 'issue list', 'repo view', 'api'],
  gh: ['auth status', 'pr view', 'pr list', 'pr diff', 'pr checks', 'issue view', 'issue list', 'repo view', 'api'],
  yarn: ['install', 'test', 'lint', 'build', 'typecheck', 'tsc', 'list'],
  npm: ['install', 'ci', 'test', 'lint', 'ls', 'list'],
  pnpm: ['install', 'test', 'lint', 'build', 'list'],
  docker: ['ps', 'images', 'logs', 'inspect'],
  kubectl: ['get', 'describe', 'logs'],
};
// `npm run build`, `yarn run lint`: the script name is part of the rule.
const RUNNERS = new Set(['npm', 'yarn', 'pnpm']);
// For API tools, anything that can change something on the server stays a question every time.
const API_WRITE = /^(-X|--method|-f|-F|--field|--raw-field|--input|-d|--data)(=|$)/;
const WRITE_WORDS = /(send|delete|remove|create|update|write|post|publish|execute|merge|transition|edit|upload|set_|add|schedule|reply|approve|reject|comment|move|run_|trigger|invite|share)/i;

export function tokenize(seg) {
  const out = []; let cur = '', has = false, q = null;
  for (let i = 0; i < seg.length; i++) {
    const c = seg[i];
    if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < seg.length) cur += seg[++i]; else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; has = true; }
    else if (c === '\\' && i + 1 < seg.length) { cur += seg[++i]; has = true; }
    else if (/\s/.test(c)) { if (has || cur) { out.push(cur); cur = ''; has = false; } }
    else { cur += c; has = true; }
  }
  if (q) return null;                          // unbalanced quote: don't guess
  if (has || cur) out.push(cur);
  return out;
}

// Split into pieces, or null if the command has anything we won't reason about.
export function pieces(command) {
  const cmd = String(command ?? '').trim();
  if (!cmd || cmd.length > 4000 || /[\n\r\0]/.test(cmd)) return null;
  // Look at the text outside quotes: no substitution, backticks, heredocs, subshell groups, process substitution, background &,
  // or redirects (other than the harmless 2>&1 / >/dev/null forms).
  let outside = '', q = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) { if (q === '"' && (c === '$' || c === '`')) return null; if (c === q) q = null; else if (c === '\\' && q === '"') i++; continue; }
    if (c === '"' || c === "'") { q = c; outside += ' '; continue; }
    if (c === '\\') { i++; outside += ' '; continue; }
    outside += c;
  }
  if (q) return null;
  const cleaned = outside.replace(/\d?>&\d/g, ' ').replace(/\d?>>?\s*\/dev\/null/g, ' ');
  if (/[`<>(){}$&]/.test(cleaned.replace(/&&/g, ' '))) return null;
  // split on && || ; | (outside quotes)
  const parts = []; let cur = '', quote = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) { cur += c; if (c === quote) quote = null; else if (c === '\\' && quote === '"') cur += cmd[++i] ?? ''; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === '\\') { cur += c + (cmd[++i] ?? ''); continue; }
    if ((c === '&' && cmd[i + 1] === '&') || (c === '|' && cmd[i + 1] === '|')) { parts.push(cur); cur = ''; i++; continue; }
    if (c === ';' || c === '|') { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  const toks = parts.map((p) => p.trim()).filter(Boolean).map(tokenize);
  if (!toks.length || toks.some((t) => !t || !t.length)) return null;
  return toks;
}

// Leading `export NAME=literal` / `NAME=literal cmd` / `set -e` pieces are plumbing.
const isAssign = (t) => /^[A-Za-z_][A-Za-z0-9_]*=[^$`]*$/.test(t);
function plumbing(t) {
  if (t[0] === 'export' || t[0] === 'set') return t.slice(1).every((x) => isAssign(x) || /^-[euxo]+$/.test(x) || x === 'pipefail');
  if (t[0] === 'cd') return t.length <= 2;
  return PLUMBING.has(t[0]);
}

// The rule a single piece would become, or null if no rule may be made from it.
export function ruleOf(t) {
  let i = 0; while (i < t.length && isAssign(t[i])) i++;          // leading VAR=value
  t = t.slice(i); if (!t.length) return null;
  const prog = t[0];
  if (prog.includes('/')) return null;                              // paths to scripts: not understood
  if (prog in SUBS) {
    const rest = t.slice(1);
    for (const sub of SUBS[prog]) {
      const want = sub.split(' ');
      if (want.every((w, k) => rest[k] === w)) {
        if ((prog === 'glab' || prog === 'gh') && want.at(-1) === 'api' && t.some((x) => API_WRITE.test(x) && !/^(-X|--method)(=GET)?$/i.test(x))) return null;
        if ((prog === 'glab' || prog === 'gh') && want.at(-1) === 'api') { const m = t.findIndex((x) => /^(-X|--method)$/.test(x)); if (m >= 0 && String(t[m + 1]).toUpperCase() !== 'GET') return null; }
        if (prog === 'git' && want[0] === 'branch' && rest.some((x) => /^(-d|-D|-m|-M|-c|-C|--delete|--move|--force|-f)$/.test(x))) return null;
        return [prog, ...want].join(' ');
      }
    }
    if (RUNNERS.has(prog) && rest[0] === 'run' && /^[\w:.-]+$/.test(rest[1] || '')) return `${prog} run ${rest[1]}`;
    return null;
  }
  if (PLAIN.has(prog)) return prog;
  return null;
}

// Offer a rule for this command? Returns { rules: [...], label } or null.
export function offerFor(tool, input) {
  if (tool.startsWith('mcp__')) {
    if (WRITE_WORDS.test(tool.split('__').slice(2).join('_'))) return null;
    return { rules: [`tool:${tool}`], label: `Always allow ${tool.replace(/^mcp__/, '').replace(/__/g, ' → ')}` };
  }
  if (tool !== 'Bash') return null;
  const ps = pieces(input?.command);
  if (!ps) return null;
  const need = [];
  for (const t of ps) { if (plumbing(t)) continue; const r = ruleOf(t); if (!r) return null; if (!need.includes(r)) need.push(r); }
  if (!need.length) return null;
  return { label: `Always allow ${need.map((r) => `“${r} …”`).join(' and ')}`, rules: need };
}

// Is this command fully covered by saved rules?
export function covered(tool, input, rules) {
  if (tool.startsWith('mcp__')) return rules.has(`tool:${tool}`) && !WRITE_WORDS.test(tool.split('__').slice(2).join('_'));
  if (tool !== 'Bash') return false;
  const ps = pieces(input?.command);
  if (!ps) return false;
  let any = false;
  for (const t of ps) {
    if (plumbing(t)) continue;
    const r = ruleOf(t);
    if (!r || !rules.has(r)) return false;
    any = true;
  }
  return any || ps.every(plumbing);
}
