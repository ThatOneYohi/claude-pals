// Themes: one .css file per theme. The ones that come with the app are in ./themes, your own go in ~/.claude-pals/themes.
// A file of yours with the same name as a built-in one is used instead of it. No restart needed: the server looks for changes.

import { readdirSync, statSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const DEFAULT_THEME = 'meadow';
// A theme belongs to a world (`--world`, public/worlds.js draws them). For each: its first theme, the scenery when a theme names none, and the colours shown in the menu.
export const WORLDS = {
  yard: { theme: DEFAULT_THEME, scene: 'meadow', dots: ['sky-top', 'hill-front', 'accent'] },
  robot: { theme: 'city', scene: 'city', dots: ['b3', 'f1', 'accent'] },
  trail: { theme: 'islands', scene: 'morning', dots: ['sky-top', 't-grass', 'accent'] },
  bin: { theme: 'paper', scene: 'paper', dots: ['paper', 'ln', 'accent'] },
};
const setting = (css, name) => css.match(new RegExp(`--${name}\\s*:\\s*([^;}]+)`))?.[1].replace(/\/\*.*?\*\//gs, '').trim() || '';
const worldIn = (css) => { const w = setting(css, 'world'); return Object.hasOwn(WORLDS, w) ? w : 'yard'; };
const MAX_THEMES = 100, MAX_CSS = 2_000_000, MAX_FILE = 20_000_000;
const SERVED = ['.css', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
const plainName = (f) => !/[/\\\0]/.test(f) && !f.startsWith('.') && f.length <= 100;

export function createThemes(builtinDir, userDir) {
  let print = null, list = [];

  // Returns true when something changed since the last look.
  function scan() {
    const found = new Map(), h = createHash('sha1');
    for (const [dir, own] of [[builtinDir, false], [userDir, true]]) {   // yours last, so they win
      let files = [];
      try { files = readdirSync(dir).sort(); } catch {}
      for (const f of files) {
        if (!plainName(f) || !SERVED.includes(path.extname(f).toLowerCase())) continue;
        try {
          const s = statSync(path.join(dir, f));
          if (!s.isFile()) continue;
          h.update(`${own}:${f}:${s.size}:${s.mtimeMs};`);
          if (f.endsWith('.css') && s.size <= MAX_CSS) found.set(f.slice(0, -4), { file: path.join(dir, f), own });
        } catch {}                                                        // (deleted while we were looking)
      }
    }
    const now = h.digest('hex').slice(0, 10);
    if (now === print) return false;
    print = now;
    list = [...found].slice(0, MAX_THEMES).map(([id, { file, own }]) => {
      let css = ''; try { css = readFileSync(file, 'utf8'); } catch {}
      const color = (name) => css.match(new RegExp(`--${name}\\s*:\\s*(#[0-9a-f]{3,8})\\b`, 'i'))?.[1] || '';
      const name = css.slice(0, 2000).match(/\/\*\s*Theme:\s*([^\n*]{1,40})/i)?.[1].trim() || id;
      const world = worldIn(css), sea = setting(css, 'sea'), named = setting(css, 'scene');
      const scene = /^[a-z]{1,20}$/.test(named) ? named : world === 'yard' && sea && sea !== 'transparent' ? 'beach' : WORLDS[world].scene;   // (themes from before there were worlds: the one with water is a beach)
      return { id, name, own, world, scene, colors: WORLDS[world].dots.map(color) };
    }).sort((a, b) => (b.id === DEFAULT_THEME) - (a.id === DEFAULT_THEME) || a.name.localeCompare(b.name));
    return true;
  }

  const has = (id) => list.some((t) => t.id === id);
  const pick = (id) => (has(id) ? id : DEFAULT_THEME);                    // a theme whose file is gone falls back to the default
  const get = (id) => list.find((t) => t.id === pick(id)) || { world: 'yard', scene: WORLDS.yard.scene };
  return {
    scan, has, pick, get,
    // The theme to use in a world: the one you had there last, else its first one
    inWorld: (world, last) => [last, WORLDS[world].theme, ...list.map((t) => t.id)].find((id) => list.some((t) => t.id === id && t.world === world)) || null,
    info: (id) => ({ theme: pick(id), themes: list, version: print }),
    href: (id) => `themes/${encodeURIComponent(pick(id))}.css?v=${print}`,
    // A theme file, or a picture next to it.
    async read(name) {
      if (!plainName(name) || !SERVED.includes(path.extname(name).toLowerCase())) return null;
      for (const dir of [userDir, builtinDir]) {
        const file = path.join(dir, name), s = await stat(file).catch(() => null);
        if (!s?.isFile() || s.size > MAX_FILE) continue;
        const data = await readFile(file).catch(() => null), first = data && name.endsWith('.css') && WORLDS[worldIn(data.toString())].theme;
        if (!first || first === DEFAULT_THEME || name === `${first}.css`) return data;
        return Buffer.concat([await readFile(path.join(builtinDir, `${first}.css`)), Buffer.from('\n'), data]);   // what it leaves out comes from the first theme of its world
      }
      return null;
    },
    base: () => readFile(path.join(builtinDir, `${DEFAULT_THEME}.css`)),   // always loaded first, so a theme only has to list what it changes
  };
}
