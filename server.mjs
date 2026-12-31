// Claude Pals server: serves the page, streams pet events (SSE), runs Claude Code headless,
// and REMEMBERS your pals (name, folder, Claude session, chat log, game save) across reloads and restarts.
// Zero dependencies. Binds to 127.0.0.1 only. API calls need the token printed at startup, or a phone that was paired (remote.mjs).
//
// Modes (PET_MODE): auto (default: same as Claude Code's auto mode, so your ~/.claude autoMode rules apply; Claude's classifier
//                   approves the safe things and only what it blocks shows you Allow / No buttons)
//                   ask (strict: reading is automatic, anything else shows you Allow / No buttons)
//                   edits (file edits are automatic, everything else still asks) · readonly (never asks, just says no)
// Env: PORT (4747) · PET_MODE (auto) · PET_CWD (home) · PET_TOKEN
//      PET_TIRED (70: a pal is burnt out when its memory is this % full)
//      PET_LOCATION (from your time zone: "latitude,longitude", for the real sunrise and sunset)
//      CLAUDE_BIN (claude) · PALS_HOME (~/.claude-pals, where state.json and standards.json live)
//      PALS_NO_UPDATE_CHECK (1: never look for a new version of Claude Pals or Claude Code)

import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat, mkdir, writeFile, rename, readdir, unlink } from 'node:fs/promises';
import { readFileSync, renameSync, realpathSync, readdirSync, statSync } from 'node:fs';
import { randomBytes, randomInt, randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { offerFor, covered } from './rules.mjs';
import { CHAPTERS, PAGES } from './public/guide.js';
import { openSignals, leftovers } from './leftovers.mjs';
import { writeReport, plainReport, cleanReport } from './report.mjs';
import { reviewFlow, changeFlow, checkAgain, cleanQuestion, savedFlow, flowBrief, stepMessage, saysDone, saysBad, planChanges, withoutDone, isOpen, isReady, isOver, REMINDER } from './flow.mjs';
import { STATUS_QUESTION, wrapPass, cleanForm, savedForm, plainForm, groupRecord, writeGroupReport } from './group.mjs';
import { cleanTodos, mergeTodos, todosRecord, handoverJob, MAX_NOTE } from './todos.mjs';
import { scout, cleanCandidate, asSolo, hiredPrompt, cleanBrain, cleanSubject, cleanStandards, MAX_STANDARDS, MAX_SUBJECTS, MAX_PLAN, EVERYONE } from './manager.mjs';
import { cleanPay, notePay, noteSide, payOf } from './pay.mjs';
import { SERVER as MAIL_SERVER, LIST_TOOL, SEND_TOOL, wrapMail, answerRpc } from './mail.mjs';
import { createThemes, DEFAULT_THEME, WORLDS } from './themes.mjs';
import { SHOPS, YARD_HATS, cleanGear, itemFits, itemKnown, itemOf, worldPrice, THEME_PRICE } from './public/items.js';
import { parsePlace, zonePlace } from './place.mjs';
import { createUpdates, newsTour, tldr } from './update.mjs';
import { KINDS as FACE_KINDS, faceOk, faceKnown, speciesOf } from './public/face.js';
import { rollEgg } from './public/eggs.js';
import { tagNote } from './public/tags.js';
import { createRemote, renew, NO_COOKIE } from './remote.mjs';
import { createSetup } from './tailscale.mjs';
import { createClaude } from './claude.mjs';
import { createLimits, askUsage } from './limits.mjs';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4747);
const TOKEN = process.env.PET_TOKEN || randomBytes(16).toString('hex');
delete process.env.PET_TOKEN;                                                  // (so a pal doesn't simply get it, and with it the Allow button of its own cards)
const MODE = ['ask', 'edits', 'readonly', 'auto'].includes(process.env.PET_MODE) ? process.env.PET_MODE : 'auto';
const DEFAULT_CWD = process.env.PET_CWD || os.homedir();
const CLAUDE_BIN = process.env.CLAUDE_BIN || 'claude';
const TIRED_AT = Number(process.env.PET_TIRED) > 0 ? Math.min(100, Number(process.env.PET_TIRED)) : 70;   // % of the context window
const PLACE = parsePlace(process.env.PET_LOCATION) || zonePlace(Intl.DateTimeFormat().resolvedOptions().timeZone);
const PALS_HOME = process.env.PALS_HOME || path.join(os.homedir(), '.claude-pals');
const STATE_FILE = path.join(PALS_HOME, 'state.json');
const STANDARDS_FILE = path.join(PALS_HOME, 'standards.json');
const MAX_PETS = 12, MAX_LOG = 200, MAX_ENTRY = 100_000, LOG_BUDGET = 800_000; // per message, and total characters kept per pal

// What a pet may do without asking. Headless mode cannot show permission prompts,
// so anything not allowed here is denied and the pet tells you so.
const ALLOWED_TOOLS = [
  'Read', 'Grep', 'Glob', 'WebSearch', 'WebFetch',
  'Bash(ls:*)', 'Bash(pwd)', 'Bash(git status:*)', 'Bash(git log:*)', 'Bash(git diff:*)',
  LIST_TOOL,
];
const HATS = ['none', 'bow', 'party', 'top', 'crown', 'glasses', 'flowers', 'wizard', 'tiara', 'beret', 'sunhat', 'witch', 'santa', 'headphones', 'shades', 'beanie', 'halo', 'sprout', ...YARD_HATS.map(([id]) => id)];
// Looks 0-7 are girls, 8-15 boys (same order as LOOKS in public/pet.js). Boys start in a tee and shorts, girls in a dress.
const LOOK_COUNT = 16;
const isBoyPalette = (n) => (((n % LOOK_COUNT) + LOOK_COUNT) % LOOK_COUNT) >= LOOK_COUNT / 2;
const randomLook = () => {   // any look, but not one another pal already has (there are more looks than MAX_PETS)
  const used = new Set([...pets.values()].map((p) => p.palette % LOOK_COUNT));
  const free = Array.from({ length: LOOK_COUNT }, (_, i) => i).filter((i) => !used.has(i));
  return free.length ? free[randomInt(free.length)] : randomInt(LOOK_COUNT);
};
const OUTFITS = ['dress', 'tee', 'sailor', 'overalls', 'hoodie', 'tutu', 'raincoat', 'apron', 'cape'];

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, 'public');
const USER_THEMES = path.join(PALS_HOME, 'themes');
const themes = createThemes(path.join(here, 'themes'), USER_THEMES);
const NAMES = ['Mochi', 'Biscuit', 'Pudding', 'Waffles', 'Boba', 'Noodle', 'Pixel', 'Sprinkles', 'Muffin', 'Pickle', 'Tofu', 'Bean'];
const ACTION_TEXT = { read: '📖 Reading', search: '🔍 Searching', edit: '🔨 Editing', run: '💻 Running', web: '🔭 Looking online' };

const pets = new Map();
const clients = new Set();
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// ---------- saved state ----------
let state = { save: null, known: {}, knownLast: null, alerts: true, theme: DEFAULT_THEME, looks: {}, worlds: [], themes: [], weather: true, rules: [], groups: [], folders: [], journal: [], todos: [] };   // groups: [{id, name, color}] pals can be put in (pet.group is the id)   // rules: what "Always allow" saved (see rules.mjs)
// folders: where new pals were sent, newest first, to pick again in the page
const MAX_FOLDERS = 12;
const cleanFolders = (list) => [...new Set((Array.isArray(list) ? list : []).filter((f) => typeof f === 'string' && path.isAbsolute(f) && f !== DEFAULT_CWD))].slice(0, MAX_FOLDERS);
const showFolders = () => state.folders.map((f) => (f === os.homedir() || f.startsWith(os.homedir() + path.sep) ? `~${f.slice(os.homedir().length)}` : f));
const fullPath = (f) => path.resolve(String(f).replace(/^~(?=$|\/)/, os.homedir()));
function setFolders(list) { state.folders = cleanFolders(list); persistSoon(); emit({ type: 'folders', folders: showFolders() }); }
// journal: one line for every finished turn (what was asked, what came back), kept for a week, so /summarize can also tell about pals that are gone
const JOURNAL_DAYS = 7, MAX_JOURNAL = 400;
const cleanJournal = (list) => (Array.isArray(list) ? list : []).filter((e) => e && Number.isFinite(e.at) && typeof e.pal === 'string').slice(-MAX_JOURNAL)
  .map((e) => ({ at: e.at, palId: String(e.palId ?? '').slice(0, 20), pal: e.pal.slice(0, 30), role: String(e.role ?? '').slice(0, 60), group: String(e.group ?? '').slice(0, 30), cwd: String(e.cwd ?? '').slice(0, 300), ask: String(e.ask ?? '').slice(0, 500), answer: String(e.answer ?? '').slice(0, 1500), ok: e.ok !== false }));
const MAX_GROUPS = 12, MAX_PASSED = 60;
const GROUP_COLORS = ['#ff7eb0', '#5aa7ff', '#3fc88a', '#ffb347', '#a98bff', '#ff8a5c', '#2fc4c4', '#b7c93a'];
const cleanGroupName = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
const tellGroups = () => emit({ type: 'groups', groups: state.groups.map(showGroup), pets: Object.fromEntries([...pets.values()].map((q) => [q.id, q.group || ''])) });
function makeGroup(name, color) {
  const g = { id: randomUUID().slice(0, 8), name, color: GROUP_COLORS.includes(color) ? color : GROUP_COLORS.find((c) => !state.groups.some((x) => x.color === c)) || GROUP_COLORS[state.groups.length % GROUP_COLORS.length] };
  state.groups.push(g);
  return g;
}
const cleanGroups = (list) => (Array.isArray(list) ? list : []).filter((g) => g && typeof g.id === 'string' && cleanGroupName(g.name))
  .slice(0, MAX_GROUPS).map((g) => ({ id: g.id.slice(0, 12), name: cleanGroupName(g.name), color: GROUP_COLORS.includes(g.color) ? g.color : GROUP_COLORS[0],
    ...(g.auto === true ? { auto: true } : {}), ...(savedForm(g.report) ? { report: savedForm(g.report) } : {}), ...(Array.isArray(g.passed) ? { passed: g.passed.map(String).slice(-MAX_PASSED) } : {}), ...(savedFlow(g.flow) ? { flow: savedFlow(g.flow) } : {}) }));   // (see "how a group is doing" and "the workflow")

// What Claude itself reported (in its init message) the last time it ran in a folder: every usable
// slash command, which of those are skills, and the installed plugins. Powers the "/" autocomplete.
function cleanKnown(e) {
  const strs = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.length < 200).slice(0, 500) : []);
  return {
    at: Number(e?.at) || Date.now(), slash: strs(e?.slash), skills: strs(e?.skills),
    plugins: (Array.isArray(e?.plugins) ? e.plugins : []).filter((p) => typeof p?.name === 'string' && typeof p?.path === 'string').slice(0, 60).map((p) => ({ name: p.name, path: p.path })),
  };
}
function noteKnown(cwd, msg) {
  const terminalOnly = new Set(Array.isArray(msg.terminal_slash_commands) ? msg.terminal_slash_commands : []);
  const e = cleanKnown({ slash: (msg.slash_commands || []).filter((n) => !terminalOnly.has(n)), skills: msg.skills, plugins: msg.plugins });
  state.known[cwd] = e; state.knownLast = cwd;
  const keys = Object.keys(state.known).sort((a, b) => state.known[a].at - state.known[b].at);
  for (const k of keys.slice(0, Math.max(0, keys.length - 20))) delete state.known[k];
}

// What you tried (your stamps), were told and have read in the guide book: only pages that exist (public/guide.js)
function cleanGuide(g) {
  if (!g || typeof g !== 'object') return null;
  const some = (list, all) => (Array.isArray(list) ? all.map((x) => x.id).filter((id) => list.includes(id)) : []);
  return { stamps: some(g.stamps, PAGES), told: some(g.told, PAGES), full: some(g.full, CHAPTERS), pages: some(g.pages, PAGES), tips: g.tips !== false, hi: g.hi === true };
}

function cleanSave(s) {
  const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d);
  const owned = Array.isArray(s?.owned) ? [...new Set(s.owned.filter((h) => HATS.includes(h)))] : [];
  if (!owned.includes('none')) owned.unshift('none');
  const wardrobe = Array.isArray(s?.wardrobe) ? [...new Set(s.wardrobe.filter((o) => OUTFITS.includes(o)))] : [];
  if (!wardrobe.includes('dress')) wardrobe.unshift('dress');
  const face = Array.isArray(s?.face) ? [...new Set(s.face.filter((k) => typeof k === 'string' && faceKnown(k)))] : [];
  const gear = Array.isArray(s?.gear) ? [...new Set(s.gear.filter((k) => typeof k === 'string' && itemKnown(k)))] : [];   // things of a world: "robot:top:siren"
  return {
    wardrobe, face, gear, guide: cleanGuide(s?.guide),
    xp: num(s?.xp, 0, 1e9, 0), coins: num(s?.coins, 0, 1e9, 0), tasks: num(s?.tasks, 0, 1e9, 0), joy: num(s?.joy, 0, 100, 70),
    hat: HATS.includes(s?.hat) && owned.includes(s.hat) ? s.hat : 'none', owned,
  };
}

// A pal's eyes, nose and mouth: only things its kind may wear, otherwise its own.
function faceOf(p, palette) {
  const sp = speciesOf(palette), boy = isBoyPalette(palette), out = {};
  for (const k of FACE_KINDS) out[k] = faceOk(k, p?.[k], sp, boy) ? p[k] : 'default';
  return out;
}

function newRuntime(p) {
  return { ...p, locks: new Map(), proc: null, gotResult: false, lostSession: false, tools: 0, children: new Set(), kids: new Map(), pending: new Map(), btw: new Map(), last: null, asks: new Map(), always: new Set(), friends: new Set(), mailKey: randomBytes(16).toString('hex'),
    trip: false, away: false, rested: false, bgTasks: 0, held: null, stdinOpen: false, sent: 0, echoed: 0, queued: [], followups: [], between: false, direct: 0, interrupting: false, stopping: false, resting: false, waiters: new Map(), grace: null, waiting: p.waiting || [], stoppedOn: p.stoppedOn || null };
}

function loadState() {
  let raw;
  try { raw = readFileSync(STATE_FILE, 'utf8'); } catch { return; } // first run
  try {
    const d = JSON.parse(raw);
    state.save = d.save ? cleanSave(d.save) : null;
    state.alerts = d.alerts !== false;
    state.theme = typeof d.theme === 'string' ? d.theme : DEFAULT_THEME;
    for (const w of Object.keys(WORLDS)) if (typeof d.looks?.[w] === 'string') state.looks[w] = d.looks[w].slice(0, 100);   // the theme you had last in each world
    state.weather = d.weather !== false;
    state.worlds = Array.isArray(d.worlds) ? Object.keys(WORLDS).filter((w) => d.worlds.includes(w)) : ['yard'];   // (whoever was here before there were worlds has the Yard)
    state.themes = (Array.isArray(d.themes) ? d.themes : ['autumn', 'beach', 'night']).filter((x) => typeof x === 'string' && x.length <= 100).slice(0, 200);   // the ones you bought (whoever was here before they cost anything keeps the ones there were)
    state.groups = cleanGroups(d.groups);
    state.journal = cleanJournal(d.journal);
    state.todos = cleanTodos(d.todos); report = savedReport(d.report);
    limits.load(d.limits);
    state.rules = Array.isArray(d.rules) ? [...new Set(d.rules.filter((r) => typeof r === 'string' && r.length < 200))].slice(0, 300) : [];
    if (d.known && typeof d.known === 'object') for (const [cwd, e] of Object.entries(d.known).slice(0, 20)) state.known[cwd] = cleanKnown(e);
    state.knownLast = typeof d.knownLast === 'string' && state.known[d.knownLast] ? d.knownLast : null;
    for (const p of Array.isArray(d.pets) ? d.pets.slice(0, MAX_PETS) : []) {
      if (typeof p?.id !== 'string' || typeof p.name !== 'string' || typeof p.cwd !== 'string') continue;
      const log = Array.isArray(p.log) ? p.log.filter((e) => e && typeof e.text === 'string' && typeof e.kind === 'string').slice(-MAX_LOG) : [];
      const pet = newRuntime({
        id: p.id, name: p.name.slice(0, 30), role: typeof p.role === 'string' ? p.role.slice(0, 60) : '', cwd: p.cwd, sessionId: typeof p.sessionId === 'string' ? p.sessionId : null,
        palette: Number.isInteger(p.palette) ? p.palette : 0, busy: false,
        // each pal has its own outfit; pals saved before that existed keep the one shared hat they used to wear
        hat: HATS.includes(p.hat) ? p.hat : p.hat === undefined && HATS.includes(state.save?.hat) ? state.save.hat : 'none',
        outfit: OUTFITS.includes(p.outfit) ? p.outfit : 'dress',
        ...faceOf(p, Number.isInteger(p.palette) ? p.palette : 0), gear: cleanGear(p.gear),
        created: Number(p.created) || Date.now(), lastActive: Number(p.lastActive) || Date.now(), log,
        group: state.groups.some((g) => g.id === p.group) ? p.group : '',
        special: SPECIAL.includes(p.special) ? p.special : '',
        brain: cleanBrain(p.brain), pay: cleanPay(p.pay), jobs: Number(p.jobs) || 0, model: typeof p.model === 'string' ? p.model : '',
        ctx: Number(p.ctx) || 0, window: Number(p.window) || 0,
        waiting: (Array.isArray(p.waiting) ? p.waiting : []).filter((w) => typeof w?.text === 'string').map((w) => ({ text: w.text, images: Array.isArray(w.images) ? w.images : [] })),
        stoppedOn: Number.isFinite(p.stoppedOn?.at) ? { at: p.stoppedOn.at, step: String(p.stoppedOn.step || '').slice(0, 200) } : null,
      });
      if (p.busy) pet.log.push({ kind: 'err', text: 'I was in the middle of a task when the server stopped. Ask me again!', unread: true });
      pets.set(pet.id, pet);
    }
    for (const s of state.groups.flatMap((g) => g.flow?.steps || [])) if (s.state === 'doing' && !pets.get(s.who)?.waiting.length) s.state = 'stopped';   // (cut off by the restart)
    // saved before folders were remembered: start with the ones your pals work in
    state.folders = cleanFolders(Array.isArray(d.folders) ? d.folders : [...pets.values()].sort((a, b) => b.created - a.created).map((p) => p.cwd));
    console.log(`   Remembered ${pets.size} pal${pets.size === 1 ? '' : 's'} from ${STATE_FILE}`);
  } catch (e) {
    const bad = `${STATE_FILE}.corrupt-${Date.now()}`;
    try { renameSync(STATE_FILE, bad); } catch {}
    console.error(`   Could not read saved pals (${e.message}); moved the file to ${bad} and starting fresh.`);
  }
}

const serialize = () => JSON.stringify({
  version: 1, save: state.save, known: state.known, knownLast: state.knownLast, alerts: state.alerts, theme: state.theme, looks: state.looks, worlds: state.worlds, themes: state.themes, weather: state.weather, rules: state.rules, groups: state.groups, folders: state.folders, journal: state.journal, todos: state.todos, report: report?.phase === 'ready' ? report : null, limits: limits.saved(),
  pets: [...pets.values()].map((p) => ({ id: p.id, name: p.name, role: p.role, cwd: p.cwd, sessionId: p.sessionId, palette: p.palette, hat: p.hat, outfit: p.outfit, eyes: p.eyes, nose: p.nose, mouth: p.mouth, skin: p.skin, hair: p.hair, laptop: p.laptop, book: p.book, glass: p.glass, hammer: p.hammer, flash: p.flash, gear: p.gear, group: p.group || '', special: p.special || '', brain: p.brain, pay: p.pay, jobs: p.jobs, model: p.model || '', ctx: p.ctx || 0, window: p.window || 0, waiting: p.waiting, stoppedOn: p.stoppedOn, busy: p.busy, created: p.created, lastActive: p.lastActive, log: p.log })),
});
let writing = Promise.resolve(), saveTimer;
let handedOver = false;   // a newer server runs now (see restart), and the saved state is its
function persistSoon() {
  if (handedOver) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { writing = writing.then(persistNow); }, 300);
}
async function persistNow() {
  try {
    await mkdir(PALS_HOME, { recursive: true, mode: 0o700 });
    const tmp = `${STATE_FILE}.tmp`;
    await writeFile(tmp, serialize(), { mode: 0o600 });
    await rename(tmp, STATE_FILE);
    return true;
  } catch (e) { console.error('could not save pals:', e.message); return false; }
}

// ---------- helpers ----------
const emit = (ev, to = () => true) => {
  const line = `data: ${JSON.stringify(ev)}\n\n`;
  for (const res of clients) if (to(res)) send(res, line);
  if (ev.type !== 'blocked') setImmediate(tellWhy);                            // (everything that starts or ends work is an event, so this is the moment to look)
};
// A phone that fell asleep can keep its line open without reading. Don't pile up events for it: it gets everything again when it comes back.
const MAX_BEHIND = 8_000_000;
function send(res, line) { if (res.writableLength > MAX_BEHIND + (res.helloSize || 0)) { clients.delete(res); res.destroy(); } else res.write(line); }
const fail = (status, message) => Object.assign(new Error(message), { status });

