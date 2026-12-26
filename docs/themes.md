# Themes

Open the shop and pick **🎨 Themes** to switch between the themes of the world you are in. To go to another world, click the logo (on a phone: tap the logo, then **🌀 Worlds**). A world comes with its first theme, and the shop sells the others. Your own themes are free. A theme is one `.css` file, so making your own takes no code:

1. Copy the first theme of a world to `~/.claude-pals/themes/my-theme.css`. It lists every setting of that world.
2. Change the name in its first line, `/* Theme: My theme */`, and any colours you like. You can delete the lines you don't change, but keep `--world`.
3. Pick it in that world's shop, under **🎨 Themes**.

| World | `--world` | First theme | `--scene` |
|---|---|---|---|
| The Yard | `yard` | [`meadow.css`](../themes/meadow.css) | `meadow`, `autumn`, `beach`, `night` |
| Robot Arcade | `robot` | [`city.css`](../themes/city.css) | `city`, `space`, `lava`, `green` |
| Critter Trail | `trail` | [`islands.css`](../themes/islands.css) | `morning`, `blossom`, `snow`, `cave` |
| Binary | `bin` | [`paper.css`](../themes/paper.css) | `paper`, `ink`, `blueprint`, `copper` |

`--scene` is the scenery, like the beach or the glowing mushrooms. A theme without `--world` is for the Yard. Whatever a theme leaves out comes from the first theme of its world.

Save or replace the file and the open page changes by itself, with no restart. Your themes stay when you update the app. A file with the same name as a built-in theme (like `night.css`) is used instead of it.

## The sky
The sky follows your computer's clock and the season (see `PET_LOCATION` in [Settings](settings.md)). The sky colours in the file are the sky by day; the page mixes the other times over them. `--sky-cycle` says how much: `on`, a percentage like `60%` for a gentler change, or `off` to keep the sky the same all day, like Night does.

For a picture in the sky, put it in the same folder and set `--backdrop: url('/themes/my-picture.jpg');`. A picture stays the same all day.

The weather is made up from the scenery. **🌦️ Weather** in **⚙️ Settings** switches it off.

## The menus
A world gives its menus their shape, and your theme gives them their colours: `--panel`, `--line`, `--text`, `--accent` and the others in the file. The frame comes from the scenery: `--hill-edge` in the Yard, `--edge1` and `--edge2` in the Robot Arcade, `--wood` and `--wood2` on the Critter Trail, `--line` in Binary.

## Be careful
Only use theme files from people you trust: a theme can change or hide anything on the page, including the Allow / No buttons.
