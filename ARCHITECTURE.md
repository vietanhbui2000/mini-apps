---
name: Mini-Apps
type: template
size_target: minimal
stack:
  - HTML5
  - CSS (custom properties, no framework)
  - Vanilla JS (ES2022+)
  - Material Symbols Rounded (Google Fonts, subset)
  - Google Sans Flex (Google Fonts)
  - Material Color Utilities (lazy-loaded, only where users pick colors)
state_management: Local Mutable State
browser_baseline: Evergreen browsers from 2024 on (light-dark(), :has(), linear(), @starting-style, Popover API, <dialog>)
---

## Overview

Mini-Apps is a collection of single-page, zero-build web apps. Each app lives in its own folder and runs entirely in the browser, with no server, bundler or package install. The one exception is Lobby Card's relay (see Tech Stack). The repository is deployed as one site (`vietanhbui2000.pages.dev/mini-apps/<app>/`), so **every app shares one origin and one `localStorage`**.

The design system is Material 3 Expressive (see `DESIGN.md`). Every app uses it.

## Philosophy & Standards

**Web-native and zero-build.** The platform covers what a framework used to: `<dialog>` for modals, the Popover API for menus, native form controls for input, CSS custom properties and `light-dark()` for theming, and view transitions for theme changes. Each page loads one HTML file plus two font stylesheets, so it opens instantly and anyone can fork it.

**Fast by default.**

- No runtime CSS compiler. The previous design loaded the Tailwind Play CDN, a JIT compiler its own docs say not to use in production.
- Fonts are subset: Google Sans Flex with only `wght` and `ROND` axes, and Material Symbols with `icon_names=` listing only the icons used.
- Heavy libraries load lazily, on the interaction that needs them (`import()`), never on page load.

## Tech Stack