function addLog(pet, kind, text, extra = {}) {
  const mail = (kind === 'pet' || kind === 'err') && !extra.actor;                // the pal talking to you (not its steps, or its helpers): unread until you see it in the Log
  const status = pet.status && kind === 'pet' && !extra.actor;                    // only told its group how it is going: no news, and not what it said about its work
  const entry = { kind, text: clip(String(text), MAX_ENTRY), ...(status ? { status: true } : mail ? { unread: true } : {}), ...extra };
  pet.log.push(entry);
  if (pet.log.length > MAX_LOG) pet.log.shift();
  let total = 0; for (const e of pet.log) total += e.text.length;
  while (total > LOG_BUDGET && pet.log.length > 1) total -= pet.log.shift().text.length; // oldest go first, never the newest
  emit({ type: 'log', petId: pet.id, entry });
  persistSoon();
}

function markRead(pet) {
  const news = pet.log.filter((e) => e.unread);
  if (!news.length) return;
  for (const e of news) delete e.unread;
  emit({ type: 'read', petId: pet.id }); persistSoon();
}

// ---------- desktop pings (macOS) ----------
// So a pal that needs you doesn't sit waiting while you're in another app. Sent by the server (not the browser), so
// it works with Chrome hidden or closed. Skipped while you're looking at the page.
const IS_MAC = process.platform === 'darwin';
const DRYRUN = !!process.env.PALS_NOTIFY_DRYRUN;   // tests: print instead of showing
const NOTIFY_FILE = path.join(PALS_HOME, 'notify.txt');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let presence = { focused: false, at: 0 };           // the page reports whether it is focused
const present = () => presence.focused && Date.now() - presence.at < 30_000;
const oneLine = (s, n) => clip(String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim(), n);
const pings = []; let pinging = false;

function desktopNotify(title, body, { force = false, always = false } = {}) {   // always: also when alerts are off
  if (!IS_MAC || (!state.alerts && !always)) return;
  if (!force && present()) return;                  // you're looking right at it
  pings.push({ title: oneLine(title, 80), body: oneLine(body, 220) || 'Take a look!' });
  pump();
}
async function pump() {
  if (pinging) return;
  pinging = true;
  try { while (pings.length) { await showPing(pings.shift()); await sleep(1700); } } finally { pinging = false; }
}
async function showPing({ title, body }) {
  if (DRYRUN) { console.log(`[ping] ${title} | ${body}`); return; }
  // Preferred: the "Claude Pals" app posts it, so it carries the cat icon and clicking it opens the page.
  try {
    await mkdir(PALS_HOME, { recursive: true, mode: 0o700 });
    await writeFile(NOTIFY_FILE, `${title}\n${body}\n`, { mode: 0o600 });
    spawn('open', ['-g', '-a', 'Claude Pals'], { stdio: 'ignore' }).on('error', () => {});
    for (let i = 0; i < 12; i++) { await sleep(250); if (!(await stat(NOTIFY_FILE).catch(() => null))) return; } // the app picked it up
  } catch {}
  await unlink(NOTIFY_FILE).catch(() => {});
  // Fallback: plain osascript (shows as "Script Editor"). The text goes in as arguments, never spliced into code.
  spawn('osascript', ['-e', 'on run argv', '-e', 'display notification (item 2 of argv) with title (item 1 of argv) sound name "Glass"', '-e', 'end run', '--', title, body], { stdio: 'ignore' }).on('error', () => {});
}
// A pal still waiting on you: nudge again later (cleared as soon as you answer).
function armReminder(pet, ask, n = 0) {
  ask.remind = setTimeout(() => {
    if (!pet.asks.has(ask.id)) return;
    desktopNotify(`⏳ ${pet.name} is still waiting for you`, ask.kind === 'question' ? ask.questions[0]?.question : `Needs your OK to ${ask.title}`);
    if (n + 1 < REMIND_GAPS.length) armReminder(pet, ask, n + 1);
  }, REMIND_GAPS[n]);
}

function authed(req, url) {
  const t = String(req.headers['x-pet-token'] || url.searchParams.get('t') || '');
  const a = Buffer.from(t), b = Buffer.from(TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
}
// Blocks DNS-rebinding and cross-site requests from other web pages, and everything from outside unless you turned that on.
const remote = createRemote({ port: PORT, file: path.join(PALS_HOME, 'phones.json'),
  onChange: (gone) => { for (const res of clients) if (gone.includes(res.phone)) { clients.delete(res); res.end(); } tellPhones(); } });
const tellPhones = () => emit({ type: 'phones', ...phoneInfo() }, (res) => !res.phone);
let phoneSetup = null;                                                         // (it switches remote on while it is being made)
const phoneInfo = () => ({ remote: phoneSetup?.info() || { on: false }, phones: remote.list() });
phoneSetup = createSetup({ port: PORT, file: path.join(PALS_HOME, 'phone.json'), remote, watched: () => clients.size > 0, onChange: tellPhones });
// What only makes sense when you sit at the laptop: windows that open there, a restart you can't fix from afar, and who else may come in.
const LAPTOP_ONLY = new Set(['/api/terminal', '/api/news/update', '/api/claude', '/api/claude/update', '/api/alerts/test', '/api/phone/switch', '/api/phone/code', '/api/phone/forget']);

function readJson(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(fail(413, 'too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(Object(JSON.parse(Buffer.concat(chunks).toString() || '{}') ?? {})); } catch { reject(fail(400, 'bad json')); } });
    req.on('error', reject);
  });
}

const TOOL_ACTION = {
  Read: 'read', Grep: 'search', Glob: 'search', NotebookRead: 'read',
  Edit: 'edit', MultiEdit: 'edit', Write: 'edit', NotebookEdit: 'edit',
  Bash: 'run', BashOutput: 'run', WebSearch: 'web', WebFetch: 'web',
  TodoWrite: 'think', ExitPlanMode: 'think',
};
const base = (p) => (typeof p === 'string' ? path.basename(p) : '');
function describeTool(name, input = {}) {
  const c = (s, n = 48) => clip(String(s), n);
  switch (name) {
    case 'Read': case 'Edit': case 'MultiEdit': case 'Write': return base(input.file_path);
    case 'NotebookEdit': return base(input.notebook_path);
    case 'Grep': case 'Glob': return c(input.pattern || '');
    case 'Bash': return c(input.command || '');
    case 'WebSearch': return c(input.query || '');
    case 'WebFetch': return c(input.url || '');
    default: return '';
  }
}

// ---------- skills & commands (for the "/" autocomplete) ----------
// Names come from what Claude reported on its last run; descriptions come from the SKILL.md / command files.
function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta = {}, lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v === '' || /^[>|][+-]?$/.test(v)) { // YAML block text continues on the indented lines below
      const parts = [];
      while (i + 1 < lines.length && /^\s+\S|^\s*$/.test(lines[i + 1])) parts.push(lines[++i].trim());
      v = parts.join(' ').trim();
    }
    meta[kv[1]] = v.replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  return { meta, body: text.slice(m[0].length) };
}
const listDir = (d) => readdir(d, { withFileTypes: true }).catch(() => []);
const head = (f) => readFile(f, 'utf8').then((t) => t.slice(0, 8000)).catch(() => null);

async function scanSkills(dir, prefix, source, out) {
  for (const e of await listDir(dir)) {
    if (!e.isDirectory() && !e.isSymbolicLink()) continue;
    const text = await head(path.join(dir, e.name, 'SKILL.md'));
    if (text == null) continue;
    const { meta } = parseFrontmatter(text);
    out.push({ name: (prefix ? `${prefix}:` : '') + (meta.name || e.name), desc: clip(meta.description || '', 220), kind: 'skill', source });
  }
}
async function scanCommands(dir, prefix, source, out, sub = [], depth = 0) {
  for (const e of await listDir(path.join(dir, ...sub))) {
    if (e.isDirectory() && depth < 3) { await scanCommands(dir, prefix, source, out, [...sub, e.name], depth + 1); continue; }
    if (!e.isFile() || !e.name.endsWith('.md')) continue;
    const text = await head(path.join(dir, ...sub, e.name));
    if (text == null) continue;
    const { meta, body } = parseFrontmatter(text);
    const first = body.split(/\r?\n/).map((l) => l.replace(/^#+\s*/, '').trim()).find(Boolean) || '';
    out.push({ name: (prefix ? `${prefix}:` : '') + [...sub, e.name.slice(0, -3)].join(':'), desc: clip(meta.description || first, 220), kind: 'command', source });
  }
}
async function fallbackPlugins() { // before Claude has run once: find the newest version of each installed plugin
  const found = [], root = path.join(os.homedir(), '.claude', 'plugins', 'cache');
  for (const market of await listDir(root)) for (const plugin of await listDir(path.join(root, market.name))) {
    if (!plugin.isDirectory()) continue;
    const versions = (await listDir(path.join(root, market.name, plugin.name))).filter((v) => v.isDirectory()).map((v) => v.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (versions.length) found.push({ name: plugin.name, path: path.join(root, market.name, plugin.name, versions.at(-1)) });
  }
  return found;
}
const BUILTIN_DESC = {
  manager: 'Give the manager a job: it proposes up to 3 pals for it, and you hire one',
  btw: 'Ask a quick side question without interrupting the task', explain: 'Open the guide book. Add a word to go straight to a page, like /explain phone', update: 'How is the group of this pal doing? What waits for you, what comes next, and who does what', summarize: 'The manager tells you in short, plain words what got done today and what needs you', compact: 'Send the pal on vacation: sum up the conversation to free up its memory', context: 'See what is using up the context window', cost: 'Show usage and cost',
  init: 'Create a CLAUDE.md for this project', clear: 'Start over with an empty conversation', model: 'Pick the model', mcp: 'Show connected MCP servers',
  allowed: 'See or undo what you told pals to always allow', agents: 'Manage sub-agents', memory: 'Edit memory files', review: 'Review a pull request', 'security-review': 'Security review of the pending changes',
};
const SOURCE_RANK = { project: 0, yours: 1, 'built-in': 3 };

async function listCommands(cwd) {
  const claudeDir = path.join(os.homedir(), '.claude');
  const exact = state.known[cwd] || null;
  const known = exact || state.known[state.knownLast] || null;
  const plugins = known?.plugins.length ? known.plugins : await fallbackPlugins();
  const found = [];
  await scanSkills(path.join(claudeDir, 'skills'), '', 'yours', found);
  await scanCommands(path.join(claudeDir, 'commands'), '', 'yours', found);
  await scanSkills(path.join(cwd, '.claude', 'skills'), '', 'project', found);
  await scanCommands(path.join(cwd, '.claude', 'commands'), '', 'project', found);
  for (const pl of plugins) {
    await scanSkills(path.join(pl.path, 'skills'), pl.name, pl.name, found);
    await scanCommands(path.join(pl.path, 'commands'), pl.name, pl.name, found);
  }
  const byName = new Map();
  for (const c of found) if (!byName.has(c.name)) byName.set(c.name, c);
  for (const n of known?.slash || []) {
    if (byName.has(n)) continue;
    const isSkill = known.skills.includes(n);
    byName.set(n, { name: n, desc: BUILTIN_DESC[n] || '', kind: isSkill ? 'skill' : 'builtin', source: n.includes(':') ? n.split(':')[0] : isSkill ? 'claude.ai' : 'built-in' });
  }
  let list = [...byName.values()];
  if (exact) { const real = new Set(exact.slash); list = list.filter((c) => real.has(c.name)); } // hide stale / disabled ones
  if (!list.some((c) => c.name === 'allowed')) list.push({ name: 'allowed', desc: BUILTIN_DESC.allowed, kind: 'builtin', source: 'built-in' });
  for (const n of ['explain', 'summarize', 'update', 'manager']) if (!list.some((c) => c.name === n)) list.push({ name: n, desc: BUILTIN_DESC[n], kind: 'builtin', source: 'built-in' });   // answered by Claude Pals itself
  if (!list.some((c) => c.name === 'btw')) list.push({ name: 'btw', desc: BUILTIN_DESC.btw, kind: 'builtin', source: 'built-in' });   // pals answer this one themselves
  const rank = (c) => (c.kind === 'builtin' ? 3 : SOURCE_RANK[c.source] ?? 2);
  return list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

// ---------- running Claude Code ----------
// ---------- permission requests (the Allow / No buttons) ----------
const FILE_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit']);
const ASK_TIMEOUT_MS = 30 * 60_000;
const REMIND_GAPS = process.env.PALS_REMIND_MS ? [Number(process.env.PALS_REMIND_MS)] : [3 * 60_000, 7 * 60_000, 10 * 60_000]; // nudges at 3, 10 and 20 minutes

function describeAsk(tool, input = {}) {
  const j = (v, n) => clip(typeof v === 'string' ? v : JSON.stringify(v, null, 1) ?? '', n);
  const file = input.file_path || input.notebook_path, name = base(file);
  switch (tool) {
    case 'Edit': return { title: `edit ${name}`, body: `${file}\n\n− ${j(input.old_string ?? '', 1500)}\n+ ${j(input.new_string ?? '', 1500)}` };
    case 'MultiEdit': {
      const e = Array.isArray(input.edits) ? input.edits : [];
      return { title: `edit ${name} (${e.length} changes)`, body: `${file}\n\n${e.slice(0, 4).map((x) => `− ${j(x.old_string ?? '', 300)}\n+ ${j(x.new_string ?? '', 300)}`).join('\n\n')}${e.length > 4 ? `\n\n… and ${e.length - 4} more` : ''}` };
    }
    case 'Write': { const c = String(input.content ?? ''); return { title: `write ${name}`, body: `${file}\n(${c.length} characters)\n\n${clip(c, 1500)}` }; }
    case 'NotebookEdit': return { title: `edit notebook ${name}`, body: String(file) };
    case 'Bash': { // shown in full so nothing can hide at the end of a long command
      const c = String(input.command ?? '');
      return { title: 'run a command', body: c.length > 4000 ? `${c.slice(0, 4000)}\n\n⚠️ ${c.length - 4000} more characters are not shown. Say no if unsure.` : c };
    }
    case 'WebFetch': { let host = ''; try { host = new URL(input.url).hostname; } catch {} return { title: `open ${host || 'a web page'}`, body: `${input.url}\n\n${j(input.prompt ?? '', 500)}` }; }
    case 'WebSearch': return { title: 'search the web', body: j(input.query ?? '', 500) };
    case SEND_TOOL: return { title: `message ${oneLine(input.to, 30)}`, body: j(input.message ?? '', 4000) };
    case 'Task': case 'Agent': return { title: 'call a helper', body: j(input.description ?? input.prompt ?? '', 800) };
    default: return { title: `use ${tool.replace(/^mcp__/, '').replace(/__/g, ' → ')}`, body: j(input, 1500) };
  }
}

// "Always allow edits" is only ever offered for files inside the pal's own folder, and never for
// git/Claude/editor config or .env files (those can run code or hold secrets).
function realish(p) {
  const rest = []; let cur = p;
  for (;;) {
    try { return path.join(realpathSync(cur), ...rest.reverse()); } catch {
      const up = path.dirname(cur); if (up === cur) return p;
      rest.push(path.basename(cur)); cur = up;
    }
  }
}
function pathOk(pet, input = {}) {
  const f = input.file_path || input.notebook_path;
  if (typeof f !== 'string') return false;
  const abs = realish(path.resolve(pet.cwd, f)), root = realish(pet.cwd).replace(/\/+$/, '');
  if (!abs.startsWith(root + path.sep)) return false;
  const rel = abs.slice(root.length + 1);
  return !/(^|\/)(\.git|\.claude|\.vscode|\.idea)(\/|$)/.test(rel) && !/^\.env/.test(path.basename(abs));
}
const publicAsk = (a) => ({ id: a.id, tool: a.tool, kind: a.kind || 'permission', title: a.title, body: a.body, canAlways: a.canAlways, alwaysLabel: a.alwaysLabel, questions: a.questions });

// AskUserQuestion is the terminal's multiple-choice question tool (skills use it for their "questions" steps).
// We answer it by handing back `answers`: question text -> chosen label (several labels joined by ", ", or free text).
function cleanAnswers(ask, raw) {
  if (!Array.isArray(raw) || raw.length !== ask.questions.length) return null;
  const out = raw.map((a) => (Array.isArray(a) ? a.map((x) => String(x).slice(0, 2000)).slice(0, 12) : String(a ?? '').slice(0, 2000)));
  return out.every((a) => (Array.isArray(a) ? a.length > 0 && a.every((x) => x.trim()) : a.trim())) ? out : null;
}

function onPermissionRequest(pet, msg) {
  const req = msg.request, id = msg.request_id, tool = String(req.tool_name || ''), input = req.input || {};
  const reply = (response) => {
    try { pet.proc?.stdin.write(JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: id, response } }) + '\n'); } catch {}
  };
  if (tool === 'AskUserQuestion') {
    const raw = Array.isArray(input.questions) ? input.questions.slice(0, 4) : [];
    if (!raw.length) { reply({ behavior: 'deny', message: 'No questions were given.' }); return; }
    const questions = raw.map((q) => ({
      question: String(q?.question ?? '').slice(0, 600), header: String(q?.header ?? '').slice(0, 40), multi: !!q?.multiSelect,
      options: (Array.isArray(q?.options) ? q.options : []).slice(0, 8).map((o) => ({ label: String(o?.label ?? '').slice(0, 150), description: String(o?.description ?? '').slice(0, 300) })),
    }));
    const ask = { id, tool, kind: 'question', title: 'answer a question', body: '', questions, input, reply, canAlways: false,
      timer: setTimeout(() => settleAsk(pet, id, 'deny', 'Nobody answered in time.'), ASK_TIMEOUT_MS) };
    pet.asks.set(id, ask);
    emit({ type: 'ask', petId: pet.id, ask: publicAsk(ask) });
    addLog(pet, 'tool', `🙋 Asked you: ${clip(questions[0].question, 120)}`);
    desktopNotify(`🙋 ${pet.name} has a question for you`, questions[0].question);
    armReminder(pet, ask);
    return;
  }
  const d = describeAsk(tool, input);
  if (FILE_TOOLS.has(tool) && pet.always.has(tool) && pathOk(pet, input)) {
    reply({ behavior: 'allow', updatedInput: input });
    addLog(pet, 'tool', `✅ Auto-allowed: ${d.title}`);
    return;
  }
  if (covered(tool, input, new Set(state.rules))) {                          // you said "always" to this kind of thing before
    reply({ behavior: 'allow', updatedInput: input });
    if (tool !== SEND_TOOL) addLog(pet, 'tool', `✅ Auto-allowed (your rule): ${d.title}`);
    return;
  }
  const mailTo = tool === SEND_TOOL ? findPal(input.to, pet) : null;
  if (tool === SEND_TOOL && (!mailTo || pet.friends.has(mailTo.id))) {         // you already said these two may talk (or there is no such pal: the tool will say so)
    reply({ behavior: 'allow', updatedInput: input });
    return;
  }
  const offer = offerFor(tool, input);
  if (mailTo) offer.label = 'Always let pals message each other';
  const ask = { id, tool, title: d.title, body: d.body, input, reply, canAlways: (FILE_TOOLS.has(tool) && pathOk(pet, input)) || !!offer,
    alwaysLabel: offer?.label, offer, mailTo: mailTo?.id,
    timer: setTimeout(() => settleAsk(pet, id, 'deny', 'Nobody answered in time.'), ASK_TIMEOUT_MS) };
  pet.asks.set(id, ask);
  emit({ type: 'ask', petId: pet.id, ask: publicAsk(ask) });
  addLog(pet, 'tool', `🙋 Asked: may I ${d.title}?`);
  desktopNotify(`🙋 ${pet.name} needs your OK`, `Wants to ${d.title}${tool === 'Bash' ? `: ${d.body}` : ''}`);
  armReminder(pet, ask);
}

function settleAsk(pet, id, decision, why, answers) {
  const ask = pet.asks.get(id);
  if (!ask) return false;
  const isQuestion = ask.kind === 'question';
  if (isQuestion ? !['answer', 'deny'].includes(decision) : decision === 'answer') return false; // the wrong kind of reply for this card
  clearTimeout(ask.timer); clearTimeout(ask.remind); pet.asks.delete(id);
  if (decision === 'answer') {
    const raw = ask.input.questions, map = {};
    ask.questions.forEach((q, i) => { map[String(raw[i].question)] = Array.isArray(answers[i]) ? answers[i].join(', ') : answers[i]; });
    ask.reply({ behavior: 'allow', updatedInput: { ...ask.input, answers: map } });
    ask.questions.forEach((q, i) => addLog(pet, 'tool', `💬 ${q.header || 'Answer'}: ${clip(Array.isArray(answers[i]) ? answers[i].join(', ') : answers[i], 160)}`));
  } else if (decision === 'allow' || decision === 'always') {
    const always = decision === 'always' && ask.canAlways;
    if (always && ask.offer) { for (const r of ask.offer.rules) if (!state.rules.includes(r)) state.rules.push(r); persistSoon(); }
    else if (always) for (const t of FILE_TOOLS) pet.always.add(t);
    if (ask.mailTo && pets.has(ask.mailTo)) { pet.friends.add(ask.mailTo); pets.get(ask.mailTo).friends.add(pet.id); }   // so the other one can answer
    ask.reply({ behavior: 'allow', updatedInput: ask.input });
    addLog(pet, 'tool', `✅ Allowed: ${ask.title}${always ? (ask.offer ? ` (and from now on: ${ask.offer.rules.map((r) => r.replace(/^tool:/, '')).join(', ')})` : ' (and edits inside this folder from now on)') : ''}`);
  } else {
    ask.reply({ behavior: 'deny', message: why || (isQuestion ? 'The user chose not to answer these questions. Carry on with sensible defaults, or ask in plain text.' : 'The user said no. Do not try the same thing again; ask what they would like instead.') });
    addLog(pet, 'tool', `🙅 ${isQuestion ? 'Skipped the question' : 'Said no'}: ${ask.title}${why ? ` (${why})` : ''}`);
  }
  emit({ type: 'asked', petId: pet.id, askId: id, decision });
  return true;
}
function cancelAsks(pet) {
  for (const [id, a] of pet.asks) {
    clearTimeout(a.timer); clearTimeout(a.remind);
    // Claude is still waiting for an answer to this one: if it never gets one, it waits forever and the pal looks stuck
    // (Send now and Stop both cancel cards). Tell it no, so the interrupt that follows can take effect.
    if (pet.proc && pet.proc.exitCode === null && pet.stdinOpen) try { a.reply({ behavior: 'deny', message: 'The user stepped in before answering this. Do not retry it; wait for their message.' }); } catch {}
    emit({ type: 'asked', petId: pet.id, askId: id, decision: 'cancelled' });
  }
  pet.asks.clear();
}

// ---------- talking to a running Claude: messages mid-task, interrupts, stopping ----------
// Pictures pasted into the box. Each goes to Claude as an image block, labelled "[Image #n]" like the terminal does, so "look at image 2" works.
const IMG_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
function cleanImages(list) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list) || list.length > 6) throw fail(400, 'Up to 6 pictures per message.');
  let total = 0;
  return list.map((im, i) => {
    const data = typeof im?.data === 'string' ? im.data : '';
    if (!IMG_TYPES.has(im?.type) || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || !data) throw fail(400, 'That picture is not a PNG, JPEG, GIF or WebP.');
    if (data.length > 7_000_000 || (total += data.length) > 24_000_000) throw fail(400, 'Those pictures are too big. Try a smaller screenshot.');
    return { n: Number.isInteger(im.n) && im.n > 0 && im.n < 100 ? im.n : i + 1, type: im.type, data };
  });
}
const content = (text, images) => !images?.length ? text
  : [{ type: 'text', text }, ...images.flatMap((im) => [{ type: 'text', text: `[Image #${im.n}]` }, { type: 'image', source: { type: 'base64', media_type: im.type, data: im.data } }])];
