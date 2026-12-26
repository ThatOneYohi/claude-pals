// The usage limit you set: above this % of your Claude plan (the 5-hour or the weekly limit) pals stop until the reset.
// Claude Code tells how much is used, the same numbers as /usage in the terminal. Asking sends no message to a model, so it costs nothing.
import { spawn } from 'node:child_process';
import os from 'node:os';

export const WINDOWS = { five: 'five_hour', week: 'seven_day' }, KEYS = Object.keys(WINDOWS), START_AT = 90;   // START_AT: the % both begin with when you switch it on
const GIVE_UP = 3;                                                             // after this many questions without an answer the limit doesn't work, and we say so
export const cleanLimit = (v) => (Number.isFinite(v) && v >= 1 && v <= 100 ? Math.round(v) : 0);   // 0 = no limit

// Claude Code's answer as { five: { used, resets }, week: … }. false: no subscription, so there are no such limits. null: no use.
export function readUsage(r) {
  if (r?.rate_limits_available === false) return false;
  const out = {};
  for (const k of KEYS) {
    const w = r?.rate_limits?.[WINDOWS[k]];
    if (Number.isFinite(w?.utilization)) out[k] = { used: w.utilization, resets: Date.parse(w.resets_at) || 0 };
  }
  return Object.keys(out).length ? out : null;
}
// Which limits are reached. anyway: until when you said to keep working, per limit.
export function reached(limits, usage, anyway = {}, now = Date.now()) {
  const over = KEYS.filter((k) => limits[k] && usage?.[k] && usage[k].used >= limits[k] && !(anyway[k] > now));
  return over.length ? { which: over, until: Math.max(...over.map((k) => usage[k].resets)) } : null;
}

export function askUsage({ bin, env }) {
  return new Promise((done) => {
    // (no hooks, tools or MCP servers: it only has to start and answer)
    const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--strict-mcp-config', '--tools', '', '--disable-slash-commands', '--settings', '{"disableAllHooks":true}'];
    const proc = spawn(bin, args, { cwd: os.tmpdir(), env, stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = '', over = false;
    const finish = (r) => { if (over) return; over = true; clearTimeout(timer); proc.kill('SIGTERM'); done(r); };
    const timer = setTimeout(() => finish(null), 20_000);
    proc.stdin.on('error', () => {});
    proc.stdin.write(`${JSON.stringify({ type: 'control_request', request_id: 'usage', request: { subtype: 'get_usage' } })}\n`);
    proc.stdout.on('data', (d) => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        try { const m = JSON.parse(line); if (m.type === 'control_response' && m.response?.request_id === 'usage') finish(readUsage(m.response.response)); } catch {}
      }
    });
    proc.on('error', () => finish(null)); proc.on('close', () => finish(null));
  });
}

// ask(): the usage now · working(): is any pal using it · every: ms between two questions while pals work
export function createLimits({ ask, working, every = 60_000, onChange = () => {}, onPause = () => {}, onResume = () => {} }) {
  let active = false, limits = { five: START_AT, week: START_AT }, anyway = {}, paused = null, usage = null, plan = true, failed = 0, asked = 0, asking = null, told = '';
  const on = () => active && KEYS.some((k) => limits[k]);
  const info = () => ({ on: active, ...limits, usage, plan, paused, broken: on() && failed >= GIVE_UP });
  function judge() {
    const was = paused;
    if (!on() || !plan) paused = null;
    else if (!failed) paused = reached(limits, usage, anyway);
    else if (paused && failed >= GIVE_UP && Date.now() > paused.until) paused = null;   // no answer: don't keep pals waiting for ever
    const now = JSON.stringify(info()); if (now !== told) { told = now; onChange(); }
    if (paused && !was) onPause(); else if (was && !paused) onResume();
  }
  function look() {
    asked = Date.now();
    return asking ??= ask().catch(() => null).then((r) => {
      asking = null;
      if (r === null) failed++; else { failed = 0; plan = r !== false; usage = r || null; }
      judge();
    });
  }
  return {
    info, look,
    get paused() { return paused; },
    started() { if (on() && Date.now() - asked >= every) look(); },             // a pal gets to work
    tick() {
      const wait = paused ? (Date.now() > paused.until ? every : every * 5) : working() ? every : Infinity;
      if (on() && Date.now() - asked >= wait) look();
    },
    set(next) { if (typeof next.on === 'boolean' && next.on !== active) { active = next.on; anyway = {}; } for (const k of KEYS) if (next[k] !== undefined) { limits[k] = cleanLimit(next[k]); delete anyway[k]; } judge(); if (on()) return look(); },
    goOn() { for (const k of paused?.which || []) anyway[k] = usage?.[k]?.resets || paused.until || Date.now() + 3600_000; if (paused) { paused = null; judge(); onResume(); } },   // "Keep working anyway", until the next reset
    saved: () => ({ on: active, ...limits, anyway, paused }),
    load(d) {
      active = d?.on === true;
      for (const k of KEYS) { limits[k] = d?.[k] === undefined ? START_AT : cleanLimit(d[k]); if (Number.isFinite(d?.anyway?.[k])) anyway[k] = d.anyway[k]; }
      const which = Array.isArray(d?.paused?.which) ? KEYS.filter((k) => d.paused.which.includes(k)) : [];
      if (on() && which.length) paused = { which, until: Number(d.paused.until) || 0 };
      told = JSON.stringify(info());
    },
  };
}
