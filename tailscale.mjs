// The 📱 Phone switch: sets up "tailscale serve" for you, step by step. It only starts when you flip the switch, and never uses Funnel.
// What it can't do itself (installing Tailscale, logging in, Tailscale's own HTTPS page) becomes a step on the page. It keeps
// looking while a page is open, and goes on by itself when you are done. Who may come in is up to remote.mjs.

import { execFile, spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const refuse = (message) => Object.assign(new Error(message), { status: 409 });
const LOOK_EVERY = 3000, GUARD_EVERY = 60_000, PORTS = [443, 8443, 10000];                           // (the next one when another app of yours already uses the first)
const PLACES = ['/usr/local/bin/tailscale', '/opt/homebrew/bin/tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale', 'C:\\Program Files\\Tailscale\\tailscale.exe'];
const { PATH = '' } = process.env;
const find = () => process.env.PALS_TAILSCALE ? [process.env.PALS_TAILSCALE].find(existsSync)
  : [...PATH.split(path.delimiter).filter(Boolean).map((d) => path.join(d, process.platform === 'win32' ? 'tailscale.exe' : 'tailscale')), ...PLACES].find(existsSync);
const ENV = () => ({ ...process.env, TAILSCALE_BE_CLI: '1' });                 // (or the Mac app may think it was double-clicked)
const link = (text) => /https:\/\/login\.tailscale\.com\/[\w\-./?=&%]+/.exec(String(text || ''))?.[0] || '';   // the only links the page will show

// Which port of this computer's address leads to us, which one leads to us with Funnel on, and which one is free?  -> { ours, funnel, free }
export function readServe(config, dns, port) {
  const all = [config, ...Object.values(config?.Foreground || {})].filter(Boolean);
  const mine = (p) => all.some((c) => { const h = c.Web?.[`${dns}:${p}`]?.Handlers; return h && Object.keys(h).length === 1 && [`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(h['/']?.Proxy?.replace(/\/$/, '')); });
  const used = (p) => all.some((c) => c.TCP?.[p] || c.Web?.[`${dns}:${p}`] || c.AllowFunnel?.[`${dns}:${p}`]);
  const open = (p) => all.some((c) => c.AllowFunnel?.[`${dns}:${p}`]);         // Funnel: the whole internet. Never ours.
  return { ours: PORTS.find((p) => mine(p) && !open(p)), funnel: PORTS.find((p) => mine(p) && open(p)), free: PORTS.find((p) => !used(p)) };
}

export function createSetup({ port, file, remote, watched = () => true, onChange = () => {}, guardEvery = GUARD_EVERY }) {
  let place = '', clearing = null, stopped = false;                                             // place: the name under which Tailscale may have a line that leads to us
  let on = false, step = '', url = '', message = '', timer = null, turn = 0, busy = null, child = null, opened = false, asked = 0;
  const show = (s, more = {}) => {
    const was = JSON.stringify([step, url, message]); step = s; url = more.url || ''; message = more.message || '';
    if (JSON.stringify([step, url, message]) !== was) onChange();
  };
  const save = () => { if (stopped) return; const data = { on, ...(on && remote.on ? { address: remote.origin, user: remote.user } : {}), ...(place ? { place } : {}) }; mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 }); writeFileSync(`${file}.tmp`, JSON.stringify(data), { mode: 0o600 }); renameSync(`${file}.tmp`, file); };
  const run = (bin, args) => new Promise((ok) => { execFile(bin, args, { env: ENV(), timeout: 15_000, maxBuffer: 20_000_000 }, (e, out, err) => ok({ ok: !e, out: String(out), err: String(err || e?.message || '') })).stdin?.end(); });
  const json = async (bin, args) => { const r = await run(bin, args); try { return JSON.parse(r.out) || {}; } catch { return null; } };
  const wake = () => { if (process.platform !== 'darwin' || opened || process.env.PALS_TAILSCALE) return; opened = true; spawn('open', ['-g', '-a', 'Tailscale'], { stdio: 'ignore' }).on('error', () => {}); };

  // "tailscale serve" waits by itself until HTTPS is switched on, and says where to do that.
  const serve = (bin, https) => new Promise((ok) => {
    let said = ''; const p = child = spawn(bin, ['serve', '--bg', '--yes', `--https=${https}`, String(port)], { env: ENV(), stdio: ['ignore', 'pipe', 'pipe'] });
    const stop = setTimeout(() => p.kill(), 10 * 60_000);
    const hear = (d) => { said = (said + d).slice(-4000); const u = link(said); if (u && child === p && !p.dropped) show('https', { url: u }); };
    p.stdout.on('data', hear); p.stderr.on('data', hear);
    const end = (code) => { clearTimeout(stop); if (child === p) child = null; ok({ ok: code === 0, said: said.trim(), url: link(said) }); };
    p.on('error', () => end(1)); p.on('close', end);
  });
  const drop = () => { if (child) { child.dropped = true; child.kill(); } };
  const funnelOn = (p) => show('error', { message: `Tailscale Funnel is on for this page, so the whole internet can knock on it. Nobody gets in that way, but close it: run "tailscale funnel --https=${p} off" in a terminal.` });

  // Take our own line out of Tailscale again. -> true when it is gone. If Tailscale doesn't answer, this tries again every minute, also after a restart.
  const clear = () => clearing ??= (async () => {
    await busy; if (on || !place) return true;
    const bin = find(), config = bin && await json(bin, ['serve', 'status', '--json']); if (on) return true;
    if (config) {
      const { ours, funnel } = readServe(config, place, port), p = ours || funnel;
      if (!p || (await run(bin, ['serve', '--yes', `--https=${p}`, 'off'])).ok) { place = ''; save(); return true; }
    }
    clearTimeout(timer); if (!stopped) timer = setTimeout(() => clear().catch(() => {}), guardEvery);
    return false;
  })().finally(() => { clearing = null; });

  async function look(mine) {
    const still = () => on && mine === turn, bin = find();
    if (!bin) return show('install');
    const st = await json(bin, ['status', '--json']); if (!still()) return;
    if (!st?.BackendState || st.BackendState === 'NoState') { wake(); return show('open'); }
    if (st.BackendState === 'NeedsLogin') { wake(); return show('login', { url: link(st.AuthURL) }); }
    if (st.BackendState === 'NeedsMachineAuth') return show('approve');
    if (st.BackendState === 'Stopped') { wake(); return show('start'); }
    if (st.BackendState !== 'Running') return show('open');
    const dns = String(st.Self?.DNSName || '').replace(/\.$/, '').toLowerCase(), user = st.User?.[st.Self?.UserID]?.LoginName;
    if (!dns.endsWith('.ts.net')) return show('error', { message: 'Your computer has no name in Tailscale. Switch on MagicDNS on the DNS page of its admin console.' });
    if (!user || user === 'tagged-devices') return show('error', { message: 'This computer is logged in to Tailscale with a tag, not as a person, so I can\'t tell who is you.' });
    const config = await json(bin, ['serve', 'status', '--json']); if (!still()) return;
    if (!config) return show('error', { message: 'Tailscale did not say what it is serving. Is it up to date?' });
    let { ours, funnel, free } = readServe(config, dns, port);
    if (funnel) return funnelOn(funnel);
    if (place !== dns) { place = dns; save(); }                                // (written down first, so switching off always knows where to look)
    if (!ours) {
      if (!free) return show('error', { message: `Other apps already use ports ${PORTS.join(', ')} of your Tailscale address.` });
      if (step === 'https' && !st.CertDomains?.length && Date.now() - asked < 30_000) return;   // (still on Tailscale's page)
      if (step !== 'https') show('busy');
      asked = Date.now(); const r = await serve(bin, free); if (!still()) return;
      ours = readServe(await json(bin, ['serve', 'status', '--json']) || {}, dns, port).ours; if (!still()) return;
      if (!ours) return r.url ? show('https', { url: r.url }) : show('error', { message: (r.said || 'Tailscale did not say why.').slice(0, 400) });
    }
    const address = `https://${dns}${ours === 443 ? '' : `:${ours}`}`;
    if (remote.origin !== address || remote.user !== user.toLowerCase()) {
      remote.use(address, user); save();
      fetch(address).then((r) => r.body?.cancel()).catch(() => {});            // (the first visit makes the certificate, which takes a while: then the phone doesn't have to wait)
    }
    // Is there a phone or tablet of yours in the network yet?
    const pocket = Object.values(st.Peer || {}).some((p) => p.UserID === st.Self.UserID && /^(ios|android)$/i.test(p.OS));
    show('ready', { message: pocket ? '' : 'no phone' });
  }
  // All set: from now on only look whether somebody opened our line to the internet.
  async function guard(mine) {
    const bin = watched() && find(), config = bin && await json(bin, ['serve', 'status', '--json']);
    if (!on || mine !== turn || busy) return;
    const { funnel } = readServe(config || {}, place, port); if (funnel) funnelOn(funnel); else next();
  }
  function next() {
    clearTimeout(timer); timer = null; if (stopped) return;
    if (on && step === 'ready' && !message) timer = setTimeout(() => guard(turn), guardEvery);
    else if (on && step !== 'error') timer = setTimeout(() => (watched() ? tick() : next()), LOOK_EVERY);
  }
  function tick() {
    clearTimeout(timer);
    return busy ??= look(turn).catch((e) => show('error', { message: e.message })).finally(() => { busy = null; next(); });
  }

  try {
    const s = JSON.parse(readFileSync(file, 'utf8'));
    place = String(s.place || (s.address ? new URL(s.address).hostname : ''));
    if (s.on) { on = true; if (s.address) remote.use(s.address, s.user); step = remote.on ? 'ready' : 'busy'; }
  } catch {}
  return {
    info: () => ({ on, step: on ? step : '', url, message, address: remote.origin }),
    check: () => { if (on) tick(); else clear().catch(() => {}); },
    stop: () => { stopped = true; turn++; clearTimeout(timer); drop(); },                      // (the server stops: don't leave a "tailscale serve" waiting behind)
    async on() {
      if (!on) {
        on = true; turn++; opened = false; asked = 0; clearTimeout(timer);
        try { save(); } catch (e) { on = false; throw e; }
        await busy; await clearing?.catch(() => {}); if (!on) return;           // (first let switching off finish)
      }
      if (step === 'error' || !step) show('busy');
      tick();
    },
    async off() {
      on = false; turn++; clearTimeout(timer); drop(); remote.use('', ''); show('');   // (nobody gets in from here on, whatever goes wrong below)
      let unsaved = ''; try { save(); } catch (e) { unsaved = e.message; }
      const gone = await clear().catch(() => true);                             // (it is gone, only writing that down failed)
      if (on) return;
      if (unsaved) throw refuse(`Every phone is out now, but I could not save that, so they may come back after a restart: ${unsaved}`);
      if (!gone) throw refuse('Every phone is out now. Tailscale did not answer, so its address still leads here. I keep trying to remove that.');
    },
  };
}