const imageNote = (images) => images?.length ? `\n\n🖼️ ${images.map((im) => `Image #${im.n}`).join(', ')}` : '';
const userMsg = (text, images) => ({ type: 'user', message: { role: 'user', content: content(text, images) } });
function wire(pet, obj) {
  if (!pet.proc || !pet.stdinOpen) return false;
  try { pet.proc.stdin.write(JSON.stringify(obj) + '\n'); return true; } catch { return false; }
}
function closeStdin(pet) { // closing stdin is how Claude is told "no more messages, you can exit"
  if (!pet.stdinOpen) return;
  pet.stdinOpen = false;
  try { pet.proc?.stdin.end(); } catch {}
}
function clearQueued(pet) {
  for (const q of pet.queued) emit({ type: 'delivered', petId: pet.id, id: q.id });
  pet.queued = [];
}

// A message for a pal that is busy. "now" interrupts the current step first (like pressing Esc and then typing),
// otherwise Claude reads it after the step it is on (like typing while it works in the terminal).
// from: the pal that wrote it, when it isn't you · group: you sent it to everyone in this group
function pushMessage(pet, text, now, images, from, group) {
  pet.status = false; pet.real = null;                                         // (real work again)
  const log = (extra) => (from ? addLog(pet, 'mail', text, { ...extra, from: from.name }) : addLog(pet, 'you', text + imageNote(images), { ...extra, ...(group ? { group: group.name } : {}) }));
  const sent = from ? wrapMail(from.name, text) : withTags(pet, text) + (group ? groupNote(group, pet) : '');
  if (!pet.proc || !pet.stdinOpen || pet.stopping) { // Claude is just wrapping up, or you stopped it: this becomes the next task
    log({});
    pet.followups.push({ text: sent, images });
    addLog(pet, 'tool', '📨 Queued: I will start on this as soon as I finish up');
    return { queued: true };
  }
  if (pet.between && !pet.queued.length) {   // its turn is over and only background work is left: Claude starts on this at once
    // Nothing to wait for and nothing to interrupt: an interrupt would cancel this very message.
    log({});
    pet.between = false; pet.direct++;
    if (wire(pet, userMsg(sent, images))) pet.sent++;
    return { queued: true, direct: true };
  }
  const item = { id: randomUUID().slice(0, 6), text: clip(from ? `✈️ ${from.name}: ${text}` : text, 300), now: !!now, from: from?.name };
  Object.defineProperty(item, 'full', { value: { text: sent, images } });       // (stays here: pages only get the short text)
  log(now ? {} : { qid: item.id }); // qid lets the log offer "send now" while it is still waiting
  pet.queued.push(item);
  emit({ type: 'queued', petId: pet.id, item });
  const deliver = () => { if (wire(pet, userMsg(sent, images))) pet.sent++; };
  if (now) {
    addLog(pet, 'tool', '⚡ Stopped what I was doing to read this right away');
    cancelAsks(pet);
    pet.interrupting = true;
    const rid = `int-${randomUUID().slice(0, 6)}`;
    const t = setTimeout(() => { pet.waiters.delete(rid); deliver(); }, 1500); // no answer? send anyway
    pet.waiters.set(rid, () => { clearTimeout(t); deliver(); });
    wire(pet, { type: 'control_request', request_id: rid, request: { subtype: 'interrupt' } });
  } else {
    addLog(pet, 'tool', '📨 Queued: I will see it after this step');
    deliver();
  }
  return { queued: true, now: !!now };
}

// A message that is already queued but not read yet: cut the current step short so Claude reads it right away.
// (A queued message survives an interrupt, so the interrupt alone is enough.)
function sendQueuedNow(pet, qid) {
  const item = pet.queued.find((q) => q.id === qid);
  if (!item || !pet.proc || !pet.stdinOpen) return false;
  item.now = true;
  emit({ type: 'queuedNow', petId: pet.id, id: qid });
  if (pet.between && item === pet.queued[0]) return true;   // the step before it just ended, so Claude is starting on it: an interrupt would cancel it
  addLog(pet, 'tool', '⚡ Stopped what I was doing to read your queued message right away');
  cancelAsks(pet);
  pet.interrupting = true;
  wire(pet, { type: 'control_request', request_id: `int-${randomUUID().slice(0, 6)}`, request: { subtype: 'interrupt' } });
  return true;
}

// ---------- pals writing to each other (the tools are in mail.mjs) ----------
// Two pals could keep each other busy forever, so a pair gets a limited number of messages until you say something to one of them.
const MAIL_LIMIT = 10;
const mailCount = new Map();                                                    // "idA|idB" -> messages since you last spoke to either
const pairKey = (a, b) => [a.id, b.id].sort().join('|');
const others = (pet) => [...pets.values()].filter((p) => p !== pet && !p.special);
function findPal(name, pet) {
  const n = String(name ?? '').trim().toLowerCase();
  return others(pet).find((p) => p.name.toLowerCase() === n) || null;
}
function youSpoke(pet) {                                                        // you are part of the conversation again
  for (const k of mailCount.keys()) if (k.split('|').includes(pet.id)) mailCount.delete(k);
}
// Your message as Claude gets it: who the @tags in it are is written below (the Log keeps what you typed)
const withTags = (pet, text, canWrite = MODE !== 'readonly') => text + tagNote(text, pet, [...pets.values()].filter((p) => !p.special), state.groups, canWrite);
const listPals = (pet) => `You are ${pet.name}.\n` + (others(pet).map((p) => `- ${p.name}: ${p.role || 'no job yet'}; folder ${p.cwd}; ${p.asks.size ? 'waiting for the user' : p.busy ? 'busy' : 'free'}`).join('\n') || 'There are no other pals in the yard right now.');
function sendMail(from, name, text) {
  const to = findPal(name, from);
  if (!to) throw fail(404, `There is no other pal called "${clip(name, 40)}". Use list_pals to see who is here.`);
  if (!text) throw fail(400, 'The message is empty.');
  if (text.length > 20000) throw fail(400, 'That message is too long (20000 characters at most). Put it in a file and send the path.');
  // Checked here too, not only on the card, so no other way of calling the tool gets around it.
  if (!from.friends.has(to.id) && !state.rules.includes(`tool:${SEND_TOOL}`)) throw fail(403, `The user has not allowed messages to ${to.name}.`);
  if (from.stopping) throw fail(409, 'The user stopped you. Wait for their message.');
  const key = pairKey(from, to), n = mailCount.get(key) || 0;
  if (n >= MAIL_LIMIT) {
    if (n === MAIL_LIMIT) {
      mailCount.set(key, n + 1);                                                // (say it once)
      addLog(from, 'tool', `✋ ${from.name} and ${to.name} sent ${MAIL_LIMIT} messages. Say something to one of them to let them go on.`);
      desktopNotify(`✋ ${from.name} and ${to.name} paused their chat`, `They sent ${MAIL_LIMIT} messages. Talk to one of them to let them go on.`);
    }
    throw fail(429, `You and ${to.name} reached the limit of ${MAIL_LIMIT} messages. Stop here and tell the user where things stand; they can let you continue.`);
  }
  mailCount.set(key, n + 1);
  addLog(from, 'mail', text, { to: to.name });
  emit({ type: 'mail', petId: from.id, to: to.id });
  if (to.busy) pushMessage(to, text, false, [], from);
  else { addLog(to, 'mail', text, { from: from.name }); if (!to.role) giveRole(to); emit({ type: 'start', petId: to.id }); run(to, wrapMail(from.name, text)); }
  return `Sent to ${to.name}${to.busy && to.queued.length ? ', who is busy and reads it after the current step' : ''}. If it replies, that arrives as a new message.`;
}
async function mailRequest(req, res) {
  if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }).end(); return; }   // (no server-sent stream: every answer is in the reply)
  const key = String(req.headers['x-pal-key'] || ''), pet = key && [...pets.values()].find((p) => p.mailKey === key);
  if (!pet) throw fail(401, 'unknown pal');
  const out = answerRpc(await readJson(req), { list: () => listPals(pet), send: (to, text) => sendMail(pet, to, text) });
  if (!out) { res.writeHead(202).end(); return; }
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
}

// Stop = a clean interrupt (the same as Esc in the terminal) instead of killing the process.
function stopPet(pet) {
  if (!pet) return;
  pet.resting = false;
  if (pet.waiting.length) {                                                     // it rests until the reset, and doesn't have to go on after it
    pet.waiting = []; pet.stoppedOn = null; tellRest(pet);
    if (!pet.proc) { addLog(pet, 'err', 'Stopped.', { unread: false }); return; }
  }
  if (!pet.proc) return;
  cancelAsks(pet);
  pet.followups = []; clearQueued(pet); tellMemory(pet);
  if (!pet.stdinOpen || pet.stopping) { pet.proc.kill('SIGTERM'); return; }
  pet.stopping = true;
  wire(pet, { type: 'control_request', request_id: `stop-${randomUUID().slice(0, 6)}`, request: { subtype: 'interrupt' } });
  setTimeout(() => { if (pet.stopping && pet.proc) pet.proc.kill('SIGTERM'); }, 5000); // it didn't wind down
}
// Some skills are marked "only the user may start this" (disable-model-invocation). When a pal tries anyway, Claude refuses and
// tells it to ask the user. We turn that into a card with a Run button, which sends the slash command as the user's own message.
function lockSkill(pet, skill, content) {
  const text = Array.isArray(content) ? content.map((c) => c?.text || '').join(' ') : String(content ?? '');
  if (!/disable-model-invocation/.test(text) || !/^[\w:.-]{1,80}$/.test(skill.name)) return;
  const args = String(skill.args || '').slice(0, 4000);
  for (const l of pet.locks.values()) if (l.skill === skill.name && l.args === args) return;
  const id = randomUUID().slice(0, 6);
  pet.locks.set(id, { skill: skill.name, args });
  addLog(pet, 'tool', `🔒 /${skill.name} is reserved for you to start`);
  emit({ type: 'skillLocked', petId: pet.id, id, skill: skill.name, args });
}
function dropLock(pet, id) {
  if (pet.locks.delete(id)) emit({ type: 'lockGone', petId: pet.id, id });
}

function finishStopped(pet) {
  pet.stopping = false; pet.gotResult = true;
  comeBack(pet);
  clearTimeout(pet.grace); pet.grace = null;
  closeStdin(pet);
  addLog(pet, 'err', 'Stopped.', { unread: false });                           // (you did that yourself: not news)
  emit({ type: 'done', petId: pet.id, ok: false, stopped: true, text: 'Stopped.', denials: [] });
  if (pet.bgTasks > 0) { const pr = pet.proc; setTimeout(() => { try { pr?.kill('SIGTERM'); } catch {} }, 1500); }   // background helpers would keep the process alive
}

// ---------- the usage limit (limits.mjs keeps an eye on it) ----------
// Above your limit every pal is interrupted, the same way as Stop, but what it was doing and every new message wait in pet.waiting
// until the reset. They are saved, because a weekly reset can be days away.
const RESUME = '[Added by Claude Pals: you were interrupted because the usage limit of the user was reached. There is room again. Carry on where you stopped. A command that was cut off may have done part of its work, so check that first.]';
const limits = createLimits({
  ask: () => askUsage({ bin: CLAUDE_BIN, env: PAL_ENV }), every: Number(process.env.PALS_USAGE_MS) || undefined,
  working: () => search?.phase === 'busy' || [...pets.values()].some((p) => p.busy || p.btw.size),
  onChange: () => { persistSoon(); emit({ type: 'limits', limits: limits.info() }); },
  onPause: () => {
    const busy = [...pets.values()].filter((p) => p.busy);
    for (const p of busy) restPet(p);
    if (busy.length) desktopNotify('😴 Your pals take a rest', `${whyRest()}. They carry on by themselves ${untilWhen()}.`);
  },
  onResume: () => {
    if (search?.start) { const go = search.start; delete search.start; go(); }
    const n = [...pets.values()].filter((p) => p.waiting.length).length;
    for (const p of pets.values()) wakePet(p);
    if (n) desktopNotify('▶️ Your pals are back to work', `${n === 1 ? 'One pal carries' : `${n} pals carry`} on.`);
  },
});
const whyRest = () => { const i = limits.info(); return (i.paused?.which || []).map((k) => `${i.usage?.[k] ? `${Math.round(i.usage[k].used)}% of your ${k === 'five' ? '5-hour' : 'weekly'} limit is used` : `Your ${k === 'five' ? '5-hour' : 'weekly'} limit is reached`} (you set ${i[k]}%)`).join(' and '); };
function untilWhen() {
  const t = limits.paused?.until; if (!t) return 'after the reset';
  const day = new Date(t).toDateString() === new Date().toDateString() ? '' : `${new Date(t).toLocaleDateString([], { weekday: 'long' })} `;
  return `after ${day}${hhmm(t)}`;
}
const tellRest = (pet) => { persistSoon(); tellMemory(pet); emit({ type: 'resting', petId: pet.id, n: pet.waiting.length }); };
function hold(pet, text, images = []) {                                        // new work: it has to wait
  pet.waiting.push({ text, images });
  addLog(pet, 'tool', `😴 Your usage limit is reached. I will start on this ${untilWhen()}`);
  tellRest(pet);
}
function restPet(pet) {
  if (!pet.proc || pet.gotResult || pet.stopping || !pet.stdinOpen) return;     // (done already, or you stopped it)
  const step = pet.last && ACTION_TEXT[pet.last.action];
  pet.stoppedOn = { at: Date.now(), step: step ? clip(`${step.replace(/^\S+ /, '')} ${pet.last.detail || ''}`.trim(), 200) : '' };
  cancelAsks(pet);
  pet.resting = pet.stopping = true;
  wire(pet, { type: 'control_request', request_id: `rest-${randomUUID().slice(0, 6)}`, request: { subtype: 'interrupt' } });
  const pr = pet.proc; setTimeout(() => { if (pet.resting && pet.proc === pr) pr.kill('SIGTERM'); }, 5000);
}
// It was interrupted: remember how to go on, with the messages it had not read yet behind that. finished: it was just done, so only those are left.
function finishRest(pet, finished) {
  const unread = pet.queued.filter((q) => !q.status).map((q) => q.full), pr = pet.proc;
  pet.resting = pet.stopping = false;
  pet.waiting.push(...(finished ? [] : [pet.echoed && !pet.trip ? { text: RESUME, images: [] } : pet.job]), ...unread);   // (never got to read its task: that one again)
  if (finished) pet.stoppedOn = null;
  setTimeout(() => { try { pr?.kill('SIGTERM'); } catch {} }, unread.length ? 0 : 1500);   // or Claude would start on the messages it still has, or wait for helpers
  if (finished) return tellRest(pet);
  pet.gotResult = true;
  comeBack(pet);
  clearTimeout(pet.grace); pet.grace = null; pet.held = null;
  closeStdin(pet); clearQueued(pet);
  addLog(pet, 'tool', `😴 Paused${pet.stoppedOn?.step ? ` while: ${pet.stoppedOn.step}` : ''}. ${whyRest() || 'Your usage limit was reached'}. I carry on by myself ${untilWhen()}`);
  emit({ type: 'done', petId: pet.id, ok: false, stopped: true, resting: true, text: '', denials: [] });
  tellRest(pet);
}
function wakePet(pet) {
  if (limits.paused || pet.busy || !pet.waiting.length || updating || swapping) return;   // (after an update the saved ones go on)
  const list = pet.waiting.splice(0), first = list.shift(), slash = (w) => w.text.startsWith('/');
  let { text, images } = first;                                                // all in one go, so it knows what you wrote before it carries on. A command goes alone, and so does a second set of pictures (their numbers would clash)
  while (list.length && !slash(first) && !slash(list[0]) && !(images.length && list[0].images.length)) { const w = list.shift(); text += `\n\n${w.text}`; images = [...images, ...w.images]; }
  pet.followups.unshift(...list);
  pet.stoppedOn = null; tellRest(pet);
  addLog(pet, 'tool', '▶️ There is room again: carrying on');
  if (!pet.role) giveRole(pet);
  emit({ type: 'start', petId: pet.id });
  run(pet, text, false, images);
}

// ---------- burn-out and vacations (/compact) ----------
// A pal's memory is Claude's context window. When it is nearly full the pal looks burnt out, and a vacation (/compact) sums the
// conversation up. Claude also does this by itself when the memory is completely full; that is shown as a short vacation too.
const isTrip = (text) => /^\/compact(?:\s|$)/i.test(text);
const fullness = (p) => (p.ctx && p.window ? Math.min(100, Math.round((p.ctx / p.window) * 100)) : 0);
const memoryOf = (p) => ({ full: fullness(p), tired: fullness(p) >= TIRED_AT, booked: [...p.followups, ...p.waiting].some((f) => isTrip(f.text)) });
function tellMemory(pet) {
  const m = memoryOf(pet), key = JSON.stringify(m);
  if (key === pet.memoryKey) return;
  pet.memoryKey = key; persistSoon(); emit({ type: 'memory', petId: pet.id, ...m });
}
// The information card: how full its memory is, what it cost so far, and which Claude it runs on.
const isFresh = (p) => !p.sessionId && !p.busy && !p.waiting.length && !p.log.some(isAsk);
const infoOf = (p) => ({ ...(isFresh(p) ? { fresh: true } : {}), ctx: p.ctx || 0, window: p.window || 0, model: p.model || p.brain.model, effort: p.brain.effort, created: p.created, jobs: p.jobs, pay: payOf(p.pay) });
const tellInfo = (pet) => emit({ type: 'info', petId: pet.id, info: infoOf(pet) });
function noteUsage(pet, message) {                                            // every answer says how much of the conversation Claude just read
  const u = message.usage; if (!u) return;
  const n = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0);
  if (n) { pet.ctx = n; pet.model = message.model; tellMemory(pet); tellInfo(pet); }
}
function noteWindow(pet, msg) {                                               // how big the memory is only comes with the result, per model
  const used = Object.entries(msg.modelUsage || {}), m = pet.model;
  const hit = m && used.find(([k, v]) => k === m || k.startsWith(`${m}[`) || v?.canonicalModel === m);
  if (hit?.[1]?.contextWindow > 0) { pet.window = hit[1].contextWindow; tellMemory(pet); }
}
function goAway(pet) {
  if (pet.away) return;
  pet.away = true; emit({ type: 'vacation', petId: pet.id });
}
const kTokens = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
function comeBack(pet, meta) {                                                // meta: what Claude says about a compact that worked
  if (meta) {
    pet.rested = true;
    addLog(pet, 'tool', `🌴 Back from vacation: summed up the conversation${meta.pre_tokens && meta.post_tokens ? ` (${kTokens(meta.pre_tokens)} → ${kTokens(meta.post_tokens)} tokens)` : ''}`);
    pet.ctx = Number(meta.post_tokens) || 0; tellMemory(pet); tellInfo(pet);
  }
  if (!pet.away) return;
  pet.away = false; emit({ type: 'back', petId: pet.id, ok: !!meta });
}
function finishTrip(pet, msg) {                                               // a vacation is not a task: no reward, no line in the day's summary
  const ok = pet.rested, text = ok ? '' : String(msg.result || msg.errors?.[0] || 'the conversation could not be summed up').replace(/^Error:\s*/, '');
  if (!ok) addLog(pet, 'err', `The vacation did not work out: ${text}`);
  emit({ type: 'done', petId: pet.id, ok, trip: true, text, denials: [] });
  desktopNotify(ok ? `🌴 ${pet.name} is back from vacation` : `⚠️ ${pet.name} could not go on vacation`, ok ? 'All refreshed and ready for more!' : text);
}