- **HTML5:** semantic structure, native `<dialog>`, `popover`, form controls.
- **CSS:** M3 tokens as custom properties, component classes, `light-dark()` for color schemes, `linear()` spring easings, `@starting-style` for enter animations.
- **Vanilla JS:** global-scope state and functions, direct DOM updates.
- **Google Fonts:** Google Sans Flex (text), Google Sans Code (monospace, only when needed), Material Symbols Rounded (icons).
- **Material Color Utilities** `@material/material-color-utilities@0.4.0` from jsDelivr: only in apps where people choose a color, and loaded with `import()` on first use.
- **Platform APIs before libraries:** WebCrypto (`crypto.subtle`) for TOTP codes, `BarcodeDetector` for reading QR images (feature-detected), `TextDecoder` with streaming for large log files, `DecompressionStream` for reading `.tar.gz` archives without unpacking them to memory, the Clipboard API, and `field-sizing: content` for growing text areas.
- **Third-party scripts, only where the platform has no equivalent:** `qr-code-styling@1.9.2` (QR Code Generator, loaded at the end of `<body>`), `vietqr@1.2.0` from jsDelivr (`/+esm`, QR Code Generator's bank list and VietQR transfer string, imported the first time Bank transfer is picked) and the YouTube IFrame API (YouTube Player, loaded on the first play). QR Code Generator keeps each bank's logo in `qr-code-gen/assets/banks/<BIN>.png`, because vietqr's logo CDN sends no CORS headers and a cross-origin image would block reading the card back for download and copy.
- **On-device AI:** Transformers.js `@huggingface/transformers@4.3.0` from jsDelivr (`/+esm`), only in Background Remover. It runs in a Web Worker started from an inline script, and imports on the first image. The model (RMBG-1.4) downloads once from Hugging Face into the library's `transformers-cache` Cache Storage: the 16-bit file (88 MB) on WebGPU, the 8-bit file (44 MB) on the CPU. ⋮ → Downloaded components gets it ahead of time or deletes it.
- **WebAssembly codecs:** jSquash from jsDelivr (`/+esm`), only in Image Converter: `@jsquash/webp@1.5.0`, `@jsquash/avif@2.1.1`, `@jsquash/jpeg@1.6.0` (MozJPEG), `@jsquash/oxipng@2.3.0` and `@jsquash/resize@2.1.1` (Lanczos3). They're the Squoosh codecs. Each loads on the first image in its format, in a Web Worker started from an inline script, and runs single-threaded since the site isn't cross-origin isolated. Their `.wasm` files go in the app's own `image-converter-codecs` Cache Storage, through each library's init hook, so ⋮ → Downloaded components can download one ahead of time (in a worker of its own) and remove one or all of them; the browser's HTTP cache can't be cleared from a page. Images decode with the browser's own `createImageBitmap`.
- **Speech recognition:** [TinyASR](https://github.com/dkaraush/tinyasr) (Apache 2.0), only in Speech to Text. The WebAssembly engine loads from jsDelivr (`/gh/dkaraush/tinyasr@<commit>`) and the models from Hugging Face (`TelegramMessenger/TinyASR`), both pinned to commits; update the two together. Downloads are kept by URL, so a model that changes gets its own pin in `NEWER_MODELS`, and the unchanged ones don’t download again. An engine from before an update is deleted once the new one is in. They load on the first transcription, in a Web Worker started from an inline script, single-threaded, and stay in the app's own `speech-to-text-models` Cache Storage, so ⋮ → Downloaded components can download the chosen language's model ahead of time (in a worker of its own) and remove one language's model or everything. Each language's model is 30 to 40 MB; the engine and language detector add about 8 MB. The microphone goes through an inline AudioWorklet that resamples to 16 kHz. The last live recording stays in memory as a 16-bit WAV (about 2 MB a minute) until it’s cleared or replaced, or the page closes; the app asks before replacing, and the browser before closing, on text that was neither copied nor downloaded, or a recording that wasn’t downloaded. A recording whose transcription fails is kept without text. A screen wake lock is held during every job and taken again when the page comes back into view. Several files download as one ZIP, with the same `makeZip` as Image Converter.
- **Web APIs:** Open-Meteo for Widget Maker's weather and place search. It's free, needs no key, and allows cross-origin requests.
- **Film data:** TMDB, only in Lobby Card: film search, posters, backdrops, title images, runtimes and cast. It needs a free key, which each person adds in ⋮ → TMDB key; without one, the app works from a diary, a typed title and own images.
- **Server function:** `lobby-card/relay.js`, the only server-side code. Browsers can't read Letterboxd's public diary feeds, boxd.it links and posters from another site, so it passes them on and stores nothing. Cloudflare Pages only looks for functions in the deployed repo, so `functions/mini-apps/lobby-card/api.js` in `vietanhbui2000` re-exports it at `/mini-apps/lobby-card/api`. That file imports `relay.js` by path: moving or renaming `relay.js` breaks the whole site's deploy. A static server doesn't run it, so loading from Letterboxd doesn't work in local previews.

## System Map

```text
mini-apps/
├── AGENTS.md                  # Workspace instructions for AI agents (local, git-ignored)
├── DESIGN.md                  # Design system: tokens, components, rules
├── ARCHITECTURE.md            # This file
├── README.md                  # App list and links
├── index.html                 # Home page: the app list, with a live viewer on desktop
├── favicon.svg                # Home page icon
├── .claude/launch.json        # Local static server for previews
└── [app-name]/
    ├── index.html             # The whole app
    ├── favicon.svg            # App icon: the shared circle badge with the app's glyph,
    │                          # in its primary-container colors, light and dark
    ├── README.md              # Short introduction: what the app is, its link and what it's built on
    ├── manifest.json          # PWA manifest, so the app can be installed
    ├── <app-name>_icon_….png  # Install icons drawn from favicon.svg: any and maskable, 192 and 512
    ├── widget.html            # Other pages (optional), like Widget Maker's embeddable widget
    ├── relay.js               # Server function (only in Lobby Card)
    ├── defaults.js            # Shipped defaults (optional), like the startpage's preferences and
    │                          # engines, loaded by a script tag before the main script
    └── icons, assets…         # Other assets (optional)
```

Inside `index.html`:

```text
index.html
├── <head>
│   ├── Meta tags, Open Graph, manifest, theme-color (light + dark)
│   ├── Font stylesheets (preconnect, Google Sans Flex, Material Symbols subset)
│   ├── <style>
│   │   ├── Tokens        (:root color roles, shape, motion, elevation, font)
│   │   ├── Base          (reset, focus ring, .icon, kbd)
│   │   ├── Shared components (state layer, buttons, switch, seg, chips, rows, field, dialog, menu, snackbar)
│   │   └── App components
│   └── <script> Pre-paint: apply saved theme and cached color scheme (after <style>)
└── <body>
    ├── <main>               App content
    ├── <dialog>…            Dialogs (top layer)
    ├── .snackbar            Feedback with optional Undo
    └── <script>
        ├── // --- Constants & Config ---
        ├── // --- State Management ---
        ├── // --- DOM Elements ---     (els object)
        ├── // --- Initialization ---   (init())
        ├── // --- Event Listeners ---  (bindEvents() and handlers)
        ├── // --- Core Logic ---
        ├── // --- UI Updates ---
        ├── // --- Utilities ---
        └── init();
```

## Architecture Foundation

### State

- Application state lives in top-level `let` variables. Functions are top-level declarations, not nested in `DOMContentLoaded` (the script sits at the end of `<body>`), so everything can be inspected from the console.
- DOM nodes are queried once into an `els` object.
- UI updates are explicit `render…()` functions that read state and write the DOM. A change calls the renderers it affects. For preferences, `refreshAll()` re-renders everything, which is cheap at this size.

### Preferences and storage

Because all apps share one origin:

- **Namespace every key by app.** Store all of an app's preferences as **one JSON object under the app's folder name** (`localStorage['startpage']`). Derived caches use `<app>:<name>` (`startpage:scheme`).
- **Never call `localStorage.clear()`.** It would wipe other apps' data, including 2FA secrets. Reset by replacing or removing your own keys.
- **Sanitize on every read.** `sanitizePrefs()` merges defaults, type-checks each field, validates enums, and drops unknown keys. Storage and imported files both go through it.
- **Keep open tabs in step.** Each tab holds its own copy of the preferences and saves all of it, so an older tab would undo a newer one's change. Apps that store something people make or collect (2FA Authenticator, Blank Page, Startpage, DNS Profile Generator, YouTube Player, Lobby Card) take over another tab's save in `syncPrefs()`, on `storage` and whenever the page is shown again. An Undo that would put back an older copy is withdrawn.
- **Ask the browser to keep what can't be replaced.** 2FA Authenticator, Blank Page and Startpage call `navigator.storage.persist()` once there's something to lose (`keepStorage()`). Without it, a browser may delete a site's data when space runs low.
- **No migrations by default.** When a storage layout changes, start from defaults. Add migration code only for data that can't simply be re-entered: read the old key once, write the new one, and remove the old key only after the write succeeds. Current migrations: 2FA secrets (`totpAccounts` → `2fa-auth`) and Blank Page text (`blank-page-single-v1` → `blank-page`).

| App                                                | Key                             | Holds                                                                                                                                                                                                                            |
| :------------------------------------------------- | :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home page                                          | `mini-apps`                     | Theme only. The viewer starts empty on every visit.                                                                                                                                                                              |
| Startpage                                          | `startpage`, `startpage:scheme` | Preferences, links, engines; cached color scheme                                                                                                                                                                                 |
| 2FA Authenticator                                  | `2fa-auth`                      | Theme, accounts (name, secret, optional digits/period/algorithm) and whether they’re all backed up                                                                                                                                                              |
| Blank Page                                         | `blank-page`                    | Theme, width, spell check, count mode, and the text                                                                                                                                                                              |
| DNS Profile Generator                              | `dns-profile-gen`               | Theme and the form draft                                                                                                                                                                                                         |
| YouTube Player                                     | `minimal-youtube-player`        | Theme and the last 8 videos played                                                                                                                                                                                               |
| Syslog Analyzer, Icon Generator, QR Code Generator | `<folder name>`                 | Theme only. Files never leave the page.                                                                                                                                                                                          |
| Background Remover                                 | `bg-remover`                    | Theme, fill, crop and format. Images never leave the page; the model lives in Cache Storage.                                                                                                     |
| Image Converter                                    | `image-converter`               | Theme, resize box, how to compress (off, quality, file size or lossless), quality for each format, file size target and format. Images never leave the page; the encoders live in Cache Storage. |
| Speech to Text                                     | `speech-to-text`                | Theme, mode (live or file), language and timestamps. Audio and transcripts are never saved; the models live in Cache Storage.                                                                                                    |
| Lobby Card                                         | `lobby-card`                    | Theme, TMDB key, username, and the cards with their styles. The imported diary, film details and own images live in IndexedDB (`lobby-card`).                                                                                    |
| Widget Maker                                       | `widget-maker`                  | Theme and the weather place and units. A widget's own settings live in its link, never in storage.                                                                                                                               |

- Wrap every storage call in `try/catch`. The app must still work, unsaved, when storage is blocked (private windows, `data:` URLs).

### Settings pattern

- Controls declare their key with `data-pref="key"`. One delegated `change`/`input` handler writes the value with `setPref(key, value)`, which saves and re-renders. One `syncSettings()` pushes state back into every control.
- Changes apply immediately, with no Save button. Destructive actions (delete, reset, import) take a `structuredClone` snapshot and show a snackbar whose **Undo** restores it. The exception is ⋮ → Reset app data (`resetApp()`): it asks first, removes the app's own keys and downloads, then loads the page again.

### Dialogs and history

- `openDialog()` calls `showModal()`, pushes the dialog onto `dialogStack`, and pushes a history entry, so the browser Back button or Android back gesture closes it.
- Every close path (button, Esc, backdrop, close watcher) ends in `onDialogClosed()`, which pops the stack and rewinds history once.
- On load, a leftover `{ dialog }` history state from a reload is replaced.

### Theming at runtime

- An inline `<head>` script after the stylesheet sets `data-theme` and injects the cached scheme `<style id="scheme">` (selector `:root:root` to win over the defaults) before first paint. No flash of the wrong theme.
- Theme and color changes run inside `document.startViewTransition()` when available, so the page cross-fades or reveals instead of snapping.

### Installing

Every app can be installed as a PWA. The home page can't, because its scope would cover every app's folder. There is no service worker, so an installed app needs a connection to open.

- **Each app has its own full-path `id`**, such as `/mini-apps/2fa-auth/`. A relative `id` resolves against the site's root, not the app's folder, so `./` would make browsers treat all the apps as one.
- **Never change an `id`.** Browsers would treat an installed app as a different one.
- **`start_url` and `scope` are `./`**, which keeps each app inside its own folder.
- **Colors and icons use the light scheme.** `theme_color` and `background_color` are the app's light `surface`, and a PNG can't follow dark mode. The maskable icon fills the square and keeps the glyph inside the safe zone, a circle 80% as wide as the icon. It's also the `apple-touch-icon`.
- **Widget Maker's `widget.html` has no manifest**, since it's only meant to be embedded.

### Embeddable pages

Widget Maker's `widget.html` runs inside other apps' frames (Notion, Obsidian), so it follows its own rules:

- **Everything comes from the URL.** Third-party frames often have no storage, so a widget never reads or writes `localStorage`. The builder previews it by `postMessage`, checked against its own origin.
- **No `color-scheme` on the page.** When a frame's color scheme differs from its host's, browsers paint the frame opaque, which would put a black or white box behind a transparent widget. Colors are resolved in script for light or dark, and the embed code sets `color-scheme: normal` on the `<iframe>`.
- **Settings in the link stay backward compatible.** Embedded links can't be updated once they're pasted, so add new parameters with defaults and never rename or repurpose one.

### Security

- Escape user-provided text (`esc()`) before any `innerHTML`. Imported files are untrusted.
- Normalize URLs to `http(s)://` before using them as `href`.

## Coding Guidelines

- **HTML comments** name sections plainly (`<!-- Settings Dialog -->`). No ASCII art.
- **Script sections** follow the eight headings above, in that order. Inside Core Logic, group related functions under short `// Name ---` sub-headings.
- **Comments** explain why something exists or how it's used, above the function. Skip comments that repeat the code.
- **Formatting:** Prettier settings in `.prettierrc` (2 spaces, single quotes, trailing commas, width 100).
- **No new dependencies** unless the platform truly can't do it. If one is needed, pin the version and load it lazily.

## Dev Environment Tips

Zero-build means nothing to install. Serve the repo root and open an app:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:4173/<app>/`. `.claude/launch.json` defines the same server for Claude's preview pane. Use a real origin rather than `file://`: some features (localStorage, module imports) behave differently on local files.

To generate color tokens for a seed, or spring `linear()` curves, use the scripts described in `DESIGN.md` (run with `bun` in a scratch folder, never in the repo).

## Testing Instructions

Testing is manual and visual. For each change, check:

- **Widths:** 360–375px (phone), around 600px (the full-screen dialog breakpoint), and 1280px (desktop).
- **Themes:** light, dark, and Auto following the system.
- **Input:** mouse, keyboard only (Tab, arrows, Esc, Enter), and touch (pane mobile emulation).
- **Storage:** works with storage blocked, and Reset leaves other apps' keys alone.
- **Two tabs:** a change in one shows in the other, and saving in the other keeps it.
- **Leaving:** apps whose results live only in memory (Background Remover, Image Converter, Speech to Text) ask before closing with something not saved.
- **History:** Back closes the top dialog, and reloading with a dialog open doesn't trap Back.
- **Console:** no errors or unhandled rejections.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, nothing animates beyond a fade.

## PR Instructions

- **Commit wording:** per-app versions, `[app-name]: r[version]`. See AGENTS.md for the full format.
- **Formatting:** separate bullet points with blank lines.
- **Scope:** keep each change inside one app folder, or make it a repo-wide `update`. Don't add abstractions or libraries to an app that the app doesn't need.
