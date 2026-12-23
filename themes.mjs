// Themes: one .css file per theme. The ones that come with the app are in ./themes, your own go in ~/.claude-pals/themes.
// A file of yours with the same name as a built-in one is used instead of it. No restart needed: the server looks for changes.

import { readdirSync, statSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const DEFAULT_THEME = 'meadow';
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
      return { id, name, own, colors: ['sky-top', 'hill-front', 'accent'].map(color) };
    }).sort((a, b) => (b.id === DEFAULT_THEME) - (a.id === DEFAULT_THEME) || a.name.localeCompare(b.name));
    return true;
  }

  const has = (id) => list.some((t) => t.id === id);
  const pick = (id) => (has(id) ? id : DEFAULT_THEME);                    // a theme whose file is gone falls back to the default
  return {
    scan, has, pick,
    info: (id) => ({ theme: pick(id), themes: list, version: print }),
    href: (id) => `themes/${encodeURIComponent(pick(id))}.css?v=${print}`,
    // A theme file, or a picture next to it.
    async read(name) {
      if (!plainName(name) || !SERVED.includes(path.extname(name).toLowerCase())) return null;
      for (const dir of [userDir, builtinDir]) {
        const file = path.join(dir, name), s = await stat(file).catch(() => null);
        if (s?.isFile() && s.size <= MAX_FILE) return readFile(file).catch(() => null);
      }
      return null;
    },
    base: () => readFile(path.join(builtinDir, `${DEFAULT_THEME}.css`)),   // always loaded first, so a theme only has to list what it changes
  };
}