const isAsk = (e) => e.kind === 'you' || (e.kind === 'mail' && !!e.from);       // something it was asked to do, by you or by another pal
function recordJournal(pet, ok, text) {
  if (pet.special || pet.status) return;
  const ask = [...pet.log].reverse().find(isAsk)?.text ?? '';
  state.journal.push({ at: Date.now(), palId: pet.id, pal: pet.name, role: pet.role || '', group: state.groups.find((g) => g.id === pet.group)?.name || '', cwd: pet.cwd,
    ask: clip(String(ask).replace(/\s+/g, ' ').trim(), 500), answer: clip(String(text || '').trim(), 1500), ok });
  const from = Date.now() - JOURNAL_DAYS * 864e5;
  state.journal = state.journal.filter((e) => e.at >= from).slice(-MAX_JOURNAL);
  persistSoon();
  if (state.groups.some((g) => g.id === pet.group && g.report)) tellGroups();   // (its report has a "finished since")
}
function finishTurn(pet, msg) {
  if (pet.gotResult) return;
  if (pet.real) { msg = pet.real; pet.real = null; pet.status = false; }        // it told its group how it is going after its work was done: the work is what counts
  pet.held = null;
  clearTimeout(pet.grace); pet.grace = null;
  closeStdin(pet); // the turn is over; closing stdin lets Claude exit
  clearQueued(pet);
  pet.gotResult = true;
  comeBack(pet);
  if (pet.trip) return finishTrip(pet, msg);
  const ok = !msg.is_error;
  if (ok) { pet.jobs++; tellInfo(pet); }
  const status = pet.status, reward = ok && !status ? { xp: 10 + Math.min(pet.tools, 20), coins: 3 + Math.floor(pet.tools / 3) } : null;
  // Counted here, so it also counts when no page is open. An open page adds the same to what it shows, and saves that.
  if (reward && state.save) state.save = cleanSave({ ...state.save, xp: state.save.xp + reward.xp, coins: state.save.coins + reward.coins, tasks: state.save.tasks + 1 });
  const denials = Array.isArray(msg.permission_denials) ? [...new Set(msg.permission_denials.map((d) => d.tool_name))] : [];
  const raw = typeof msg.result === 'string' ? msg.result : '', text = withoutDone(raw);
  const step = ok && !status ? stepOver(pet, raw) : null;
  if (ok && !status) for (const w of planChanges(raw)) palWants(pet, w);
  if (ok) { if (denials.length) addLog(pet, 'tool', `🚫 Not allowed to use: ${denials.join(', ')}`); if (reward) addLog(pet, 'tool', `+${reward.xp} XP · +${reward.coins} 🪙`); }
  else addLog(pet, 'err', text || 'Something went wrong.');
  recordJournal(pet, ok, text); pet.status = false;
  emit({ type: 'done', petId: pet.id, ok, text, denials, reward, ...(status ? { status: true } : {}), ...(step?.state === 'done' && !flowOver(pet) ? { quiet: true } : {}), turns: msg.num_turns, cost: msg.total_cost_usd });
  if (status && ok) return;
  const t = text.replace(/\s+/g, ' ').trim(), asking = ok && /\?["')\]]*$/.test(t);
  if (step?.state === 'you') return desktopNotify(step.why === 'ok' ? `🙋 ${pet.name} needs your OK` : `❓ ${pet.name} needs you`, step.why === 'ok' ? step.text : t.slice(-180) || step.text);
  if (step?.state === 'done' && !flowOver(pet)) return;                        // (the next one goes on by itself: nothing for you to do)
  desktopNotify(ok ? (asking ? `❓ ${pet.name} has a question` : `✅ ${pet.name} is done`) : `⚠️ ${pet.name} ran into a problem`, asking ? t.slice(-180) : t || 'Take a look!');
}

function handleMessage(pet, msg) {
  if (pet.grace && ['assistant', 'user', 'system'].includes(msg.type)) { clearTimeout(pet.grace); pet.grace = null; } // the next turn did start
  if (msg.type === 'system' && msg.subtype === 'background_tasks_changed') {   // helpers / shell commands running in the background
    pet.bgTasks = Array.isArray(msg.tasks) ? msg.tasks.length : 0;
    if (!pet.bgTasks && pet.held) {   // they all finished: Claude wakes up by itself to read their reports. If it doesn't, finish with the held answer.
      clearTimeout(pet.grace);
      pet.grace = setTimeout(() => { const m = pet.held; pet.held = null; if (m) finishTurn(pet, m); }, 45_000);
    }
    return;
  }
  if (msg.type === 'control_response') { // answer to something we asked (e.g. the interrupt)
    const rid = msg.response?.request_id, w = pet.waiters.get(rid);
    if (w) { pet.waiters.delete(rid); w(); }
    return;
  }
  if (msg.type === 'user' && msg.isReplay) { // Claude reading one of our messages: the echo tells us a queued one was picked up
    pet.echoed++;
    if (pet.direct || !pet.queued[0]?.status) pet.ended = null;
    pet.interrupting = false; pet.between = false; // the new message's turn has begun
    if (!/^<local-command/.test(String(msg.message?.content))) { pet.trip = false; comeBack(pet); } // a normal message: this is a task (again)
    if (pet.direct) pet.direct--;   // it never waited in the queue
    else if (pet.echoed > 1 && pet.queued.length) {
      const q = pet.queued.shift();
      if (q.status && pet.ended) { pet.real = pet.ended; pet.status = true; }
      addLog(pet, 'tool', q.status ? '🗂️ Your group asks how it is going' : q.from ? `📥 Read ${q.from}'s message` : '📥 Got your message', q.status ? { reads: q.id } : {});
      emit({ type: 'delivered', petId: pet.id, id: q.id });
    }
    return;
  }
  if (msg.type === 'control_request') {
    if (msg.request?.subtype === 'can_use_tool') onPermissionRequest(pet, msg);
    else { try { pet.proc?.stdin.write(JSON.stringify({ type: 'control_response', response: { subtype: 'error', request_id: msg.request_id, error: 'Not supported by Claude Pals' } }) + '\n'); } catch {} }
    return;
  }
  if (msg.type === 'control_cancel_request') { // Claude gave up waiting for an answer
    const a = pet.asks.get(msg.request_id);
    if (a) { clearTimeout(a.timer); clearTimeout(a.remind); pet.asks.delete(msg.request_id); emit({ type: 'asked', petId: pet.id, askId: msg.request_id, decision: 'cancelled' }); }
    return;
  }
  if (msg.type === 'system' && msg.subtype === 'status' && !msg.parent_tool_use_id) {
    if (msg.status === 'compacting') goAway(pet);
    return;
  }
  if (msg.type === 'system' && msg.subtype === 'compact_boundary' && !msg.parent_tool_use_id) { comeBack(pet, msg.compact_metadata || {}); return; }
  if (msg.type === 'system' && msg.subtype === 'init') {
    pet.sessionId = msg.session_id;
    noteKnown(pet.cwd, msg);
    persistSoon();
    emit({ type: 'init', petId: pet.id, model: msg.model });
    return;
  }
  if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) {
    const actor = msg.parent_tool_use_id || pet.id; // sub-agent messages carry the parent tool_use id
    const kid = actor !== pet.id ? pet.kids.get(actor) : null;
    if (actor === pet.id) { pet.between = false; noteUsage(pet, msg.message); }
    for (const b of msg.message.content) {
      if (b.type === 'text' && b.text?.trim()) {
        const said = kid ? b.text : withoutDone(b.text);                       // (STEP DONE is for us, not for you)
        emit({ type: 'say', petId: pet.id, actor, text: said });
        addLog(pet, 'pet', (kid ? `${kid.label}: ` : '') + said, kid ? { actor } : {});
      } else if (b.type === 'thinking') {
        emit({ type: 'act', petId: pet.id, actor, action: 'think', tool: 'thinking', detail: '' });
        (kid || pet).last = { action: 'think', detail: '' };
      } else if (b.type === 'tool_use') {
        if (b.name === 'Task' || b.name === 'Agent') {
          const label = String(b.input?.description || b.input?.subagent_type || 'helper').slice(0, 40);
          pet.children.add(b.id);
          const task = clip(String(b.input?.prompt || b.input?.description || '').replace(/\s+/g, ' ').trim(), 400);
          pet.kids.set(b.id, { label, task, last: { action: 'think', detail: '' } });
          emit({ type: 'spawn', petId: pet.id, child: b.id, label, task });
          addLog(pet, 'tool', `🐣 Called a helper: ${label}`, { actor: b.id, start: true });
        } else {
          const action = TOOL_ACTION[b.name] || (b.name.startsWith(`mcp__${MAIL_SERVER}__`) ? 'think' : '') || (b.name.startsWith('mcp__') ? 'web' : 'think');
          const mail = b.name === SEND_TOOL;                                    // (the message itself gets its own line in the Log)
          const detail = describeTool(b.name, b.input);
          pet.tools++;
          (kid || pet).last = { action, detail };
          pet.pending.set(b.id, { id: b.id, actor, tool: b.name, action, detail, at: Date.now(), skill: b.name === 'Skill' && typeof b.input?.skill === 'string' ? { name: b.input.skill, args: typeof b.input.args === 'string' ? b.input.args : '' } : undefined });   // until its result comes back, so we can tell a slow step from a quick one
          emit({ type: 'act', petId: pet.id, actor, action, tool: b.name, detail, id: b.id });
          if (!mail) addLog(pet, 'tool', b.name === LIST_TOOL ? '👀 Looked who is in the yard' : `${ACTION_TEXT[action] || `🛠️ ${b.name}`} ${detail}`.trim() + (kid ? ` (${kid.label})` : ''), kid ? { actor } : {});
        }
      }
    }
    return;
  }
  if (msg.type === 'user' && Array.isArray(msg.message?.content)) {
    const actor = msg.parent_tool_use_id || pet.id;
    for (const b of msg.message.content) {
      if (b.type !== 'tool_result') continue;
      const pend = pet.pending.get(b.tool_use_id);
      if (b.is_error && pend?.skill) lockSkill(pet, pend.skill, b.content);   // the Skill tool refused: that skill is for the user to start
      if (pet.pending.delete(b.tool_use_id)) emit({ type: 'toolDone', petId: pet.id, actor, id: b.tool_use_id });
      if (pet.children.has(b.tool_use_id)) {
        pet.children.delete(b.tool_use_id); pet.kids.delete(b.tool_use_id);
        emit({ type: 'childDone', petId: pet.id, child: b.tool_use_id });
      } else if (b.is_error && !pet.interrupting && !pet.stopping) emit({ type: 'oops', petId: pet.id, actor }); // cutting a step short on purpose isn't a mistake
    }
    return;
  }
  if (msg.type === 'result') {
    noteWindow(pet, msg); notePay(pet.pay, msg.modelUsage); tellInfo(pet); persistSoon();
    // A saved session that Claude no longer has: swallow it, the close handler restarts the pal fresh.
    if (msg.is_error && /no conversation found/i.test([...(msg.errors || []), msg.result || ''].join(' '))) { pet.lostSession = true; closeStdin(pet); return; }
    if (pet.resting) { const finished = !msg.is_error && !pet.bgTasks; finishRest(pet, finished); if (finished) finishTurn(pet, msg); return; }   // (finished: it was done just before the interrupt)
    if (pet.stopping) return finishStopped(pet);
    pet.between = true;
    if (pet.interrupting && msg.is_error) return; // the turn we just cut short; the new message's turn follows
    if (pet.bgTasks > 0 && pet.stdinOpen) {
      // The turn ended but helpers are still working in the background. Closing stdin now would cut the line their permission
      // questions travel on ("Stream closed"), so stay open: Claude starts a new turn when they report back, and that one ends for real.
      if (pet.held && msg.is_error) {   // a later message failed or was cut off: say so now, or the pal looks frozen until the background work ends
        const why = typeof msg.result === 'string' ? msg.result.trim() : '';
        if (why || !pet.queued.length) addLog(pet, 'err', why || 'I was cut off before I could answer. Send it again if you still need it.');
        return;
      }
      if (!pet.held) { addLog(pet, 'tool', `⏳ Waiting for ${pet.bgTasks === 1 ? 'a helper' : `${pet.bgTasks} helpers`} to finish…`); emit({ type: 'say', petId: pet.id, actor: pet.id, text: '⏳ Waiting for my helpers…' }); }
      pet.held = msg;
      return;
    }
    pet.held = null;
    if (pet.sent > pet.echoed && pet.stdinOpen && !(pet.trip && pet.sent === 1)) {   // a queued message hasn't started yet: give it a moment
      clearTimeout(pet.grace); pet.ended = msg;
      pet.grace = setTimeout(() => finishTurn(pet, msg), 8000);
      return;
    }
    finishTurn(pet, msg);
  }
}

// Headless Claude leaves the Artifact tools off unless asked; with this a pal can publish pages like a terminal session can.
const PAL_ENV = { ...process.env, CLAUDE_CODE_ARTIFACT: '1' };

// The settings every pal's Claude process starts with. A side question (/btw) must use exactly the same ones: the saved
// copy of the conversation (the prompt cache) only matches when the tools and instructions are identical.
// The mail tools come from this server. Each pal has its own key, so we know who is writing; it goes in the environment because
// other users of the computer can read a command line. The "ask" rule makes sure a first message always becomes a card, also in auto mode.
const MAIL_CONFIG = JSON.stringify({ mcpServers: { [MAIL_SERVER]: { type: 'http', url: `http://${HOST}:${PORT}/mcp`, headers: { 'x-pal-key': '${PALS_MAIL_KEY}' }, alwaysLoad: true } } });
const MAIL_SETTINGS = JSON.stringify({ permissions: { ask: [SEND_TOOL] } });
const palEnv = (pet) => ({ ...PAL_ENV, PALS_MAIL_KEY: pet.mailKey });
function claudeArgs(pet) {
  const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--replay-user-messages', '--allowedTools', ALLOWED_TOOLS.join(','), '--mcp-config', MAIL_CONFIG, '--settings', MAIL_SETTINGS];
  const { model, effort, prompt } = pet.brain;                                 // what a pal was hired with; empty = your own Claude Code settings
  if (model) args.push('--model', model);
  if (effort) args.push('--effort', effort);
  if (prompt) args.push('--append-system-prompt', prompt);
  if (MODE !== 'readonly') args.push('--permission-prompt-tool', 'stdio'); // Claude asks us instead of silently refusing
  if (MODE === 'edits') args.push('--permission-mode', 'acceptEdits');
  if (MODE === 'auto') args.push('--permission-mode', 'auto');   // the classifier decides; what it blocks still comes to us as a question
  return args;
}

function run(pet, prompt, retried = false, images = []) {
  if (limits.paused) { hold(pet, prompt, images); return; }
  limits.started();
  pet.ended = pet.real = null;
  const mine = stepOf(pet);
  if (mine && !retried && !pet.status && !isTrip(prompt) && !prompt.startsWith('/')) { if (mine.state !== 'doing') { mine.state = 'doing'; tellGroups(); } if (!/STEP DONE/.test(prompt)) prompt += REMINDER; }
  const waits = !retried && !mine && !pet.status && !isTrip(prompt) && !prompt.startsWith('/') && state.groups.find((g) => g.id === pet.group)?.flow;
  if (waits && waits.first[pet.id]) { prompt = `${waits.first[pet.id]}\n\n# Before your first step\nNone of your steps has started yet, so don't begin with them. For now there is only this:\n\n${prompt}`; delete waits.first[pet.id]; }   // you or a teammate wrote to it before its turn
  const resumed = !!pet.sessionId;
  const args = claudeArgs(pet);
  if (resumed) args.push('--resume', pet.sessionId);

  Object.assign(pet, { job: { text: prompt, images }, resting: false, busy: true, gotResult: false, lostSession: false, tools: 0, last: null, children: new Set(), kids: new Map(), pending: new Map(), asks: new Map(), lastActive: Date.now(),
    trip: isTrip(prompt), away: false, rested: false, bgTasks: 0, held: null, stdinOpen: true, sent: 1, echoed: 0, queued: [], between: false, direct: 0, interrupting: false, stopping: false, waiters: new Map(), grace: null });
  persistSoon();
  if (pet.trip) { addLog(pet, 'tool', `🏖️ Off on vacation (${prompt})`); tellMemory(pet); goAway(pet); }
  let stderr = '', buf = '';
  const proc = spawn(CLAUDE_BIN, args, { cwd: pet.cwd, env: palEnv(pet), stdio: ['pipe', 'pipe', 'pipe'] });
  pet.proc = proc;
  proc.stdin.on('error', () => {});
  // The prompt goes in as a JSON message on stdin, so it can never be parsed as a flag. Stdin stays open
  // until the result arrives, because answers to permission questions travel back the same way.
  proc.stdin.write(JSON.stringify(userMsg(prompt, images)) + '\n');

  proc.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { handleMessage(pet, JSON.parse(line)); } catch { /* ignore non-JSON noise */ }
    }
  });
  proc.stderr.on('data', (d) => { stderr = (stderr + d).slice(-1500); });
  proc.on('error', (e) => { stderr = `Could not start "${CLAUDE_BIN}": ${e.message}`; });
  proc.on('close', (code, signal) => {
    pet.proc = null;
    cancelAsks(pet);
    if (pet.resting && !pet.retire) finishRest(pet, false);                    // (it didn't answer the interrupt)
    clearTimeout(pet.grace); pet.grace = null; pet.stdinOpen = false; pet.waiters.clear(); clearQueued(pet);
    const wasStopping = pet.stopping; pet.stopping = false; pet.interrupting = false;
    pet.lastActive = Date.now();
    if (pet.retire) return; // pal was sent home mid-task
    if (!pet.gotResult && (pet.lostSession || /no conversation found/i.test(stderr)) && resumed && !retried) {
      pet.sessionId = null; pet.ctx = 0; tellMemory(pet);
      addLog(pet, 'err', 'I lost my memory of our earlier chats, so I am starting fresh.');
      if (!pet.trip) return run(pet, prompt, true, images);
    }
    comeBack(pet);
    if (pet.held && !pet.gotResult) finishTurn(pet, pet.held);   // Claude ended on its own while we were holding the answer back
    pet.busy = false; pet.status = false; pet.real = null; pet.last = null; pet.kids = new Map(); pet.children = new Set(); pet.pending = new Map();
    if (!pet.gotResult) {
      const stopped = signal === 'SIGTERM' || wasStopping;
      const text = stopped ? 'Stopped.' : stderr.trim() || `Claude exited (${code ?? signal})`;
      addLog(pet, 'err', text, stopped ? { unread: false } : {});
      emit({ type: 'done', petId: pet.id, ok: false, stopped, text, denials: [] });
      if (!stopped) desktopNotify(`⚠️ ${pet.name} ran into a problem`, text);
    }
    persistSoon();
    if (limits.paused || pet.waiting.length) { for (const f of pet.followups.splice(0)) if (limits.paused) hold(pet, f.text, f.images); else pet.waiting.push(f); wakePet(pet); return; }
    if (pet.followups.length) { const f = pet.followups.shift(); if (!isTrip(f.text)) emit({ type: 'start', petId: pet.id }); run(pet, f.text, false, f.images); return; } // a message that arrived while it was wrapping up
    const cut = stepOf(pet); if (cut?.state === 'doing') { cut.state = 'stopped'; tellGroups(); }   // (you stopped it, or it failed: who waits for it keeps waiting)
    goOn(state.groups.find((g) => g.id === pet.group));
  });
}

// A new pal in the yard. extra: anything that differs from a plain one
function addPal(name, cwd, extra = {}) {
  const palette = extra.palette ?? randomLook();
  const pal = newRuntime({ id: randomUUID().slice(0, 8), name, role: '', cwd, sessionId: null, palette, hat: 'none', outfit: isBoyPalette(palette) ? 'tee' : 'dress', eyes: 'default', nose: 'default', mouth: 'default', skin: 'default', hair: 'default', laptop: 'default', book: 'default', glass: 'default', hammer: 'default', flash: 'default', gear: {}, busy: false, created: Date.now(), lastActive: Date.now(), log: [], brain: cleanBrain(), pay: cleanPay(), jobs: 0, ...extra });
  pets.set(pal.id, pal);
  emit({ type: 'created', petId: pal.id, name: pal.name, cwd: pal.cwd, palette: pal.palette, outfit: pal.outfit, special: pal.special });
  tellInfo(pal);
  return pal;
}
function freeName() {
  const used = new Set([...pets.values()].map((p) => p.name)), free = NAMES.filter((n) => !used.has(n));
  if (free.length) return free[randomInt(free.length)];
  let n = pets.size + 1; while (used.has(`Pal${n}`)) n++;
  return `Pal${n}`;
}

