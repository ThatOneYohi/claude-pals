# Changelog

What changed for people who use Claude Pals, newest first. The format follows [Keep a Changelog](https://keepachangelog.com).

## Unreleased

### Added
- `/explain` is now a live tour: the guide pal hops around the page, lights up each part and shows how it works. The full text is still in its Log.
- Separate pages for [settings](docs/settings.md), [themes](docs/themes.md) and [how it works](docs/how-it-works.md), so the README stays short.
- Themes: Meadow, Night, Beach and Autumn, or your own `.css` file. Open pages update when a theme file changes.
- A prompt in the README that lets your AI assistant set up Claude Pals for you.
- License: free for noncommercial use, under PolyForm Noncommercial 1.0.0.
- The first version of Claude Pals.

### Changed
- New pals always get a random look, different from the pals you already have. The "Pick a look" row is gone.

### Fixed
- Pals stay in place when the menu at the bottom grows or shrinks.
- The README and `/explain` now say that the config file is only read by `launch.sh`, and that the page loads its font from Google Fonts.
