// Which Claude Code do the pals use, is there a newer one, and getting it when you press the button in ⚙️ Settings.
// Every task starts Claude Code again, so after an update new pals and the next message to a pal you already have use the new version.
// Asking for the newest version reads one line from Anthropic's download server, the same one Claude Code itself uses.

import { execFile } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RELEASES = 'https://downloads.claude.ai/claude-code-releases/', NUMBER = /\d+\.\d+\.\d+/;
export function newer(a, b) {
  const [x, y] = [a, b].map((v) => (NUMBER.exec(String(v || ''))?.[0] || '').split('.').map(Number));
  if (x.length < 3 || y.length < 3) return false;
  const i = [0, 1, 2].find((k) => x[k] !== y[k]); return i !== undefined && x[i] > y[i];
}
const { PATH = '' } = process.env;
const whereIs = (bin) => { const f = /[\\/]/.test(bin) ? bin : PATH.split(path.delimiter).filter(Boolean).map((d) => path.join(d, bin)).find(existsSync); try { return realpathSync(f); } catch { return ''; } };
// The channel you follow: the cask you installed with Homebrew, else your own Claude Code setting
function channel(file) {
  if (/Caskroom[\\/]claude-code[\\/]/.test(file)) return 'stable';
  if (/Caskroom[\\/]/.test(file)) return 'latest';
  try { return JSON.parse(readFileSync(path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json'), 'utf8')).autoUpdatesChannel === 'stable' ? 'stable' : 'latest'; } catch { return 'latest'; }
}

export function createClaude({ bin, enabled = true, onChange = () => {}, ask = async (which) => { const r = await fetch(RELEASES + which, { signal: AbortSignal.timeout(15_000) }); return r.ok ? r.text() : ''; } }) {
  let version = '', newest = '', updating = false, asked = 0;
  const run = (args, timeout) => new Promise((ok) => { execFile(bin, args, { timeout, maxBuffer: 4e6, windowsHide: true }, (e, out, err) => ok({ ok: !e, said: `${out}\n${err}`.trim() || e?.message || '' })).stdin?.end(); });
  const info = () => ({ version, newest: newer(newest, version) ? newest : '', updating });
  async function changes(fn) { const was = JSON.stringify(info()); await fn(); if (JSON.stringify(info()) !== was) onChange(); }
  const read = async () => { const r = await run(['--version'], 20_000); version = (r.ok && NUMBER.exec(r.said)?.[0]) || version; };
  // The version is read every time (Claude Code may have updated itself), the server is asked at most every 10 minutes.
  const look = () => changes(async () => {
    await read();
    if (!enabled || Date.now() - asked < 600_000) return;
    asked = Date.now(); newest = NUMBER.exec(await ask(channel(whereIs(bin))).catch(() => ''))?.[0] || newest;
  });
  return {
    info, look,
    // The normal install keeps every version in a file of its own, so a pal that is working isn't disturbed. Others replace the files it is using.
    safe: () => /[\\/]claude[\\/]versions[\\/]/.test(whereIs(bin)),
    async update() {
      if (updating) throw new Error('Already updating…');
      const from = version; let r;
      updating = true; onChange();
      try { r = await run(['update'], 5 * 60_000); await read(); } finally { updating = false; onChange(); }
      if (!r.ok || (version === from && newer(newest, version))) throw new Error(`Claude Code did not update. It said: ${r.said.replace(/\u001b\[[\d;]*m/g, '').slice(-300)}`);
      return { version };
    },
  };
}