// ---------- the manager: looks into a job, proposes pals, and you hire one (manager.mjs does the looking) ----------
let search = null;                                                              // one at a time: { id, task, folder, phase: 'busy' | 'ready' | 'error', steps, reason, candidates, sources, usd, error, stop }, and for a team { team, solo }: its members are the candidates, solo is one pal for the whole job
const showSearch = () => { if (!search) return null; const { stop, start, back, ...open } = search; return open; };
const tellSearch = () => emit({ type: 'manager', search: showSearch() });

// Your standards: what you expect of pals, one text per subject. The manager reads the file fresh before every search.
async function readStandards() {
  try { return cleanStandards(JSON.parse(await readFile(STANDARDS_FILE, 'utf8')).subjects); }
  catch (e) { if (e.code === 'ENOENT') return []; throw fail(500, `Could not read your standards: ${e.message}`); }
}
async function changeStandards({ subject, text, remove }) {
  const name = cleanSubject(subject);
  if (!name) throw fail(400, 'Give the subject a name.');
  if (!remove && typeof text !== 'string') throw fail(400, 'Standards are plain text.');
  if (!remove && text.length > MAX_STANDARDS) throw fail(400, `Too long: a subject can be at most ${MAX_STANDARDS} characters.`);
  const list = await readStandards(), at = list.findIndex((s) => s.name === name), entry = { name, text: !remove && text.trim() ? text : '' };
  if (remove) { if (at >= 0) list.splice(at, 1); }
  else if (at >= 0) list[at] = entry;
  else if (name !== EVERYONE && list.filter((s) => s.name !== EVERYONE).length >= MAX_SUBJECTS) throw fail(400, `That is plenty of subjects (${MAX_SUBJECTS} at most).`);
  else list.push(entry);
  await mkdir(PALS_HOME, { recursive: true, mode: 0o700 });
  const tmp = `${STANDARDS_FILE}.tmp`;
  await writeFile(tmp, JSON.stringify({ subjects: list }, null, 2), { mode: 0o600 });
  await rename(tmp, STANDARDS_FILE);
}
let editing = Promise.resolve();                                                // one change at a time, so two can't undo each other
async function standards(body) {                                                // with a subject: saves or removes that one first
  if (body.subject !== undefined) {
    const change = editing.then(() => changeStandards(body));
    editing = change.catch(() => {});
    await change;
  }
  return { subjects: await readStandards(), max: MAX_STANDARDS, maxSubjects: MAX_SUBJECTS };
}

async function startScout(body) {
  const task = String(body.task || '').trim();
  if (!task) throw fail(400, 'Tell the manager what the job is.');
  if (task.length > 20000) throw fail(400, 'That is a lot to say at once.');
  const folder = String(body.folder || '').trim() ? fullPath(String(body.folder).trim()) : DEFAULT_CWD;
  if (!(await stat(folder).catch(() => null))?.isDirectory()) throw fail(400, `Folder not found: ${folder}`);
  const own = await readStandards();
  search?.stop();
  const items = (Array.isArray(body.items) ? body.items : []).filter((id) => state.todos.some((t) => t.id === id));   // from your to-do list: whoever you hire takes them over
  const mine = search = { id: randomUUID().slice(0, 8), task, folder, phase: 'busy', steps: [], ...(items.length ? { items } : {}) };
  const start = () => { mine.stop = scout({ bin: CLAUDE_BIN, env: PAL_ENV, task, folder, standards: own }, {
    onStep: (step) => { if (search !== mine) return; mine.steps = [...mine.steps, step].slice(-8); tellSearch(); },
    onDone: (r) => {
      if (search !== mine) return;
      if (r.error) Object.assign(mine, { phase: 'error', error: r.error });
      else {
        if (r.team && MODE === 'readonly') r = { ...r, reason: 'One pal does it all: in read-only mode pals cannot work as a team.', candidates: [r.solo], team: undefined, solo: undefined };
        const looks = [];                                                       // every candidate looks different, and keeps its look when you hire it
        while (looks.length < r.candidates.length) { const l = randomLook(); if (!looks.includes(l)) looks.push(l); else if (pets.size + looks.length >= LOOK_COUNT) looks.push(l); }
        const found = { ...r, candidates: r.candidates.map((c, i) => ({ ...c, palette: looks[i] })), ...(r.solo ? { solo: { ...r.solo, palette: looks[0] } } : {}) }, ready = () => { Object.assign(mine, found, { phase: 'ready' }); desktopNotify(r.team ? '👉 The manager made a plan for a squad' : '👉 The manager found someone', r.candidates.map((c) => c.title).join(', ')); };
        if (r.team) return checkPlan(mine, found, '', ready);
        ready();
      }
      tellSearch();
    },
  }); };
  if (limits.paused) { mine.stop = () => {}; mine.start = () => { mine.steps = []; start(); tellSearch(); }; mine.steps = [`😴 Your usage limit is reached. I start looking ${untilWhen()}`]; }
  else { limits.started(); start(); }
  tellSearch();
}
// Somebody else reads the plan of a squad once: did it forget something, and does the order make sense? Only once, because two that keep correcting each other cost tokens every time.
// Without an answer the plan stays as it was. wish: what you want changed in it.
function checkPlan(mine, found, wish, done) {
  const say = (text) => { mine.steps = [...mine.steps, text].slice(-8); tellSearch(); };
  say(wish ? `✍️ Working in: ${clip(oneLine(wish, 200), 120)}` : '🔎 Somebody else reads the plan once');
  mine.stop = () => {}; const { back } = mine;
  reviewFlow({ bin: CLAUDE_BIN, env: PAL_ENV, task: mine.task, plan: found.team.plan, crew: found.candidates, steps: found.team.steps, wish }, (r) => {
    if (search !== mine || mine.back !== back) return;                       // (you stopped it)
    if (r) Object.assign(found.team, { steps: r.steps.map((s) => (wish && s.by ? { ...s, by: 'you' } : s)), notes: r.notes, ...(found.team.question || !r.question || wish ? {} : { question: r.question }) });
    found.team.checked = !!r || !!found.team.checked;
    done(!!r); tellSearch();
  });
}
function changePlan(body) {
  const open = search?.phase === 'ready' && search.id === body.id && search.team ? search : null, wish = String(body.text ?? '').trim();
  if (!open) throw fail(404, 'That plan is not there any more.');
  if (!wish) throw fail(400, 'Say what should change.');
  if (wish.length > 2000) throw fail(400, 'That is a lot to change at once. Change the job instead.');
  const team = structuredClone(open.team), plan = `${team.plan}\n\nThe user added: ${wish}`;
  team.steps.forEach((s, i) => { if (typeof body.oks?.[i] === 'boolean') s.ok = body.oks[i]; });
  const found = { team, candidates: open.candidates };
  open.back = () => { delete open.back; Object.assign(open, { phase: 'ready', steps: [] }); tellSearch(); };
  Object.assign(open, { phase: 'busy', steps: [] });
  checkPlan(open, found, wish, (ok) => {
    delete open.back; open.phase = 'ready'; delete open.sorry;
    if (!ok) { open.sorry = 'I could not work that in. Try it in other words.'; return; }
    team.plan = plan.slice(0, MAX_PLAN); Object.assign(open, { team, solo: { ...asSolo(team, open.candidates), palette: open.solo.palette } });
  });
}
function endSearch() { search?.stop(); search = null; tellSearch(); }
const groupNameFor = (name) => {                                               // two squads can have the same name; their groups can't, or @tags would mean both
  const taken = (n) => state.groups.some((g) => g.name.toLowerCase() === n.toLowerCase()), base = cleanGroupName(name);
  let n = 1, out = base; while (taken(out)) out = `${base.slice(0, 21).trim()} ${++n}`;
  return out;
};
// Hires the one you picked ({ index } or { solo: true }), or with { team: true } the whole squad. Your changes come along: edit, or edits (one per member) and plan.
function hire(body) {
  const open = search?.phase === 'ready' && search.id === body.id ? search : null, squad = body.team === true;
  if (squad ? !open?.team : body.solo !== true && open?.team) throw fail(404, open ? 'Hire the squad, or the one pal instead.' : 'That candidate is not there any more.');
  const picks = !open ? [] : squad ? open.candidates : [body.solo === true ? open.solo : open.candidates[Number(body.index)]].filter(Boolean);
  if (!picks.length) throw fail(404, 'That candidate is not there any more.');
  const edits = squad ? body.edits : [body.edit], folder = open.folder;
  const crew = picks.map((pick, i) => { const e = edits?.[i], c = cleanCandidate({ ...pick, ...(e && typeof e === 'object' ? e : {}), owns: pick.owns }); return c && { ...c, palette: pick.palette }; });
  if (crew.some((c) => !c)) throw fail(400, 'A pal needs a title, a brief, a model and an effort.');
  const plan = squad ? String(body.plan ?? open.team.plan).trim().slice(0, MAX_PLAN) : '';
  if (squad && !plan) throw fail(400, 'The squad needs a shared plan.');
  const ask = open.team?.question, answer = clip(oneLine(body.answer, 2000), 2000), decided = ask && answer ? `\n\nThe user decided. ${ask.text} ${answer}` : '';
  if (squad && ask && !answer) throw fail(400, 'Answer the question first.');
  if (squad && state.groups.length >= MAX_GROUPS) throw fail(429, `A squad needs a group of its own, and there are ${MAX_GROUPS} already. Delete one first.`);
  const room = MAX_PETS - pets.size;                                            // everyone or nobody: half a squad is no use
  if (room < crew.length) throw fail(429, squad ? `The squad needs ${crew.length} places and the yard has ${Math.max(0, room)}. Send a pal home first.` : 'The yard is full! Send a pal home first.');
  const name = open.team?.name, group = squad ? makeGroup(groupNameFor(name)) : null;
  const team = crew.map((c) => {
    const pal = addPal(freeName(), folder, { palette: c.palette, group: group?.id || '', brain: cleanBrain({ model: c.model, effort: c.effort, prompt: hiredPrompt(c.title, c.instructions) }) });
    setRole(pal, cleanRole(c.title), 'auto');
    return pal;
  });
  if (folder !== DEFAULT_CWD) setFolders([folder, ...state.folders]);
  if (group) tellGroups();
  if (squad) for (const a of team) for (const b of team) if (a !== b) a.friends.add(b.id);   // hiring them together is your OK that they message each other
  for (const t of state.todos) if (open.items?.includes(t.id)) Object.assign(t, { palId: team[0].id, pal: team[0].name, cwd: folder, kept: true });
  if (open.items) tellReport();
  endSearch();
  team.forEach((pal, i) => emit({ type: 'hired', petId: pal.id, nth: i }));
  if (squad) {
    const steps = open.team.steps.map(({ by, ...s }, i) => ({ ...s, who: team[s.who].id, ok: typeof body.oks?.[i] === 'boolean' ? body.oks[i] : s.ok })), members = team.map((p, i) => ({ ...crew[i], id: p.id, name: p.name }));
    group.flow = { steps, names: Object.fromEntries(team.map((p) => [p.id, p.name])), duties: Object.fromEntries(team.map((p, i) => [p.id, crew[i].approach])), owns: Object.fromEntries(team.map((p, i) => [p.id, crew[i].owns.join(', ')])), plan: plan + decided, wishes: [], changes: [], notes: [], told: {}, asked: 0, first: Object.fromEntries(team.map((p, i) => [p.id, flowBrief({ name, plan: plan + decided }, members, steps, p.id, crew[i].brief)])) };
    tellGroups(); goOn(group);
  } else {
    const pal = team[0], todo = open.team && body.solo === true ? `\n\n# All the steps\n${open.team.steps.map((s) => `- ${s.text}. Done when ${s.when}.`).join('\n')}` : '', text = crew[0].brief + (open.team ? decided : '') + todo;
    addLog(pal, 'you', text);
    emit({ type: 'start', petId: pal.id });
    run(pal, text);
  }
  return { petId: team[0].id, name: team[0].name, ...(squad ? { squad: team.map((p) => p.name), group: group.id } : {}) };
}

// ---------- the workflow of a group (flow.mjs has the rules and the words) ----------
// The steps are in g.flow. No model decides who is next: a step that is done starts the ones that waited for it, and nothing else does.
const stepOf = (pet) => state.groups.find((g) => g.id === pet.group)?.flow?.steps.find((s) => s.who === pet.id && isOpen(s)) || null;   // the one it is on
const flowOver = (pet) => { const f = state.groups.find((g) => g.id === pet.group)?.flow; return !!f && isOver(f); };
function goOn(g) {
  if (!g?.flow || !state.groups.includes(g) || updating || swapping || handedOver) return;
  if (g.flow.wishes.length) return workIn(g);                                  // (first the change, then who is next)
  const { flow } = g; let news = false;
  for (const s of flow.steps) {
    const pet = pets.get(s.who), here = pet?.group === g.id;
    if (!here && s.why !== 'left' && (isOpen(s) || isReady(flow, s))) { Object.assign(s, { state: 'you', why: 'left' }); news = true; }   // it said bye, or is in another group: you decide
    if (!here || !isReady(flow, s) || pet.busy || pet.trip || pet.waiting.length || pet.followups.length || stepOf(pet)) continue;
    s.state = 'doing'; news = true;
    const from = s.after.map((id) => flow.steps.find((x) => x.id === id)).filter((x) => x.who !== s.who && x.said), brief = flow.first[pet.id];
    const fresh = { changes: flow.changes.slice(flow.told[pet.id] || 0), steps: flow.steps, names: flow.names };
    delete flow.first[pet.id]; flow.told[pet.id] = flow.changes.length;
    const now = stepMessage(s, flow.steps.indexOf(s) + 1, from.map((x) => ({ name: flow.names[x.who], text: x.text, said: x.said })), fresh);
    if (brief) addLog(pet, 'you', brief);
    for (const x of from) addLog(pet, 'mail', x.said, { from: flow.names[x.who] });
    addLog(pet, 'you', stepMessage(s, flow.steps.indexOf(s) + 1, [], fresh));
    for (const id of new Set(from.map((x) => x.who))) if (pets.has(id)) emit({ type: 'mail', petId: id, to: pet.id });
    emit({ type: 'start', petId: pet.id });
    run(pet, (brief ? `${brief}\n\n` : '') + now);
  }
  if (news) { persistSoon(); tellGroups(); }
}
// The turn of a pal is over. Only its own words make a step done, so when it asks you something nobody starts too early.
function stepOver(pet, text) {
  const s = stepOf(pet); if (!s) return null;
  if (saysDone(text)) s.ready = true;
  s.said = clip(withoutDone(text), 12_000);
  if (s.ready && saysBad(text)) {                                              // it checked something, and that has to be fixed
    const { flow } = state.groups.find((g) => g.id === pet.group);
    if (s.check || !checkAgain(flow, s)) delete s.ready;                       // still wrong after the second look, or nobody goes on: you decide
  }
  if (s.ready && !s.ok) s.state = 'done'; else Object.assign(s, { state: 'you', why: s.ready ? 'ok' : 'stuck' });
  persistSoon(); tellGroups();
  if (s.state === 'done') setImmediate(goOn, state.groups.find((g) => g.id === pet.group));
  return s;
}
// What you do with a step: 'good' (it is done, go on), 'again' (with what should change, or your answer), 'go' (after a stop)
async function decideStep(body) {
  const g = groupById(body.id), s = g.flow?.steps.find((x) => x.id === String(body.step)), text = String(body.text ?? '').trim();
  if (!s) throw fail(404, 'That step is not there any more.');
  if (body.do === 'tick') {                                                    // "Wait for my OK after this", as long as it is not done
    if (!['later', 'doing'].includes(s.state)) throw fail(409, 'That step is done already.');
    s.ok = body.ok === true; persistSoon(); return tellGroups();
  }
  if (body.do === 'good') {
    if (s.state !== 'you' && s.state !== 'stopped') throw fail(409, 'That is settled already.');
    if (pets.get(s.who)?.busy && s.why !== 'left') throw fail(409, 'It is just finishing. Try again in a moment.');
    s.state = 'done'; delete s.why; persistSoon(); tellGroups(); return goOn(g);
  }
  if (!pets.has(s.who) || pets.get(s.who).group !== g.id) throw fail(404, 'That pal is not in the group any more.');
  if (!isOpen(s)) throw fail(409, 'That is settled already.');
  if (body.do === 'again' && !text) throw fail(400, 'Say something first!');
  delete s.ready;
  await startTask({ petId: s.who, prompt: body.do === 'again' ? `About your step "${s.text}"\n\n${text}` : 'Go on with your step where you stopped. Something you were doing may be half finished, so check that first.' });
}
// Something has to change while they work: you said so in the panel, or a pal heard it in its task. It is worked into the steps that did not start, in the background and without asking you.
// Who works goes on meanwhile. Nobody new starts until it is in, which takes some seconds. g.flow.wishes is saved, so a restart does not lose it.
const changing = new Set();
function wantChange(g, text) { g.flow.wishes.push(text); persistSoon(); tellGroups(); workIn(g); }
function changeRunning(body) {
  const g = groupById(body.id), text = String(body.text ?? '').trim();
  if (!g.flow) throw fail(404, 'That group has no workflow any more.');
  if (!text) throw fail(400, 'Say what should change.');
  if (text.length > 2000) throw fail(400, 'That is a lot to change at once. Say it shorter.');
  if (g.flow.wishes.length >= 10) throw fail(429, 'I am still working in what you said before. Try again in a moment.');
  if (!inGroup(g).some((p) => g.flow.names[p.id])) throw fail(404, 'There is nobody left in this squad.');
  g.flow.asked = 0; wantChange(g, text);
}
function palWants(pet, text) {
  const g = state.groups.find((x) => x.id === pet.group); if (!g?.flow?.names[pet.id]) return;
  addLog(pet, 'tool', `✍️ For the workflow: ${text}`);
  if (g.flow.asked >= 5 || g.flow.wishes.length >= 10) { g.flow.notes = [`😖 ${pet.name} asked for one more change. That is a lot, so say it here if you want it: ${clip(text, 160)}`]; persistSoon(); return tellGroups(); }   // (so pals can't keep making work for each other)
  g.flow.asked++; wantChange(g, text);
}
function workIn(g) {
  const { flow } = g, wishes = flow.wishes.slice(), members = inGroup(g).filter((p) => flow.names[p.id]).map((p) => ({ id: p.id, name: p.name }));
  if (changing.has(g.id) || !wishes.length || updating || swapping || handedOver) return;
  if (!members.length) { flow.wishes = []; return tellGroups(); }
  changing.add(g.id);
  changeFlow({ bin: CLAUDE_BIN, env: PAL_ENV, flow, members, wish: wishes.join('\n\n') }, (r) => {
    changing.delete(g.id); if (g.flow !== flow || !state.groups.includes(g)) return;
    const steps = r?.merge(flow.steps); flow.wishes.splice(0, wishes.length);
    if (steps) { flow.steps = steps; flow.changes.push(...wishes); flow.notes = r.notes; } else flow.notes = [`😖 I could not work this in, so the steps stay: ${clip(oneLine(wishes.join(' '), 400), 160)}`];
    persistSoon(); tellGroups(); goOn(g);
  });
}
// The model of a pal, until its first task: after that a change would make it read its whole conversation again
function changeBrain(body) {
  const pet = pets.get(String(body.petId)), next = cleanBrain({ ...pet?.brain, model: body.model ?? pet?.brain.model, effort: body.effort ?? pet?.brain.effort });
  if (!pet) throw fail(404, 'That pal is not here any more.');
  if (!isFresh(pet)) throw fail(409, `${pet.name} has started already, so its model stays.`);
  if ((body.model && !next.model) || (body.effort && !next.effort)) throw fail(400, 'That model or effort is not there.');
  pet.brain = next; persistSoon(); tellInfo(pet);
}

// ---------- one message from you to everyone in a group ----------
const inGroup = (g) => [...pets.values()].filter((p) => p.group === g.id && !p.special);
// Below the message, so nobody passes it on to pals that have it already. The Log keeps what you typed.
const groupNote = (g, me) => `\n\n[Added by Claude Pals: the user sent this to everyone in the group "${g.name}": ${inGroup(g).map((p) => (p === me ? `${p.name} (you)` : p.name)).join(', ')}. Each of them got it, so don't pass it on. Do only what concerns your own work. If nothing does, say so in one line.]`;
function messageGroup(body) {
  const g = state.groups.find((x) => x.id === String(body.id)), members = g ? inGroup(g) : [], images = cleanImages(body.images);
  if (!members.length) throw fail(404, 'There is nobody in that group any more.');
  const text = String(body.prompt || '').trim() || (images.length ? 'Please take a look at the attached picture.' : '');
  if (!text) throw fail(400, 'Say something first!');
  if (text.length > 20000) throw fail(400, 'That is a lot to say at once.');
  if (/^\/[\w:.-]+(?:\s|$)/.test(text)) throw fail(400, `${text.split(/\s/)[0]} goes to one pal at a time. Pick a pal for it.`);
  for (const pet of members) {
    youSpoke(pet);
    if (pet.busy) { pushMessage(pet, text, false, images, null, g); continue; }
    addLog(pet, 'you', text + imageNote(images), { group: g.name });
    if (!pet.role) giveRole(pet);
    emit({ type: 'start', petId: pet.id });
    run(pet, withTags(pet, text) + groupNote(g, pet), false, images);
  }
  return { sent: members.map((p) => p.id) };
}

