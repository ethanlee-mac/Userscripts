# Userscripts

Single-file userscripts for Safari (macOS). Plain JS, no build step, no dependencies — each script installs by paste.

[한국어](README.ko.md)

## Prerequisites

- macOS Safari + the [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) app (App Store).
- Point the app's script directory at this repo's `src/`.
- On first run, allow website access when Safari asks.
- After adding or editing a script, open the Safari toolbar popup once so the app picks up the change.

## Scripts

| Script | What it does | Doc |
| --- | --- | --- |
| `youtube-fixed-resolution` | Pin YouTube quality (default 240p), force H.264, data saver (no hover previews, low-res thumbnails, autoplay off, background/buffering downgrade), auto Korean subtitles on foreign videos, saved caption position (horizontal/vertical), native PIP, scroll mini player, live chat show/hide with the freed panel space returned to the player, Korean title/comment translation + AI summary, speed/volume memory, A-B loop, original audio, and a `⚙` settings panel. No ad blocking. | [doc](docs/youtube-fixed-resolution.md) |
| `selection-popbar` | PopClip-style bar on text selection: copy, multi-engine search (DuckDuckGo, Google, and more), USD↔KRW conversion, app name search, plus a `⚙` settings panel for buttons, engines, display, behavior, excluded sites, and global GM-backed config. | [doc](docs/selection-popbar.md) |
| `global-context-menu` | Right-click → `•••` icon to the left of the cursor → translate the whole page to Korean paragraph-by-paragraph (plain or side-view, code flags, URLs and quoted commands left untouched; glossary to pin product names (one-click tech preset); Google translation by default — Chrome translation's endpoint — Microsoft Edge / Naver Papago / ZenChat Bridge → phone Zen / Apple on-device translation via ZenChat Bridge; usernames, relative times and repo paths left untouched), mobile window preview (device presets + rotate), force dark mode, Safari-style reader mode (article only, with the page translation working inside it). `Settings` panel for menu items, icon behavior, reader width, mobile preset, translation engine and bridge address (saved globally). | [doc](docs/global-context-menu.md) |
| `media-extractor` | Right-click 🪄 icon → panel listing image/video URLs with copy and hover preview. | [doc](docs/media-extractor.md) |
| `page-zoom` | ⌥+double-click smart zoom — fit the clicked paragraph's column to the window (repeat to undo), page zoom 100–400% with ⌥ + `=`/`−`/`0`, and a zoom badge. | [doc](docs/page-zoom.md) |
| `banner-ad-hider` | Hide standard ad slots/networks, self-hosted redirect banners, delayed fixed corner popups, and card banners with `AD`/`Sponsored`-style badges automatically. `Alt+click` hides a clicked banner (remembered per site); `Alt+Shift+click` clears manual rules for the site. Visual hiding only — no network blocking. | [doc](docs/banner-ad-hider.md) |
| `gadgetmaker-pick` | `◆ Pick` button on Amazon/AliExpress/eBay product pages → extract contract-v2 JSON → preview → copy. | [doc](docs/gadgetmaker-pick.md) |

## Docs

- `docs/<key>.md` — living doc per script (`<key>` = filename without `.user.js`).
- `docs/plans/PLAN_v<version>_<key>.md` — one PLAN per version bump, old versions kept as history.

## Verify

```sh
node --check src/<name>.user.js
```

then test manually in Safari (see each doc's verification section).
