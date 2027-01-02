# Userscripts

Single-file userscripts for Safari on macOS — YouTube tweaks, whole-page Korean translation, a text-selection popbar, reader mode, smart zoom, an ad hider, and a product JSON extractor.

Plain JavaScript, no build step, no dependencies, no telemetry. Free and open source under the MIT license.

[한국어](README.ko.md) · [Install guide (KO)](docs/install.md) · [Privacy & network (KO)](docs/privacy.md) · [Troubleshooting (KO)](docs/troubleshooting.md) · [Docs index (KO)](docs/README.md)

## Why is the Userscripts app required?

Safari does not run `.user.js` files by itself. These scripts are loaded by the free **Userscripts** Safari web extension:

- [Userscripts on the App Store](https://apps.apple.com/app/userscripts/id1463298887) (macOS Safari)

The extension watches a folder you choose and injects every `.user.js` file in it into matching pages. You do **not** need Tampermonkey, a browser build step, or Safari's Web Inspector.

## Quick start

1. **Install the app** — install Userscripts from the App Store link above and open it once.
2. **Get this repo** — clone it or download the ZIP:

   ```sh
   git clone https://github.com/ethanlee-mac/Userscripts.git
   ```

3. **Point the app at `src/`** — in the Userscripts app, choose this repo's `src/` folder as the scripts directory (for example `~/Documents/Apps/Userscripts/src`). Select `src/` itself, not the repo root. Allow folder access when macOS asks.
4. **Enable it in Safari** — open **Safari → Settings → Extensions**, turn **Userscripts** on, and allow website access (either *Always Allow on Every Website* or the sites you use). The scripts have no permission to run anywhere until this is allowed.
5. **Load the scripts** — click the **Userscripts toolbar icon** once and reload the page. You should see all six scripts listed.
6. **Open a site and try it** — for example, open YouTube and click the `⚙` button in the top-right corner of the player; or select some text on any page and use the popbar.

> After `git pull` or editing a script, click the Userscripts toolbar icon once so Safari picks up the change. Detailed steps, per-script setup, and permission notes are in the [install guide (Korean)](docs/install.md).

### Updating

```sh
git pull --ff-only
```

Then click the Userscripts toolbar icon once and refresh the page.

### Installing a single script

Copy the desired `src/<name>.user.js` into your Userscripts scripts folder and click the toolbar icon once. All six scripts live directly in `src/`, so pointing the app at `src/` installs and updates them together.

## Scripts

| Script | What it does | Where it appears | Doc |
| --- | --- | --- | --- |
| [`youtube-tweaks`](src/youtube-tweaks.user.js) | Pin YouTube quality (default 240p), prefer H.264, data saver (block previews, low-res thumbnails, autoplay off, background/buffering downgrade), auto Korean subtitles on foreign videos, saved caption position, native PIP, scroll mini player, Korean title/description/comment translation + AI summary, live chat show/hide, speed/volume memory, A-B loop, original audio, product/sponsor hiding, in-player YouTube ad handling, embeds. | YouTube watch/Shorts/embed pages; player top-right buttons (`⧉` PIP, `ⓘ` log, chat, `✦` summary, `⚙` settings) | [doc](docs/youtube-tweaks.md) |
| [`selection-popbar`](src/selection-popbar.user.js) | PopClip-style floating bar on selected text: copy, open URL, search with multiple engines, USD↔KRW conversion, app-name search, plus a `⚙` panel for buttons, order, engines, theme, placement, excluded sites, and global settings. | Any website, after dragging to select text | [doc](docs/selection-popbar.md) |
| [`page-menu`](src/page-menu.user.js) | Right-click a page → `•••` icon → whole-page translation (16 target languages, Korean by default; paragraph-level, original tooltip mode, glossary, code/URL protection, six engines), mobile window preview (device presets, rotate, new window), dark mode, Safari-style reader mode, column zoom integration, and keyboard shortcuts. | Any website via right-click `•••` icon (or `⌥`+right-click when the icon is off) | [doc](docs/page-menu.md) |
| [`page-zoom`](src/page-zoom.user.js) | `⌥`+double-click smart zoom fits the clicked column to the window (repeat to undo); page zoom 100–400% with `⌥=` / `⌥-` / `⌥0`; zoom badge. | Any website, on demand via shortcuts or the `page-menu` item | [doc](docs/page-zoom.md) |
| [`hider`](src/hider.user.js) | Automatically hides standard ad slots/networks, ad custom elements, and cards with `AD`/`Sponsored`-style badges, fixed corner popups, and full-page interstitials. `Alt+click` hides a clicked banner per site; `Alt+Shift+click` resets that site's manual rules. Visual hiding only — no network blocking. | Every website, automatically | [doc](docs/hider.md) |
| [`gadgetcut-picjson`](src/gadgetcut-picjson.user.js) | `◆ Pick` button on product pages extracts contract-v2 JSON (title, brand, price, images, options/specs, features, rating, AI summary) into an editable preview for copying or saving. | Amazon, AliExpress, and eBay product pages (bottom-right button) | [doc](docs/gadgetcut-picjson.md) |

## Script guides

### `youtube-tweaks`

- **Main use**: watch YouTube with a small, stable resolution and less data; automatically turn on Korean subtitles for foreign-language audio; keep the player controls convenient.
- **Open settings**: click `⚙` in the top-right corner of the player. Settings are stored per browser in `localStorage` (`ytTweaks.cfg.v1`); export/import/reset are in the panel.
- **Player buttons**: `⧉` PIP, `ⓘ` log, chat toggle (on watch pages with live chat), `✦` AI summary, `⚙` settings.
- **Notable defaults**: 240p target quality, H.264 preference, data saver ON, auto Korean subtitles ON, sponsor/product-card hiding ON. Everything can be toggled in `⚙`.
- **Ad handling removed (v2.8.35)**: in-player YouTube ad auto-handling (auto skip click, mute + 16x, ad slot CSS hiding) was removed because YouTube's anti-adblock screen was triggered by it. Ads play normally — skip them manually. This is not a network-level ad blocker; use a Safari content blocker if you need request blocking. Korean metadata translation uses Edge's public translation endpoint, and sponsor segments are queried from `sponsor.ajay.app`.

### `selection-popbar`

- **Main use**: select text and get quick actions without leaving the keyboard or context menu.
- **Buttons**: `복사` (copy), `이동` (open URL), `검색` (DuckDuckGo, Google, Naver, Bing, or custom), `환율` (≈ KRW for detected amounts), `앱 검색` (app-name search), `⚙`.
- **Open settings**: click `⚙` on the bar or press `⌥⇧S`. Change button visibility/order, search engines, theme, placement, delay, minimum length, excluded sites, and exchange-rate cache.
- **Storage**: global `GM` storage (`spop.cfg.v1`), falling back to per-site `localStorage` when `GM` is unavailable.
- **Privacy**: the only automatic network request is the exchange rate lookup (`api.frankfurter.app`); selected text is never uploaded.

### `page-menu`

- **Main use**: everything you would reach for from a right-click menu on any page, without a permanent toolbar.
- **Open the menu**: right-click on a page, then click the `•••` icon near the cursor (or turn the icon off and use `⌥`+right-click).
- **Shortcuts**: `⌥⇧T` translate / restore original, `⌥⇧R` reader mode, `⌥⇧D` dark mode, `⌥⇧M` mobile window, `⌥⇧Z` zoom current column (needs `page-zoom`), `⌥⇧,` settings. All can be rebound in Settings.
- **Target language**: Korean by default; choose from 16 languages in Settings → `번역 언어` (English, Japanese, Simplified/Traditional Chinese, Spanish, French, German, Italian, Portuguese, Russian, Vietnamese, Thai, Indonesian, Arabic, Hindi). The menu label and translation output follow the selection. Unsupported engine/language pairs are marked in the engine list and blocked with a notice before running (Apple and ZenChat support Korean only; Papago does not support Arabic or Hindi).
- **Display language**: Korean by default. Settings → `표시 언어` (Display language) switches the menu, settings panel, status bar, toasts, reader mode, mobile window toolbar, and engine notices between `한국어` (Korean), `English`, and `日本語`. It is separate from the translation target language. Changing it in Settings previews immediately; `저장` (Save) applies globally and closing without saving reverts. Console logs, internal prompts, glossary presets, and Korean-only post-processing rules stay untranslated.
- **Translation engines**: Google (default), Microsoft Edge, Naver Papago, ZenChat Bridge (local Mac app → phone), Apple on-device translation via the bridge, and user-added OpenAI-compatible providers (no built-in/sample providers; add/edit/delete with multi-model selection, each provider–model pair listed as an engine option). Google/Edge/Papago send paragraph text to those services; OpenAI-compatible sends text to the selected provider–model; ZenChat/Apple keep the page text out of third-party cloud services (Apple is local; ZenChat goes through your local bridge to your own phone).
- **Settings**: right-click menu → `설정` (Settings). Menu items, entry icon, shortcuts, auto-translated sites, reader width, mobile preset, display language, target language, translation engine, glossary, and bridge addresses are saved globally in `GM` storage (`gctx.cfg.v1`).

### `page-zoom`

- **Smart zoom**: `⌥`+double-click a paragraph or image to fit its column to the window. Repeat on the same column, or press `Esc` / `⌥0`, to undo.
- **Page zoom**: `⌥=` zoom in, `⌥-` zoom out (100–400%), `⌥0` reset. A zoom badge appears at the top-right for 1.5 seconds.
- **With `page-menu`**: the right-click menu gains `이 열 확대` / `확대 해제` and shows the current zoom level; in zoomed state, use `Esc` to release.
- **Storage**: none — zoom resets on reload. No network requests.

### `hider`

- **Main use**: hide ads and sponsored banners visually on sites where Safari has no content blocker.
- **Manual rules**: `Alt+click` (⌥+click) hides a clicked element on that site; `Alt+Shift+click` clears that site's manual rules. Rules are stored in `localStorage` (`bah.manual.v1`) per site.
- **Scope**: CSS/DOM hiding only. Requests still reach ad networks; use a proper content blocker for network-level blocking. No settings panel.

### `gadgetcut-picjson`

- **Main use**: on Amazon, AliExpress, and eBay product pages, click `◆ Pick` at the bottom right to extract a structured JSON product snapshot: title, brand, price, images, features, specifications, videos, description, rating, and AliExpress AI summary when available.
- **Actions**: preview and edit the result in the two-column panel, then copy the JSON or save `<product>.json`. Original/affiliate links can be edited manually.
- **Privacy**: runs locally; nothing is sent to a server. No settings or persistent storage.

## Privacy and permissions

- No analytics, tracking, or telemetry. All source files are plain, readable JavaScript in [`src/`](src/).
- Network use is limited to the destinations listed per script in the table below and explained in the [privacy guide (Korean)](docs/privacy.md).
- `selection-popbar` and `page-menu` use `GM.getValue` / `GM.setValue` (and `GM.xmlHttpRequest` for `page-menu` local bridge/Papago calls) so settings can be shared across sites. The other scripts use `@grant none` and are DOM-only.
- `hider` hides ads visually, and `youtube-tweaks` hides sponsor/product cards; none of the scripts block network requests at the browser level.

| Script | Storage | Network requests | `@grant` |
| --- | --- | --- | --- |
| `youtube-tweaks` | `localStorage` (`ytTweaks.cfg.v1`) | YouTube pages; Edge translation endpoint for metadata/comments; SponsorBlock API (`sponsor.ajay.app`) for sponsor segments | `none` |
| `selection-popbar` | `GM` (`spop.cfg.v1`), `localStorage` fallback; exchange-rate cache in `localStorage` | `api.frankfurter.app` (USD→KRW rate); search/app links only when clicked | `GM.getValue`, `GM.setValue` |
| `page-menu` | `GM` (`gctx.cfg.v1`, `gctx.cache.v1`), `localStorage` fallback; per-site dark-mode flag | Selected translation engine: Google (default) / Edge / Papago; local bridge `127.0.0.1` for ZenChat/Apple; user-added OpenAI-compatible provider URLs (no built-in providers/samples) with per-provider API key and user-selected models | `GM.getValue`, `GM.setValue`, `GM.xmlHttpRequest` |
| `page-zoom` | None | None | `none` |
| `hider` | `localStorage` (`bah.manual.v1`, per site) | None (DOM hiding only) | `none` |
| `gadgetcut-picjson` | None | None | `none` |

## Development and verification

Each script is a single self-contained `.user.js` file. There is no build pipeline and no automatic test suite.

```sh
node --check src/youtube-tweaks.user.js
node --check src/selection-popbar.user.js
node --check src/page-menu.user.js
node --check src/page-zoom.user.js
node --check src/hider.user.js
node --check src/gadgetcut-picjson.user.js
```

Then test manually in Safari — see each script's doc for verification notes. Project conventions, versioning (script `@version` bump paired with a new PLAN file), and contribution steps are in [CONTRIBUTING.md](CONTRIBUTING.md).

- `docs/<key>.md` — living doc per script (`<key>` = filename without `.user.js`).
- `docs/plans/PLAN_v<version>_<key>.md` — one plan per version bump; old versions are kept as history.
- [docs/README.md](docs/README.md) — full documentation index (Korean).
- [docs/install.md](docs/install.md) — step-by-step installation and setup (Korean).
- [docs/privacy.md](docs/privacy.md) — permissions, storage, and network destinations (Korean).
- [docs/troubleshooting.md](docs/troubleshooting.md) — common problems and fixes (Korean).

## License

MIT © Ethan Lee. See [LICENSE](LICENSE).