// ---------- how a group is doing (group.mjs has the words) ----------
// The report is written from what the pals said already. Only the ones that are working are asked, because what the others said last is still true.
// There is no timer: a report starts when you open it for the first time or ask for an update, so nothing here can keep itself going.
const groupRuns = new Map();                                                    // group id -> the steps of the report being written, in memory only
const WAIT_FOR_ANSWERS = 60_000;
const andList = (names) => new Intl.ListFormat('en').format(names);
const groupById = (id) => { const g = state.groups.find((x) => x.id === String(id)); if (!g) throw fail(404, 'That group is not there any more.'); return g; };
const showGroup = ({ passed, report: r, flow, ...g }) => {                            // news: how many tasks its pals finished since the report
  const here = new Set(inGroup(g).map((p) => p.id));
  return { ...g, ...(flow ? { flow: { names: flow.names, duties: flow.duties, notes: flow.notes, wishes: flow.wishes, steps: flow.steps.map(({ said, ready, ...s }) => ({ ...s, ...(s.state === 'you' && said ? { said: said.length > 600 ? `…${said.slice(-600)}` : said } : {}) })) } } : {}), ...(groupRuns.has(g.id) ? { steps: groupRuns.get(g.id) } : {}), ...(r ? { report: { ...r, key: undefined }, news: state.journal.filter((e) => e.at > r.at && here.has(e.palId)).length } : {}) };
};
const saidIn = (p) => p.log.filter((e) => e.kind === 'pet' && !e.actor && e.text.trim());
// What a pal said about its last finished work, to pass on: { text, key }, or null when it is working, failed, or never finished anything
function finishedWork(p) {
  if (p.busy || p.waiting.length) return null;
  const last = p.log.findLast((e) => (e.kind === 'pet' && !e.actor && !e.status && e.text.trim()) || e.kind === 'err');
  return last?.kind === 'pet' ? { text: clip(last.text, 12_000), key: createHash('sha1').update(last.text).digest('hex').slice(0, 10) } : null;
}
const passKey = (from, to, work) => `${from.id}>${to.id}:${work.key}`;
function canPass(g, e) {
  if (g.flow && !isOver(g.flow)) return false;                                  // (its workflow does that)
  // Claude only proposes it. These are the rules, looked up again when it is sent
  const from = pets.get(e?.from), to = pets.get(e?.to), work = from && finishedWork(from);
  return !!work && !!to && from !== to && from.group === g.id && to.group === g.id && !to.special && !to.busy && !to.waiting.length && to.log.some(isAsk) && !(g.passed || []).includes(passKey(from, to, work));
}
function memberInfo(p) {
  const all = saidIn(p), last = all.at(-1), work = all.findLast((e) => !e.status), signs = openSignals(p).map((x) => x.record);
  const state = p.asks.size ? 'WAITING FOR AN APPROVAL from the boss' : p.waiting.length ? `PAUSED, because the usage limit was reached. Goes on by itself ${untilWhen()}` : p.busy ? `WORKING${p.last?.detail ? ` (now: ${clip(String(p.last.detail), 120)})` : ''}`
    : `NOT WORKING${signs.length ? `; ${signs.join('; ')}` : p.log.some(isAsk) ? '; finished its last task' : ''}`;
  const said = p.busy ? all.slice(-3) : work && last !== work ? [work, last] : all.slice(-1);
  return { id: p.id, name: p.name, role: p.role || '', folder: shortDir(p.cwd), working: p.busy, state, ask: p.log.findLast(isAsk)?.text ?? '', said: said.map((e) => e.text) };
}
// Asks one pal, and resolves to whether it answered in time
function askStatus(pet) {
  const from = pet.log.at(-1), since = () => { const i = pet.log.lastIndexOf(from); return i < 0 ? pet.log : pet.log.slice(i + 1); };
  if (pet.busy) {                                                               // it reads this after the step it is on, like any message
    pet.queued.push(Object.defineProperty({ id: randomUUID().slice(0, 6), text: '🗂️ Your group asks how it is going', now: false, status: true }, 'full', { value: { text: STATUS_QUESTION, images: [] } }));
    emit({ type: 'queued', petId: pet.id, item: pet.queued.at(-1) });
    if (wire(pet, userMsg(STATUS_QUESTION, []))) pet.sent++;
  } else { pet.status = true; addLog(pet, 'tool', '🗂️ Your group asks how it is going'); emit({ type: 'start', petId: pet.id }); run(pet, STATUS_QUESTION); }
  const item = pet.busy ? pet.queued.findLast((q) => q.status) : null, until = Date.now() + WAIT_FOR_ANSWERS;
  return new Promise((done) => {
    const look = () => {
      const news = since(), read = item ? news.findIndex((e) => e.reads === item.id) : 0;
      if (read >= 0 && news.slice(read).some((e) => e.kind === 'pet' && !e.actor)) return done(true);
      if (!pets.has(pet.id) || !pet.busy || Date.now() > until) return done(false);
      setTimeout(look, 250);
    };
    look();
  });
}
const mayAsk = (p) => !p.asks.size && !p.waiting.length && !p.trip && !p.stopping && (p.busy ? !!p.proc && p.stdinOpen && !p.between && !p.gotResult : !limits.paused && p.log.some(isAsk));
function updateGroup(g, how) {
  if (groupRuns.has(g.id) || (how?.first && g.flow)) return;                    // (one at a time: every page sees the same one. A workflow says it all already)
  if (!inGroup(g).length) throw fail(404, `Nobody is in ${g.name} yet. Put a pal in it with 🗂️ Group in its wheel.`);
  reportOn(g, how).catch((e) => console.error(e));
}
async function reportOn(g, { everyone = false, first = false } = {}) {
  const crew = inGroup(g), steps = []; groupRuns.set(g.id, steps); tellWhy();
  const step = (text) => { steps.push(text); tellGroups(); };
  try {
    const ask = first ? [] : crew.filter((p) => (everyone || p.busy) && mayAsk(p)), rest = crew.filter((p) => !ask.includes(p));
    if (first) step('📚 Reading what they already told you');
    else if (rest.length) step(`💤 No need to ask ${andList(rest.map((p) => p.name))}: what they said last is still true`);
    if (ask.length) step(`✈️ Asking ${andList(ask.map((p) => p.name))}`);
    await Promise.all(ask.map(async (p) => step(await askStatus(p) ? `💬 ${p.name} answered` : `⏳ No answer from ${p.name} yet: I use what I know`)));
    const now = inGroup(g).map(memberInfo), record = groupRecord(g.name, now), key = createHash('sha1').update(record).digest('hex').slice(0, 20);
    if (g.report?.key === key && !g.report.plain) g.report.at = Date.now();       // nothing happened since: it still holds, and costs nothing
    else if (now.length) {
      step('📝 Writing it up');
      const raw = await new Promise((done) => writeGroupReport({ bin: CLAUDE_BIN, env: PAL_ENV, record, names: now.map((m) => m.name) }, done)), newId = () => randomUUID().slice(0, 8);
      const form = raw && cleanForm(raw, now, newId);
      if (form) for (const m of now) if (!form.pals.some((e) => e.palId === m.id)) form.pals.push(plainForm([m]).pals[0]);   // (nobody is left out)
      g.report = { at: Date.now(), key, plain: !form, ...(form || plainForm(now)) };
    }
    if (g.report) g.report.pass = g.report.pass.filter((e) => e.done || canPass(g, e));
  } finally { groupRuns.delete(g.id); persistSoon(); if (state.groups.includes(g)) tellGroups(); tellWhy(); }
  if (g.auto && !first && state.groups.includes(g)) for (const e of g.report?.pass || []) if (!e.done && canPass(g, e)) passOn(g, e);   // you switched this on. Never from a pal that only just got something itself: it is working then
}
// Gives what one pal finished to the one that waits for it. The first pal is not woken: its answer is in its Log.
function passOn(g, e) {
  if (!e || e.done) throw fail(404, 'That was passed on already.');
  if (!canPass(g, e)) throw fail(409, 'That does not fit any more: one of them is working, or left. Ask for an update.');
  const from = pets.get(e.from), to = pets.get(e.to), work = finishedWork(from);
  e.done = true; g.passed = [...(g.passed || []), passKey(from, to, work)].slice(-MAX_PASSED);
  addLog(from, 'tool', `🤝 ${g.name} passed this on to ${to.name}`); addLog(to, 'mail', work.text, { from: from.name });
  emit({ type: 'mail', petId: from.id, to: to.id }); emit({ type: 'start', petId: to.id });
  run(to, wrapPass(from.name, g.name, work.text)); persistSoon(); tellGroups();
}
async function answerNeed(body) {
  const g = groupById(body.id), need = g.report?.needs.find((e) => e.id === String(body.need)), text = String(body.text ?? '').trim();
  if (!need || need.answer) throw fail(404, need ? 'You answered that one already.' : 'That question is not there any more.');
  if (!text) throw fail(400, 'Say something first!');
  if (!pets.has(need.palId)) throw fail(404, 'That pal is not here any more.');
  need.answer = clip(text, 300);                                                // (first, so a second click can't send it twice)
  try { const r = await startTask({ petId: need.palId, prompt: `About "${need.text}"\n\n${text}` }); persistSoon(); tellGroups(); return r; } catch (e) { need.answer = ''; throw e; }
}

async function startTask(body) {
  let prompt = String(body.prompt || '').trim();
  let lockPet = null, lockId = null;
  if (body.lockId) {                                                          // "Run" on a locked-skill card: the command comes from the card, not the browser
    lockPet = pets.get(String(body.petId)); const l = lockPet?.locks.get(String(body.lockId));
    if (!l) throw fail(404, 'That card is not there any more.');
    prompt = `/${l.skill}${l.args ? ` ${l.args}` : ''}`; lockId = String(body.lockId);
  }
  const images = lockId ? [] : cleanImages(body.images);
  if (!prompt && images.length) prompt = 'Please take a look at the attached picture.';
  if (!prompt) throw fail(400, 'Say something first!');
  if (prompt.length > 20000) throw fail(400, 'That is a lot to say at once.');
  const noPictures = () => { if (images.length) throw fail(400, 'Pictures only go with a normal message, not with /btw, /mcp or /allowed.'); };
  const side = /^\/btw(?:\s+([\s\S]*))?$/i.exec(prompt);
  if (side) {
    noPictures();                                                                // a quick side question: never touches the main task
    const pal = body.petId ? pets.get(String(body.petId)) : null;
    if (!pal) throw fail(400, '/btw asks a pal you already have a quick side question. Pick a pal first.');
    if (!side[1]?.trim()) throw fail(400, 'Add your question after /btw, like: /btw what does this folder do?');
    return askBtw(pal, side[1].trim());
  }
  const allowed = /^\/allowed(?:\s+(clear|remove)(?:\s+([\s\S]+))?)?\s*$/i.exec(prompt);
  if (allowed) {
    noPictures();                                                             // what "Always allow" saved: look at it, take rules back
    const pal = body.petId ? pets.get(String(body.petId)) : null;
    if (!pal) throw fail(400, '/allowed lists what you told pals to always allow. Pick a pal first.');
    addLog(pal, 'you', prompt);
    const act = (allowed[1] || '').toLowerCase(), arg = (allowed[2] || '').trim();
    if (act === 'clear') { const n = state.rules.length; state.rules = []; for (const p of pets.values()) p.friends.clear(); persistSoon(); addLog(pal, 'pet', n ? `Forgot all ${n} "always allow" rules. Everything asks again.` : 'There were no rules to forget.'); }
    else if (act === 'remove') {
      const n = Number(arg), hit = Number.isInteger(n) && n >= 1 && n <= state.rules.length ? state.rules[n - 1] : state.rules.find((r) => r === arg || r === `tool:${arg}`);
      if (hit) { state.rules = state.rules.filter((r) => r !== hit); persistSoon(); addLog(pal, 'pet', `Forgot the rule "${hit.replace(/^tool:/, '')}". It asks again now.`); }
      else addLog(pal, 'err', `No rule "${arg}". Say /allowed to see the numbered list.`);
    } else addLog(pal, 'pet', state.rules.length
      ? `**Always allowed (${state.rules.length})** — for every pal, in every folder\n\n` + state.rules.map((r, i) => `${i + 1}. \`${r.replace(/^tool:/, '')}\`${r.startsWith('tool:') ? ' (tool)' : ' …'}`).join('\n') + '\n\nTake one back with `/allowed remove <number>`, or everything with `/allowed clear`.'
      : 'Nothing is always allowed yet. Use **Always allow** on a question card to add something.');
    return { petId: pal.id, name: pal.name, mcp: true };                        // (same handling as /mcp: no task started, the answer lands in the Log)
  }
  if (/^\/mcp\s*$/i.test(prompt)) {
    noPictures();                                           // the terminal's /mcp screen can't run headless (it only prints one summary line), so list the servers ourselves
    const pal = body.petId ? pets.get(String(body.petId)) : null;
    if (!pal) throw fail(400, '/mcp shows the servers a pal can use. Pick a pal first.');
    return showMcp(pal);
  }
  const about = /^\/explain(?:\s+(.*))?$/i.exec(prompt);
  if (about) { noPictures(); return { explain: (about[1] || '').trim() }; }       // built in: the page opens its guide book with this
  if (/^\/summari[sz]e\s*$/i.test(prompt)) { noPictures(); startReport(); return { manager: 'report' }; }   // built in: the page opens the manager's report with this
  if (/^\/update\s*$/i.test(prompt)) {                                            // built in: how the group of this pal is doing. The page opens its report with this
    noPictures();
    const g = state.groups.find((x) => x.id === pets.get(String(body.petId))?.group);
    if (!g) throw fail(400, '/update tells how a group is doing. Pick a pal that is in one.');
    updateGroup(g); return { group: g.id };
  }
  const boss = /^\/manager(?:\s+([\s\S]*))?$/i.exec(prompt);
  if (boss) {                                                                   // the page opens the manager's panel with this
    noPictures();
    const task = (boss[1] || '').trim(), folder = body.petId ? pets.get(String(body.petId))?.cwd : body.cwd;
    if (task) await startScout({ task, folder });
    return { manager: true };
  }
  let pet;
  if (body.petId) {
    pet = pets.get(body.petId);
    if (!pet) throw fail(404, 'No such pet');
    if (isTrip(prompt)) {
      noPictures();
      if (!pet.sessionId) throw fail(400, `${pet.name} has nothing to take a break from yet.`);
      const who = { petId: pet.id, name: pet.name };
      if (pet.trip && pet.busy) throw fail(409, `${pet.name} is already on vacation.`);
      if (pet.busy) { if (!memoryOf(pet).booked) { pet.followups.push({ text: prompt }); tellMemory(pet); } return { ...who, booked: true }; }   // finish the task first, then go
      run(pet, prompt); return { ...who, ...(pet.busy ? { vacation: true } : { resting: true }) };
    }
    youSpoke(pet);
    if (pet.busy) { const r = pushMessage(pet, prompt, body.now === true, images); if (lockId) dropLock(pet, lockId); return { petId: pet.id, name: pet.name, ...r }; } // mid-task message
  } else {
    if (isTrip(prompt)) throw fail(400, '/compact sends a pal on vacation. Pick a pal first.');
    if (pets.size >= MAX_PETS) throw fail(429, 'The yard is full! Send a pal home first.');
    let cwd = DEFAULT_CWD;
    if (body.cwd) cwd = fullPath(body.cwd);
    const st = await stat(cwd).catch(() => null);
    if (!st?.isDirectory()) throw fail(400, `Folder not found: ${cwd}`);
    if (cwd !== DEFAULT_CWD) setFolders([cwd, ...state.folders]);
    const egg = rollEgg([...pets.values()]);
    pet = egg ? addPal(egg.name, cwd, { palette: egg.palette }) : addPal(freeName(), cwd);
  }
  if (lockId) dropLock(pet, lockId);
  addLog(pet, 'you', prompt + imageNote(images));
  if (!pet.role) giveRole(pet);
  run(pet, withTags(pet, prompt), false, images);
  return { petId: pet.id, name: pet.name, ...(pet.busy ? {} : { resting: true }) };
}

// ---------- /summarize: the manager's report ----------
// Pals that could not do tasks, from before the guide was a book and the manager told about the day: one you still have keeps its Log until you say bye
const SPECIAL = ['guide', 'scribe'];

// The guide tells what is new, one short line at a time (only the page that asked plays it)
async function tellNews() {
  const news = await updates.look();
  if (!news) throw fail(404, 'You already have the newest version');
  return { tour: newsTour(news) };
}

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const hhmm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const shortDir = (c) => String(c).replace(os.homedir(), '~');
// Everything we know about today: finished turns (from the journal, which includes pals that are gone), what live pals are doing right now,
// and pals still in the yard from earlier days (their last message may carry open items).
function todaysWork() {
  const since = startOfToday();
  const turns = state.journal.filter((e) => e.at >= since);
  const live = [], carry = [];
  for (const p of pets.values()) {
    if (p.special) continue;
    const lastAsk = [...p.log].reverse().find(isAsk)?.text ?? '';
    if (!lastAsk) continue;                                                           // never given a task
    const lastSaid = [...p.log].reverse().find((e) => e.kind === 'pet')?.text ?? '';
    const base = { pal: p.name, role: p.role || '', cwd: p.cwd, ask: clip(String(lastAsk).replace(/\s+/g, ' ').trim(), 500), at: p.lastActive };
    if (p.waiting.length) {                                                         // resting: say what it stopped on, and always how far it got
      const s = p.stoppedOn, state = `${s ? `PAUSED at ${hhmm(s.at)}${s.step ? ` while ${s.step}` : ''}` : 'NOT STARTED yet'}, because the usage limit was reached. Goes on by itself ${untilWhen()}`;
      live.push({ ...base, open: true, paused: true, step: s?.step || '', started: !!s, state, answer: clip(String(lastSaid).trim(), 1200) }); continue;
    }
    const sig = openSignals(p).filter((s) => s.sure).map((s) => s.record), hasToday = turns.some((e) => e.palId === p.id);
    if (sig.length) live.push({ ...base, open: true, working: p.busy && !p.asks.size, state: sig.join('; ') + (p.busy && p.last?.detail ? ` (now: ${clip(String(p.last.detail), 120)})` : ''), answer: hasToday ? '' : clip(String(lastSaid).trim(), 1200) });
    else if (!hasToday && p.lastActive >= since) live.push({ ...base, state: 'finished earlier today (only its last message is known)', answer: clip(String(lastSaid).trim(), 1200) });
    else if (!hasToday) carry.push({ ...base, state: `last active ${new Date(p.lastActive).toLocaleDateString()}; finished its last task`, answer: clip(String(lastSaid).trim(), 1000) });
  }
  carry.sort((a, b) => b.at - a.at);
  return { turns, live, carry: carry.slice(0, 8) };
}
function dayMaterial({ turns, live, carry }) {
  const parts = [];
  if (turns.length) parts.push('## Finished turns today\n' + turns.map((e) => `[${hhmm(e.at)}] ${e.pal}${e.role ? ` — ${e.role}` : ''}${e.group ? ` (group ${e.group})` : ''}, folder ${shortDir(e.cwd)} ${e.ok ? '✅' : '⚠️ FAILED'}\nASKED: ${e.ask}\nRESULT: ${e.answer || '(no text)'}`).join('\n\n'));
  const entry = (e) => `${e.pal}${e.role ? ` — ${e.role}` : ''}, folder ${shortDir(e.cwd)}: ${e.state}\nASKED: ${e.ask}${e.answer ? `\nLAST MESSAGE: ${e.answer}` : ''}`;
  if (live.length) parts.push('## Pals open right now, or not covered above (OPEN = it needs something)\n' + live.map((e) => `${e.open ? 'OPEN — ' : ''}${entry(e)}`).join('\n\n'));
  if (carry.length) parts.push('## Pals still in the yard from earlier days (look in their last message for work left over)\n' + carry.map(entry).join('\n\n'));
  return parts.join('\n\n').slice(-30_000);
}
// The manager tells about the day (report.mjs writes it). One report at a time, in memory, so every open page shows the same one.
// What needs you and what is open is not in it: that is your to-do list (state.todos, see todos.mjs).
let report = null;                                                              // { phase: 'busy' | 'ready' | 'empty', at, tasks, pals, plain, headline, done, paused, until, key }   key: a fingerprint of the record it was written from
const showReport = () => { if (!report) return null; const { key, ...open } = report; return open; };
// The last one is kept over a restart, so opening it again costs nothing
function savedReport(d) {
  const r = cleanReport(d);
  return r && { headline: r.headline, done: r.done, paused: r.paused, phase: 'ready', at: Number(d.at) || 0, tasks: Number(d.tasks) || 0, pals: Number(d.pals) || 0, plain: d.plain === true, until: String(d.until ?? '').slice(0, 40), key: String(d.key ?? '') };
}
// pal: who it is about, if you can still open that one · was, folder: for what no pal of now is on
const showTodos = () => state.todos.map(({ id, text, kind, note, done, palId, pal, cwd }) => ({ id, text, kind, note, done, ...(pets.has(palId) ? { pal: pets.get(palId).name } : { pal: '', was: pal, folder: cwd && shortDir(cwd) }) }));
const tellReport = () => emit({ type: 'report', report: showReport(), todos: showTodos() });
// You ticked an item, or wrote a note on it. The answer comes when it is on the disk. was: the note you started from, so a note from another page is never overwritten.
async function changeTodo(body) {
  const t = state.todos.find((x) => x.id === String(body.id));
  if (!t) throw fail(404, 'That one is not on your list any more.');
  if (typeof body.note === 'string') {
    const note = body.note.trim();
    if (note.length > MAX_NOTE) throw fail(400, `Too long: a note can be at most ${MAX_NOTE} characters.`);
    if (typeof body.was === 'string' && body.was !== t.note && note !== t.note) throw fail(409, 'This note was changed on another page. Have a look, then save again.');
    t.note = note;
  }
  if (typeof body.done === 'boolean') t.done = body.done ? t.done || Date.now() : 0;
  t.kept = true; tellReport();
  const saved = handedOver ? false : await (writing = writing.then(persistNow));
  if (!saved) throw fail(500, 'I could not save that to the disk. Try again in a moment.');
}
// The job for the manager, for items that no pal is on. Only the text: you look at it, and start the search yourself.
function handover(ids) {
  const items = state.todos.filter((t) => Array.isArray(ids) && ids.includes(t.id) && !t.done && !pets.has(t.palId));
  if (!items.length) throw fail(404, 'Those are not open any more.');
  if (new Set(items.map((t) => t.cwd)).size > 1) throw fail(400, 'A pal works in one folder. Hand these over one folder at a time.');
  const task = handoverJob(items, state.journal);
  if (!task) throw fail(400, 'That is a lot at once. Pick fewer tasks.');
  return { task, folder: items[0].cwd && shortDir(items[0].cwd), items: items.map((t) => t.id) };
}
function startReport() {
  if (report?.phase === 'busy') return;
  const work = todaysWork(), record = dayMaterial(work), key = createHash('sha1').update(record).digest('hex');   // (without your list: ticks and notes are no reason to write a new one)
  if (record && report?.key === key && !report.plain) return tellReport(); // nothing happened since the last one: it still holds, and costs nothing
  const mine = report = { phase: record ? 'busy' : 'empty', at: Date.now(), tasks: work.turns.length, pals: new Set([...work.turns, ...work.live].map((e) => e.pal)).size, until: limits.paused ? untilWhen() : '', key };
  tellReport();
  if (!record) return;
  const mylist = todosRecord(state.todos);
  writeReport({ bin: CLAUDE_BIN, env: PAL_ENV, record: [record, mylist.text].filter(Boolean).join('\n\n'), ids: mylist.ids }, (r) => {
    const names = new Set([...pets.values()].filter((p) => !p.special).map((p) => p.name)), known = (items) => items.map((e) => ({ ...e, pal: names.has(e.pal) ? e.pal : '' }));   // (only pals you can still open)
    const plain = plainReport(work), told = r || plain;
    told.paused = [...told.paused, ...plain.paused.filter((e) => !told.paused.some((x) => x.pal === e.pal))];   // (nobody who was paused is left out)
    const last = (test) => { const e = state.journal.findLast(test); return e && { id: e.palId, cwd: e.cwd, at: e.at }; };
    state.todos = mergeTodos(state.todos, told, {                               // (state.todos as it is now: you may have ticked while it was written)
      who: (name) => { const p = name && [...pets.values()].find((q) => !q.special && q.name === name); return p ? { id: p.id, cwd: p.cwd } : name ? last((e) => e.pal === name) : null; },
      here: (id) => pets.has(id), worked: (id) => pets.get(id)?.lastActive ?? last((e) => e.palId === id)?.at ?? 0, newId: () => randomUUID().slice(0, 6), now: Date.now() });
    Object.assign(mine, { headline: told.headline, phase: 'ready', plain: !r, done: known(told.done), paused: known(told.paused) });
    persistSoon();
    tellReport();
  });
}

