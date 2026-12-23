# Themes

Click **🎨 Theme** to switch between Meadow, Night, Beach and Autumn. A theme is one `.css` file, so making your own takes no code:

1. Copy [`themes/meadow.css`](../themes/meadow.css) (it lists every setting) to `~/.claude-pals/themes/my-theme.css`.
2. Change the name in its first line, `/* Theme: My theme */`, and any colours you like. You can delete the lines you don't change.
3. Pick it in the 🎨 menu.

Save or replace the file and the open page changes by itself, with no restart. Your themes stay when you update the app. A file with the same name as a built-in theme (like `night.css`) is used instead of it.

The sky follows your computer's clock and the season (see `PET_LOCATION` in [Settings](settings.md)). The three `--sky-…` colours are the sky by day; the page mixes the other times over them. Set `--sky-cycle: off;` to keep your sky the same all day, like Night does.

For a picture in the sky, put it in the same folder and set `--backdrop: url('/themes/my-picture.jpg');`. A picture stays the same all day.

Only use theme files from people you trust: a theme can change or hide anything on the page, including the Allow / No buttons.