// ---------- a pal's role ----------
// Headless sessions never get a title from Claude, so once a pal has its first job we ask the cheapest model for a 2-5 word title
// ("Fixing login redirect"). It happens once and then stays: you can rename it, and nothing re-titles it after that.
const cleanRole = (t) => String(t ?? '').replace(/[\r\n]+/g, ' ').replace(/^["'`*#\s-]+|["'`*.\s]+$/g, '').replace(/\s+/g, ' ').slice(0, 40);
const roleFallback = (text) => cleanRole(String(text).replace(/https?:\/\/\S+/g, ' ').split(/[.!?\n]/)[0]).split(' ').slice(0, 5).join(' ');
function setRole(pet, role, how) {
  pet.role = role; persistSoon(); emit({ type: 'role', petId: pet.id, role, how });
}
function giveRole(pet) {
  if (pet.role || pet.roleBusy || limits.paused) return;
  const first = pet.log.find(isAsk);
  const ask = String(first?.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 1500);
  if (!ask) return;
  pet.roleBusy = true;
  const done = (title) => { pet.roleBusy = false; if (pet.role || pet.retire || !pets.has(pet.id)) return; const t = cleanRole(title) || roleFallback(ask); if (t) setRole(pet, t, 'auto'); };
  const prompt = `Below is a request someone gave to an AI assistant. Do NOT do it. Reply with ONLY a 2-5 word job title (a short noun phrase such as "Fixing login redirect", no quotes, no period) that says what the assistant was asked to do.\n\nREQUEST: ${ask}`;
  let out = '', ended = false;
  const proc = spawn(CLAUDE_BIN, ['-p', '--model', 'haiku', '--no-session-persistence', '--tools', '', '--system-prompt', 'You write short job titles. You never do the request itself.'], { cwd: os.tmpdir(), env: PAL_ENV, stdio: ['pipe', 'pipe', 'ignore'] });
  const finish = (ok) => { if (ended) return; ended = true; clearTimeout(timer); const line = out.trim().split('\n')[0]; done(ok && line.split(/\s+/).length <= 8 ? line : ''); };
  const timer = setTimeout(() => { proc.kill('SIGTERM'); finish(false); }, 45_000);
  proc.stdin.on('error', () => {});
  proc.stdin.end(prompt);
  proc.stdout.on('data', (d) => { out = (out + d).slice(0, 2000); });
  proc.on('error', () => finish(false));
  proc.on('close', (code) => finish(code === 0));
}

// ---------- real terminal ----------
// Headless sessions can't do interactive things (logging in to an MCP server, the /mcp menu...). This opens Terminal.app in the
// pal's folder with a normal interactive Claude that starts on /mcp. Only the pal's own folder goes into the command (single-quoted).
const shq = (v) => `'${String(v).replace(/'/g, `'\\''`)}'`;
function openTerminal(pet) {
  if (!IS_MAC) throw fail(400, 'Opening a terminal only works on a Mac.');
  const cmd = `cd ${shq(pet.cwd)} && ${shq(CLAUDE_BIN)} /mcp`;
  spawn('osascript', ['-e', 'on run argv', '-e', 'tell application "Terminal"', '-e', 'activate', '-e', 'do script (item 1 of argv)', '-e', 'end tell', '-e', 'end run', '--', cmd], { stdio: 'ignore' }).on('error', () => {});
  return { opened: true };
}

// ---------- /mcp: the full server list ----------
// Headless Claude answers /mcp with a single "31 MCP servers: 9 connected..." line; the detailed screen only exists in the
// interactive terminal. `claude mcp list` is the same data (it health-checks every server), so we run that and lay it out.
function formatMcpList(out) {
  const groups = { ok: [], auth: [], bad: [] };
  for (const raw of String(out).split('\n')) {
    const m = /^(.+?): (.+) - (✔|✓|!|✗|✘|x)\s*(.*)$/.exec(raw.trim());
    if (!m) continue;
    const [, name, target, mark, status] = m;
    const item = { name, target: target.replace(/\s*\(HTTP\)$/, ''), status: status || '' };
    (mark === '✔' || mark === '✓' ? groups.ok : /auth/i.test(status) ? groups.auth : groups.bad).push(item);
  }
  const total = groups.ok.length + groups.auth.length + groups.bad.length;
  if (!total) return String(out).trim() || 'No MCP servers are set up.';
  const sec = (title, list, mark) => list.length ? `\n**${title} (${list.length})**\n` + list.map((i) => `- ${mark} **${i.name}**${i.status && mark === '❌' ? ` — ${i.status}` : ''}\n  \`${clip(i.target, 150)}\``).join('\n') + '\n' : '';
  return `**${total} MCP servers:** ${groups.ok.length} connected, ${groups.auth.length} need login, ${groups.bad.length} failed\n`
    + sec('Connected', groups.ok, '✅') + sec('Need authentication', groups.auth, '🔑') + sec('Failed', groups.bad, '❌')
    + (groups.auth.length ? '\nTo log in to one of these, click **⌨️ Terminal** under the log (it opens a normal Claude in Terminal on `/mcp`), pick the server, and finish in the browser.' : '');
}
function showMcp(pet) {
  addLog(pet, 'you', '/mcp');
  const proc = spawn(CLAUDE_BIN, ['mcp', 'list'], { cwd: pet.cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', done = false;
  const finish = (ok, text) => {
    if (done) return; done = true; clearTimeout(timer);
    if (!pets.has(pet.id)) return;
    addLog(pet, ok ? 'pet' : 'err', text);
  };
  const timer = setTimeout(() => { proc.kill('SIGTERM'); finish(false, 'Checking the MCP servers took too long (over 2 minutes).'); }, 120_000);
  proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.on('data', (d) => { err = (err + d).slice(-800); });
  proc.on('error', (e) => finish(false, `Could not start "${CLAUDE_BIN}": ${e.message}`));
  proc.on('close', (code) => finish(code === 0 || !!out.trim(), code === 0 || out.trim() ? formatMcpList(out) : err.trim() || 'Could not list the MCP servers.'));
  return { petId: pet.id, name: pet.name, mcp: true };
}

// ---------- /btw: a quick side question ----------
// Like in the terminal: the pal answers from what it already knows about the conversation, with no tools, and the
// answer never becomes part of the conversation. We ask a throw-away copy (fork) of the pal's session, so the real
// task keeps going untouched. (The first side question has to read the whole conversation once, so it can take a moment.)
const BTW_MAX = 3;
const btwWrap = (q) => `[Quick side question, like /btw. Answer it briefly and directly from what you already know in this conversation. Do not use any tools, do not continue or restart the main task, and do not offer to run anything.]\n\n${q}`;
function askBtw(pet, question) {
  if (limits.paused) throw fail(409, `Your usage limit is reached. ${pet.name} can answer ${untilWhen()}.`);
  if (pet.btw.size >= BTW_MAX) throw fail(429, 'Still answering a few side questions, give them a moment.');
  const id = randomUUID().slice(0, 6);
  // Same settings as the pal itself (so the saved conversation is reused instead of re-read), on a throw-away copy.
  // The instructions ride along in the question, and any tool request is turned down.
  const args = claudeArgs(pet);
  if (pet.sessionId) args.push('--resume', pet.sessionId, '--fork-session');
  const proc = spawn(CLAUDE_BIN, args, { cwd: pet.cwd, env: palEnv(pet), stdio: ['pipe', 'pipe', 'pipe'] });
  const job = { proc, err: '', text: '' }, costBefore = pet.pay.now.usd;
  pet.btw.set(id, job);
  addLog(pet, 'you', `/btw ${question}`);
  emit({ type: 'btwStart', petId: pet.id, id, q: question });
  const timer = setTimeout(() => proc.kill('SIGTERM'), 3 * 60_000);
  let ended = false, buf = '';
  const finish = (ok, text, usage) => {
    if (ended) return; ended = true; clearTimeout(timer); pet.btw.delete(id);
    try { proc.stdin.end(); } catch {}
    if (usage) { const hit = usage.cache_read_input_tokens || 0, all = hit + (usage.cache_creation_input_tokens || 0) + (usage.input_tokens || 0); console.log(`   /btw for ${pet.name}: reused ${hit} of ${all} tokens from the saved conversation`); }
    if (pet.retire || !pets.has(pet.id)) return;
    text = String(text || '').trim() || (ok ? 'Hmm, I have nothing to add.' : 'I could not answer that one.');
    addLog(pet, ok ? 'pet' : 'err', ok ? `💭 (btw) ${text}` : text);
    emit({ type: 'btwDone', petId: pet.id, id, ok, text });
    if (ok) desktopNotify(`💬 ${pet.name} answered your side question`, text.replace(/\s+/g, ' ').slice(0, 180));
  };
  proc.stdin.on('error', () => {});
  proc.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: btwWrap(withTags(pet, question, false)) } }) + '\n');   // on stdin, so it can never be read as a flag
  proc.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      let msg; try { msg = JSON.parse(line); } catch { continue; }
      if (msg.type === 'control_request' && msg.request?.subtype === 'can_use_tool') {
        try { proc.stdin.write(JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: msg.request_id, response: { behavior: 'deny', message: 'This is a quick side question: no tools. Just answer from what you already know.' } } }) + '\n'); } catch {}
      } else if (msg.type === 'control_request') {
        try { proc.stdin.write(JSON.stringify({ type: 'control_response', response: { subtype: 'error', request_id: msg.request_id, error: 'Not supported by Claude Pals' } }) + '\n'); } catch {}
      } else if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) {
        job.text = msg.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n') || job.text;
      } else if (msg.type === 'result') {
        // A saved conversation with a helper that never finished makes Claude send an empty "result" (0 turns, nothing said) right
        // when it starts. That is not the answer: wait for the real one, which follows.
        if (!msg.is_error && !msg.num_turns && !msg.result && !job.text) continue;
        noteSide(pet.pay, msg.usage, msg.total_cost_usd, costBefore); tellInfo(pet); persistSoon();
        if (msg.is_error) finish(false, typeof msg.result === 'string' && msg.result ? msg.result : 'Something went wrong with that side question.');
        else finish(true, typeof msg.result === 'string' && msg.result ? msg.result : job.text, msg.usage);
      }
    }
  });
  proc.stderr.on('data', (d) => { job.err = (job.err + d).slice(-800); });
  proc.on('error', (e) => finish(false, `Could not start "${CLAUDE_BIN}": ${e.message}`));
  proc.on('close', () => finish(false, job.err.trim() || 'I could not answer that one.'));
  return { petId: pet.id, name: pet.name, btw: id };
}

function retirePet(id) {
  const pet = pets.get(id);
  if (!pet) throw fail(404, 'No such pet');
  pet.retire = true;
  cancelAsks(pet);
  pet.followups = [];
  pet.proc?.kill('SIGTERM');
  for (const b of pet.btw.values()) b.proc.kill('SIGTERM');
  pets.delete(id);
  emit({ type: 'retired', petId: id });
  goOn(state.groups.find((g) => g.id === pet.group));
  if (state.todos.some((t) => t.palId === id)) tellReport();                    // (its items on your list are for somebody else now)
  persistSoon();
}

// A fingerprint of the page files. The page carries the one it was loaded with, and every hello carries the
// current one, so an open tab notices it is out of date (e.g. after an upgrade) and refreshes instead of
// silently ignoring things it doesn't understand.
function buildId() {
  const h = createHash('sha1');
  try { for (const f of readdirSync(pub).sort()) { const s = statSync(path.join(pub, f)); h.update(`${f}:${s.size}:${Math.floor(s.mtimeMs)};`); } } catch {}
  return h.digest('hex').slice(0, 10);
}

// Your worlds: the first one is free, the others cost coins. Until you pick one the page shows the Yard.
const hasWorld = (w) => (state.worlds.length ? state.worlds.includes(w) : w === 'yard');
// Themes: the first one of a world comes with it, your own files are free, and the others are sold in the shop.
const hasTheme = (id) => { const t = themes.get(id); return themes.has(id) && (t.own || id === WORLDS[t.world].theme || state.themes.includes(id)); };
const lastIn = (w) => themes.inWorld(w, hasTheme(state.looks[w]) ? state.looks[w] : null);
const themeNow = () => (hasTheme(state.theme) && hasWorld(themes.get(state.theme).world) ? state.theme : themes.inWorld(state.worlds[0] || 'yard') || DEFAULT_THEME);   // (its file can be gone)
const worldsInfo = () => ({ worlds: state.worlds, price: worldPrice(state.worlds.length) });
function wearTheme(theme) { state.theme = theme; state.looks[themes.get(theme).world] = theme; }
function getWorld(id) {
  if (typeof id !== 'string' || !Object.hasOwn(WORLDS, id)) throw fail(404, 'That world is not there.');
  if (state.worlds.includes(id)) throw fail(409, 'That world is yours already.');
  const price = worldPrice(state.worlds.length), coins = state.save?.coins || 0;
  if (coins < price) throw fail(402, `You need 🪙${price - coins} more coins for that world.`);
  if (price) state.save.coins -= price;
  state.worlds.push(id); wearTheme(lastIn(id)); persistSoon();
  emit({ type: 'worlds', ...worldsInfo(), got: id, coins: state.save?.coins ?? null }); emit({ type: 'theme', ...themeInfo() });
}
function getTheme(id) {
  if (typeof id !== 'string' || !themes.has(id)) throw fail(404, 'That theme is not there any more.');
  if (!hasWorld(themes.get(id).world)) throw fail(403, 'You have to get that world first.');
  if (hasTheme(id)) throw fail(409, 'That theme is yours already.');
  const coins = state.save?.coins || 0;
  if (coins < THEME_PRICE) throw fail(402, `You need 🪙${THEME_PRICE - coins} more coins for that theme.`);
  state.save.coins -= THEME_PRICE; state.themes.push(id); wearTheme(id); persistSoon();
  emit({ type: 'themeGot', id, coins: state.save.coins }); emit({ type: 'theme', ...themeInfo() });
}
const showThemes = () => { const info = themes.info(themeNow()); return { ...info, themes: info.themes.map((t) => ({ ...t, price: hasTheme(t.id) ? 0 : THEME_PRICE })) }; };
const themeInfo = () => ({ ...showThemes(), weather: state.weather, folder: USER_THEMES.replace(os.homedir(), '~') });
// Added, replaced or edited a theme file? Open pages change right away.
function checkThemes() { if (themes.scan()) emit({ type: 'theme', ...themeInfo() }); }

// Is there a new version on GitHub? Looked up at the start and then a few times a day (update.mjs).
const CHECK_EVERY = 6 * 3600_000;
let checking;
const updates = createUpdates({ dir: here, enabled: process.env.PALS_NO_UPDATE_CHECK !== '1', onChange: () => emit({ type: 'news', news: showNews() }) });
// launch.sh keeps its token in a file, so with another token the server was started by hand
const byLauncher = IS_MAC && (() => { try { return readFileSync(path.join(PALS_HOME, 'token'), 'utf8').trim() === TOKEN; } catch { return false; } })();
const showNews = () => updates.news && { step: updates.news.step, lines: updates.news.lines.map(tldr), more: updates.news.more, folder: here, launcher: byLauncher };

// "Update now": get the new version and restart into it. Only when nobody is working, because a restart would cut that short.
let updating = false;
const NOT_NOW = new Set(['/api/task', '/api/group/message', '/api/group/update', '/api/group/answer', '/api/group/pass', '/api/group/step', '/api/group/change', '/api/manager', '/api/manager/change', '/api/manager/hire', '/api/manager/report', '/api/now']);   // no new work while the server is about to restart
// Why a restart has to wait ('' = it can go ahead). The page shows the same sentence at the grey button.
function whyNot() {
  const all = [...pets.values()], list = (a) => new Intl.ListFormat('en').format(a), are = (a) => (a.length === 1 ? 'is' : 'are');
  const work = all.filter((p) => p.busy || p.asks.size).map((p) => p.name), side = all.filter((p) => p.btw.size).map((p) => p.name);
  const who = [
    work.length && `${work.length > 3 ? `${work.length} pals` : list(work)} ${are(work)} working`,
    side.length && `${side.length > 3 ? `${side.length} pals` : list(side)} ${are(side)} answering a side question`,
    search?.phase === 'busy' && 'the manager is looking for pals',
    report?.phase === 'busy' && 'your summary is being written',
    groupRuns.size && 'a group is writing its report',
  ].filter(Boolean);
  return who.length ? `Can't restart while ${list(who)}: it would cut the work short. Try again when the work is done.` : '';
}
// Claude Code itself: which version pals use, and a newer one when you ask for it (claude.mjs). Nothing restarts here.
const claude = createClaude({ bin: CLAUDE_BIN, enabled: process.env.PALS_NO_UPDATE_CHECK !== '1', onChange: () => emit({ type: 'claude', claude: claude.info() }, (res) => !res.phone) });
let swapping = false;                                                          // the update replaces the files pals run from: no new work until it is done
async function updateClaude() {
  if (updating) throw fail(409, 'Claude Pals is updating. Try again in a moment.');
  if (claude.info().updating) throw fail(409, 'Already updating…');
  if (!claude.safe()) { const why = whyNot(); if (why) throw fail(409, why.replace("Can't restart", "Can't update Claude Code")); swapping = true; }
  try { return await claude.update(); } catch (e) { throw fail(409, e.message); } finally { swapping = false; }
}
let toldWhy = '';
function tellWhy() { const why = whyNot(); if (why !== toldWhy) { toldWhy = why; emit({ type: 'blocked', why }); } }
function nobodyWorks() { const why = claude.info().updating ? 'Claude Code is updating. Try again when that is done.' : whyNot(); if (why) throw fail(409, why); }
async function updateNow() {
  if (updating) throw fail(409, 'Already updating…');
  nobodyWorks();
  updating = true;
  try { await updates.pull(); nobodyWorks(); } catch (e) { updating = false; throw e.status ? e : fail(409, e.message); }
  setTimeout(restart, 300);                                                    // (first let the page have its answer)
}
function restart() {
  const failed = (error) => { updating = false; emit({ type: 'news', news: showNews(), error }); };
  try { nobodyWorks(); } catch (e) { return failed(e.message); }               // (something that was just starting)
  if (!byLauncher) return handOver().catch((e) => console.error(e));
  // launch.sh stops this server and starts the new one. If it ends while we are still here, it did not restart.
  const script = spawn('/bin/bash', [path.join(here, 'launch.sh'), 'restart'], { cwd: here, detached: true, stdio: 'ignore', env: { ...process.env, PALS_NO_OPEN: '1' } });
  const stayed = () => failed('The restart did not work. Run ./launch.sh restart yourself.');
  script.on('error', stayed); script.on('exit', stayed); script.unref();
}
// Started by hand, there is no script: start the new server in the same terminal window, with the same link and settings.
// This process only stays to keep that window (and Ctrl+C) connected to it.
async function handOver() {
  clearTimeout(saveTimer); handedOver = true; phoneSetup.stop();
  await writing; await persistNow();
  search?.stop();
  for (const p of pets.values()) p.proc?.kill('SIGTERM');
  clearInterval(checking);
  for (const res of clients) res.end();
  await new Promise((r) => { server.close(r); server.closeAllConnections?.(); });
  const next = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, PET_TOKEN: TOKEN } });
  for (const s of ['SIGINT', 'SIGTERM']) { process.removeAllListeners(s); process.on(s, () => next.kill(s)); }
  next.on('error', (e) => { console.error(e); process.exit(1); });
  next.on('exit', (code) => process.exit(code ?? 0));
}

const NOT_HERE = 'You can only do this on the laptop itself.';
const helloEvent = (phone) => ({
  type: 'hello', phone: phone?.name || '', ...(phone ? {} : { ...phoneInfo(), claude: claude.info() }), build: buildId(), mode: MODE, cwd: DEFAULT_CWD, save: state.save, desktop: IS_MAC, alerts: state.alerts, groups: state.groups.map(showGroup), folders: showFolders(), manager: showSearch(), report: showReport(), todos: showTodos(), look: themeInfo(), ...worldsInfo(), place: PLACE, news: showNews(), blocked: phone ? NOT_HERE : whyNot(), limits: limits.info(),
  pets: [...pets.values()].map((p) => ({
    id: p.id, name: p.name, role: p.role || '', special: p.special || '', cwd: p.cwd, palette: p.palette, hat: p.hat, outfit: p.outfit, eyes: p.eyes, nose: p.nose, mouth: p.mouth, skin: p.skin, hair: p.hair, laptop: p.laptop, book: p.book, glass: p.glass, hammer: p.hammer, flash: p.flash, gear: p.gear, group: p.group || '', ...memoryOf(p), away: p.away, busy: p.busy, resting: p.waiting.length, info: infoOf(p), lastActive: p.lastActive, log: p.log, last: p.last,
    asks: [...p.asks.values()].map(publicAsk), queued: p.queued,
    locks: [...p.locks].map(([id, l]) => ({ id, ...l })),
    pending: [...p.pending.values()].map((t) => ({ id: t.id, actor: t.actor, tool: t.tool, action: t.action, detail: t.detail, at: t.at })),
    kids: [...p.kids].map(([id, k]) => ({ id, label: k.label, task: k.task, last: k.last })),
  })),
});

// ---------- http ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.webmanifest': 'application/manifest+json' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";
const PRIVATE = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

const server = http.createServer(async (req, res) => {
  try {
    const side = remote.side(req);
    if (!side) { res.writeHead(403).end('forbidden'); return; }
    let url; try { url = new URL(req.url, 'http://localhost'); decodeURIComponent(url.pathname); } catch { throw fail(400, 'bad address'); }
    const phone = side === 'phone' ? remote.phoneOf(req) : null;                 // (from outside the token does nothing)
    const known = side === 'phone' ? !!phone : authed(req, url);

    if (url.pathname === '/events') {
      if (!known) { res.writeHead(401).end('token please'); return; }
      res.writeHead(200, { ...PRIVATE, 'content-type': 'text/event-stream', connection: 'keep-alive', ...(phone ? { 'set-cookie': renew(req) } : {}) });
      res.phone = phone?.id;
      res.write(`data: ${JSON.stringify(helloEvent(phone))}\n\n`); res.helloSize = res.writableLength;   // (all the Logs: that takes a slow phone a while, and is no reason to give up on it)
      clients.add(res);
      const hb = setInterval(() => send(res, 'data: {"type":"hb"}\n\n'), 15000);   // a real event (not a comment) so the page can tell the stream is alive
      req.on('close', () => { clearInterval(hb); clients.delete(res); });
      return;
    }

    if (url.pathname === '/mcp' && side === 'laptop') { await mailRequest(req, res); return; }

    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'POST') throw fail(405, 'POST only');
      if (side === 'phone' && url.pathname === '/api/pair') {
        const { phone: added, cookie } = remote.pair(req, (await readJson(req, 1000)).code);
        console.log(`   Paired a phone: ${added.name}`); desktopNotify('📱 A phone can use your pals now', `${added.name}. Not you? Remove it in ⚙️ Settings → Phone.`, { force: true, always: true });
        res.writeHead(200, { ...PRIVATE, 'set-cookie': cookie }).end('{"ok":true}'); return;
      }
      if (!known) throw fail(401, side === 'phone' ? 'This phone is not paired.' : 'Open the link printed in the terminal (it has the token).');
      if (phone && LAPTOP_ONLY.has(url.pathname)) throw fail(403, NOT_HERE);
      const body = await readJson(req, ['/api/task', '/api/group/message'].includes(url.pathname) ? 30_000_000 : 1_000_000);
      if (phone && !remote.phoneOf(req)) throw fail(401, 'This phone is not paired.');   // (removed while it was still sending)
      let out = { ok: true };
      if (updating && NOT_NOW.has(url.pathname)) throw fail(409, 'Claude Pals is updating. Try again in a moment.');
      if (swapping && NOT_NOW.has(url.pathname)) throw fail(409, 'Claude Code is updating. Try again in a moment.');
      if (url.pathname === '/api/task') out = await startTask(body);
      else if (url.pathname === '/api/group/message') out = messageGroup(body);
      else if (url.pathname === '/api/group/update') { const g = groupById(body.id); if (body.first !== true || !g.report) updateGroup(g, { everyone: body.everyone === true, first: body.first === true }); }
      else if (url.pathname === '/api/group/answer') out = await answerNeed(body);
      else if (url.pathname === '/api/group/pass') { const g = groupById(body.id); passOn(g, g.report?.pass.find((e) => e.id === String(body.pass))); }
      else if (url.pathname === '/api/manager') await startScout(body);
      else if (url.pathname === '/api/manager/end') { if (search?.back) search.back(); else endSearch(); }
      else if (url.pathname === '/api/manager/change') changePlan(body);
      else if (url.pathname === '/api/manager/report') startReport();
      else if (url.pathname === '/api/manager/todo') await changeTodo(body);
      else if (url.pathname === '/api/manager/handover') out = handover(body.ids);
      else if (url.pathname === '/api/manager/hire') out = hire(body);
      else if (url.pathname === '/api/manager/standards') out = await standards(body);
      else if (url.pathname === '/api/group/step') await decideStep(body);
      else if (url.pathname === '/api/group/change') changeRunning(body);
      else if (url.pathname === '/api/brain') changeBrain(body);
      else if (url.pathname === '/api/stop') stopPet(pets.get(body.petId));
      else if (url.pathname === '/api/lock/dismiss') { const pal = pets.get(String(body.petId)); if (pal) dropLock(pal, String(body.id)); }
      else if (url.pathname === '/api/terminal') { const pal = pets.get(String(body.petId)); if (!pal) throw fail(404, 'No such pet'); out = openTerminal(pal); }
      else if (url.pathname === '/api/leftovers') { const pal = pets.get(String(body.petId)); if (!pal) throw fail(404, 'No such pet'); out = { left: leftovers(pal, report, state.todos) }; }
      else if (url.pathname === '/api/retire') retirePet(body.petId);
      else if (url.pathname === '/api/read') { const pal = pets.get(String(body.petId)); if (!pal) throw fail(404, 'No such pet'); markRead(pal); }
      else if (url.pathname === '/api/phone/switch') await (body.on === true ? phoneSetup.on() : phoneSetup.off());
      else if (url.pathname === '/api/phone/code') out = remote.newCode();
      else if (url.pathname === '/api/phone/forget') remote.forget(String(body.id));
      else if (url.pathname === '/api/phone/leave' && phone) { remote.forget(phone.id); res.setHeader('set-cookie', NO_COOKIE); }
      else if (url.pathname === '/api/presence') presence = { focused: body.focused === true, at: Date.now() };
      else if (url.pathname === '/api/news') await updates.look();
      else if (url.pathname === '/api/news/update') await updateNow();
      else if (url.pathname === '/api/claude') { await claude.look(); out = claude.info(); }
      else if (url.pathname === '/api/claude/update') out = await updateClaude();
      else if (url.pathname === '/api/limits') {                               // { on } the switch · { five, week } in %, 0 = no limit · { anyway: true } keeps working until the reset · nothing: just look
        const next = Object.fromEntries(['five', 'week'].filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
        if (Object.values(next).some((v) => !Number.isInteger(v) || v < 0 || v > 100)) throw fail(400, 'A limit is a whole number from 1 to 100. Leave it empty for no limit.');
        if (typeof body.on === 'boolean') next.on = body.on;
        if (body.anyway === true) limits.goOn(); else if (Object.keys(next).length) { await limits.set(next); persistSoon(); } else await limits.look();
        out = limits.info();
      }
      else if (url.pathname === '/api/news/tour') out = await tellNews();
      else if (url.pathname === '/api/prefs') {
        if (typeof body.alerts === 'boolean') { state.alerts = body.alerts; persistSoon(); }
        if (body.theme !== undefined || body.world !== undefined || typeof body.weather === 'boolean') {
          checkThemes();
          if (body.world !== undefined && !Object.hasOwn(WORLDS, body.world)) throw fail(404, 'That world is not there.');
          const theme = body.theme ?? (body.world ? lastIn(body.world) : themeNow());   // through the portal: back to the theme you had there
          if (body.theme !== undefined || body.world) { if (!themes.has(theme)) throw fail(404, 'That theme is not there any more.'); if (!hasWorld(themes.get(theme).world)) throw fail(403, 'You have to get that world first.'); if (!hasTheme(theme)) throw fail(403, 'That theme is in the shop.'); wearTheme(theme); }
          if (typeof body.weather === 'boolean') state.weather = body.weather;
          persistSoon(); emit({ type: 'theme', ...themeInfo() });
        }
      }
      else if (url.pathname === '/api/alerts/test') desktopNotify('🔔 Alerts are on', "I'll ping you here when a pal needs you or is waiting for you.", { force: true });
      else if (url.pathname === '/api/now') {
        const pet = pets.get(String(body.petId));
        if (!pet || !sendQueuedNow(pet, String(body.id))) throw fail(404, 'That message was already read.');
      }
      else if (url.pathname === '/api/answer') {
        const pet = pets.get(String(body.petId)), ask = pet?.asks.get(String(body.askId));
        if (!ask || !['allow', 'deny', 'always', 'answer'].includes(body.decision)) throw fail(404, 'That question is not waiting any more.');
        const answers = body.decision === 'answer' ? cleanAnswers(ask, body.answers) : undefined;
        if (body.decision === 'answer' && !answers) throw fail(400, 'Please answer every question first.');
        if (!settleAsk(pet, ask.id, body.decision, undefined, answers)) throw fail(404, 'That question is not waiting any more.');
      }
      else if (url.pathname === '/api/role') {
        const pet = pets.get(String(body.petId));
        if (!pet) throw fail(404, 'That pal is not here any more.');
        const role = cleanRole(body.role);
        setRole(pet, role, 'you');
        if (!role) giveRole(pet);                // cleared: the next title comes from the first job again
      }
      else if (url.pathname === '/api/group') {                                // make, rename, recolour or delete a group
        const act = String(body.action), g = state.groups.find((x) => x.id === String(body.id));
        if (act === 'create') {
          const name = cleanGroupName(body.name);
          if (!name) throw fail(400, 'Give the group a name.');
          if (state.groups.length >= MAX_GROUPS) throw fail(400, `That is plenty of groups (${MAX_GROUPS} at most).`);
          out = makeGroup(name, body.color);
        } else if (!g) throw fail(404, 'That group is not there any more.');
        else if (act === 'rename') { const name = cleanGroupName(body.name); if (!name) throw fail(400, 'Give the group a name.'); g.name = name; }
        else if (act === 'color') { if (!GROUP_COLORS.includes(body.color)) throw fail(400, 'Not one of the group colours.'); g.color = body.color; }
        else if (act === 'clear') { if (g.flow && (!isOver(g.flow) || g.flow.wishes.length)) throw fail(409, 'The workflow is not finished yet.'); delete g.flow; }   // put a finished workflow away
        else if (act === 'auto') g.auto = body.on === true;                    // pass on finished work by itself, after an update
        else if (act === 'delete') { state.groups = state.groups.filter((x) => x !== g); for (const q of pets.values()) if (q.group === g.id) q.group = ''; }
        else throw fail(400, 'Unknown group action.');
        persistSoon(); tellGroups();
      }
      else if (url.pathname === '/api/pet-group') {                            // put a pal in a group ('' = no group)
        const pet = pets.get(String(body.petId)), id = String(body.groupId || '');
        if (!pet) throw fail(404, 'That pal is not here any more.');
        if (id && !state.groups.some((x) => x.id === id)) throw fail(404, 'That group is not there any more.');
        const was = state.groups.find((x) => x.id === pet.group);
        pet.group = id; persistSoon(); emit({ type: 'group', petId: pet.id, group: id }); goOn(was);
      }
      else if (url.pathname === '/api/hat') {
        const pet = pets.get(String(body.petId));
        if (!pet || !HATS.includes(body.hat)) throw fail(404, 'That pal is not here any more.');
        if (!itemFits('yard', 'hat', body.hat, pet.palette)) throw fail(400, 'That does not fit this kind of pal.');
        pet.hat = body.hat; persistSoon(); emit({ type: 'hat', petId: pet.id, hat: pet.hat });
      }
      else if (url.pathname === '/api/outfit') {
        const pet = pets.get(String(body.petId));
        if (!pet || !OUTFITS.includes(body.outfit)) throw fail(404, 'That pal is not here any more.');
        pet.outfit = body.outfit; persistSoon(); emit({ type: 'outfit', petId: pet.id, outfit: pet.outfit });
      }
      else if (url.pathname === '/api/face') {
        const pet = pets.get(String(body.petId));
        if (!pet || !FACE_KINDS.includes(body.kind)) throw fail(404, 'That pal is not here any more.');
        if (!faceOk(body.kind, body.id, speciesOf(pet.palette), isBoyPalette(pet.palette))) throw fail(400, 'That does not fit this kind of pal.');
        pet[body.kind] = body.id; persistSoon(); emit({ type: 'face', petId: pet.id, eyes: pet.eyes, nose: pet.nose, mouth: pet.mouth, skin: pet.skin, hair: pet.hair, laptop: pet.laptop, book: pet.book, glass: pet.glass, hammer: pet.hammer, flash: pet.flash });
      }
      else if (url.pathname === '/api/world') getWorld(body.id);
      else if (url.pathname === '/api/theme') getTheme(body.id);
      else if (url.pathname === '/api/gear') {                                  // what it wears in a world: one thing for each slot, or none
        const pet = pets.get(String(body.petId)), { world, slot, id } = body;
        if (!pet) throw fail(404, 'That pal is not here any more.');
        if ((world === 'yard' && slot === 'hat') || !Object.hasOwn(SHOPS, String(world)) || (id === null ? !SHOPS[world].slots.some((s) => s.id === slot) : !itemOf(world, slot, id))) throw fail(400, 'No shop sells that.');
        if (id !== null && !itemFits(world, slot, id, pet.palette)) throw fail(400, 'That does not fit this kind of pal.');
        pet.gear = cleanGear({ ...pet.gear, [world]: { ...pet.gear[world], [slot]: id } }); persistSoon(); emit({ type: 'gear', petId: pet.id, gear: pet.gear });
      }
      else if (url.pathname === '/api/save') { const guide = state.save?.guide; state.save = cleanSave(body.save); state.save.guide ||= guide || null; persistSoon(); emit({ type: 'save', save: state.save, page: String(body.page || '').slice(0, 40) }); }   // (your laptop and your phone show the same coins)
      else if (url.pathname === '/api/folders/forget') { const f = fullPath(body.folder); setFolders(state.folders.filter((x) => x !== f)); }
      else if (url.pathname === '/api/commands') {
        const pet = body.petId ? pets.get(body.petId) : null;
        let cwd = pet ? pet.cwd : body.cwd ? fullPath(body.cwd) : DEFAULT_CWD;
        if (!(await stat(cwd).catch(() => null))?.isDirectory()) cwd = DEFAULT_CWD;
        out = { cwd, commands: await listCommands(cwd) };
      }
      else throw fail(404, 'unknown endpoint');
      res.writeHead(200, PRIVATE).end(JSON.stringify(out));
      return;
    }

    // static files
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const file = path.resolve(pub, rel);
    if (!file.startsWith(pub + path.sep)) { res.writeHead(403).end('forbidden'); return; }
    const data = await (rel === 'theme-base.css' ? themes.base() : rel.startsWith('themes/') ? themes.read(rel.slice(7)) : readFile(file)).catch(() => null);
    if (!data) { res.writeHead(404).end('not found'); return; }
    const look = themes.get(themeNow());
    const body = rel === 'index.html' ? Buffer.from(data.toString().replace('__BUILD__', buildId()).replace('__THEME__', () => themes.href(themeNow())).replace('__WORLD__', look.world).replace('__SCENE__', look.scene)) : data;
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }).end(body);
  } catch (e) {
    const status = e.status || 500;
    if (!res.headersSent) res.writeHead(status, PRIVATE);
    res.end(JSON.stringify({ error: e.status ? e.message : 'server error' }));
    if (!e.status) console.error(e);
  }
});

// An earlier build cut saved messages at 2000 characters (ending in "…"). Claude keeps the full text in its own session
// files, so put the cut ones back. Only touches entries that look cut, so after one run there is nothing left to do.
async function recoverCutMessages() {
  let fixed = 0;
  for (const pet of pets.values()) {
    const cut = pet.log.filter((e) => e.kind === 'pet' && e.text.length >= 1990 && e.text.length <= 2000 && e.text.endsWith('…'));
    if (!cut.length) continue;
    const dir = path.join(os.homedir(), '.claude', 'projects', pet.cwd.replace(/[^A-Za-z0-9]/g, '-'));
    const files = [];
    for (const f of await readdir(dir).catch(() => [])) {
      const st = f.endsWith('.jsonl') ? await stat(path.join(dir, f)).catch(() => null) : null;
      if (st && st.size < 80e6) files.push({ f, m: st.mtimeMs });
    }
    files.sort((a, b) => b.m - a.m);
    const texts = [];
    for (const { f } of files.slice(0, 80)) {
      const raw = await readFile(path.join(dir, f), 'utf8').catch(() => '');
      for (const line of raw.split('\n')) {
        if (!line.includes('"assistant"')) continue;
        try { for (const b of JSON.parse(line).message?.content ?? []) if (b.type === 'text' && b.text.length > 1990) texts.push(b.text); } catch {}
      }
    }
    for (const e of cut) {
      const key = e.text.slice(0, 1900), full = texts.find((t) => t.startsWith(key) && t.length > e.text.length);
      if (full) { e.text = clip(full, MAX_ENTRY); fixed++; }
    }
  }
  if (fixed) { console.log(`   Restored ${fixed} cut message${fixed === 1 ? '' : 's'} from Claude's session files`); persistSoon(); }
}

loadState();
await mkdir(USER_THEMES, { recursive: true, mode: 0o700 }).catch(() => {});
themes.scan();
setInterval(() => { if (clients.size) checkThemes(); }, 1500);
server.listen(PORT, HOST, () => {
  console.log(`\n🐾 Claude Pals is up (${MODE} mode, default folder: ${DEFAULT_CWD})\n   Open: ${byLauncher ? './launch.sh url shows the link' : `http://localhost:${PORT}/?t=${TOKEN}`}\n`);   // (launch.sh keeps this output in a file: no token in there)
  if (remote.on) console.log(`   📱 Phone access: ${remote.origin}\n`);
  phoneSetup.check();
  recoverCutMessages().catch((e) => console.error('could not restore cut messages:', e.message));
  if (limits.info().on) limits.look();
  for (const g of state.groups) goOn(g);                                       // (a step was just done when the server stopped)
  setInterval(() => { if (handedOver) return; limits.tick(); if (!limits.paused) for (const p of pets.values()) wakePet(p); }, Math.min(15_000, Number(process.env.PALS_USAGE_MS) || 15_000));
  updates.check(); claude.look(); checking = setInterval(() => { updates.check(); claude.look(); }, CHECK_EVERY);
});

async function shutdown() {
  clearTimeout(saveTimer); phoneSetup.stop();
  await writing; await persistNow(); // save first, while busy flags are still set
  search?.stop();
  for (const p of pets.values()) p.proc?.kill('SIGTERM');
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
