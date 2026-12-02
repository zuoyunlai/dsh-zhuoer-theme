# dsh-zhuoer-theme (Zhu'er Theme)

A skin plugin that recolours the whole DSH UI: **12 built-in themes + 12 style presets + a custom-theme editor (AI generation / image palette extraction / per-anchor tuning)** — and you can generate a whole theme **straight from the chat box**.

> **English** ｜ [中文](README.md)
>
> This README is maintained in Chinese and English only (the UI itself ships 8 languages); the localised market-card title and description live in `locale/*.json`.
>
> **User manual**: [wiki](https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki) — install & upgrade, a tour of the settings panel, custom themes, AI generation, backgrounds & glass, font size & typography, FAQ, and the security/privacy model.

- Colours go through the host theme service: `ctx.theme.overrideTokens()` maps each theme onto DSH's `--dsw-alias-*` tokens (224 per theme). No DOM hijacking, no injected host components.
- **Fully local**: no account, no telemetry, no external network calls. The only network activity is the host's own model when you press "Generate" in the editor.
- Light / dark / follow-system is **two-way synced** with the host's Settings → Appearance: changing either side updates the other.
- Current version **0.7.10**, MIT.

## At a glance

![Custom theme editor: anchors on the left, the real UI changing on the right](docs/images/editor.png)

_A real capture: the drawer only exposes 8 anchors, the right side is the actual host UI re-rendering — not a mockup._

![12 built-in themes · each with its own colour language](docs/images/theme-grid.png)

- **12 built-in themes + 12 style presets**, each with its own light and dark set (dark is authored, not derived from light).
- **Contrast is measured**: 681 body/hint/semantic pairs clear 4.5:1 on both backgrounds — reproducible via `npm run coverage`.
- **Theme engineering, not a skin pack**: 8 anchors derive 156 tokens, plus two **relationship multipliers** (layer separation / scrim strength) for what colour values cannot express; sample colours from a picture locally, or generate a theme from a chat message.
- **Accessibility**: a consistent focus ring, respect for the system's reduce-motion setting, and an optional 44px minimum hit target.
- **Markdown refinement**: heading size (follow theme / compact / clear levels), code blocks (none / thin border / card), tables (default / bordered / zebra), quotes (default / strong).
- **Plus 7 micro-typography rules that are always on** (no switch): heading sizes follow the host tokens, list markers track the body line height, nested ordered lists hang properly, paragraphs avoid short last lines, CJK punctuation is trimmed at line start, table numbers align on a fixed width, and task-list checkboxes take the brand colour.

## Contrast ledger

![Text contrast: worst and median per role](docs/images/contrast-audit.svg)

Not "probably readable" — every text role has a floor, re-measured by the gate on every theme change:

The chart plots **APCA Lc** (positive on light backgrounds, negative on dark; absolute value shown) — a *secondary* metric next to the WCAG ratio:
a passing ratio does not mean "readable"; on dark surfaces a 4.6:1 pair can sit at Lc 52.
Body text is held to the widely used **Lc ≥ 60** line by the gate; the other roles are recorded but not gated.

| Role | Built-in themes (worst of 24 / median) | Derived floor (custom themes) |
|---|---|---|
| Body | **8.91** / 11.54 | 7:1 |
| Secondary | **4.53** / 6.02 | 6:1 |
| Tertiary | **4.50** / 4.70 | 4.5:1 |
| Error | **4.66** / 5.00 | — |
| Success | **4.50** / 6.54 | — |

> The two columns mean different things: built-in themes are **measured** (hand-tuned, worst secondary 4.53), while the floor only constrains **custom** themes derived from anchors (`enforceTextFloor`: body 7:1, secondary 6:1). The previous version conflated them; corrected.

`npm run verify:contrast` additionally measures preset themes and button foregrounds — **681 pairs** in total, ratchet-only (ledger lives in `contracts/`).

### Three layers: declared / composited / measured

The same text does not have the same real contrast everywhere, so this is done in three layers — **do not merge them**:

| Layer | What it judges | Who does it | Threshold |
|---|---|---|---|
| Declared | the ratio and Lc computed between tokens | `verify:contrast` | hard gate, ratchet-only |
| Composited | worst percentile after the texture is composited onto the base at the real rules (visibility × 0.7, line art via `lighten`) | `verify:texture` | hard gate: erosion over budget is red |
| Measured | the actual ratio between **text pixels and the background under them** in a real screenshot | `scripts/analyze-pixels.mjs` | report only |

The first two are pure computation and live in `verify:all`; the third reads screenshots and cannot (see below).
A concrete case: before 0.6.43 tertiary text sat at 4.60/4.62 against `bg-base` (declared: just passing),
but the real pixels showed it actually rests on the **layer-2 card fill** at 4.25/4.42 — a gap only the third
layer can see. Tertiary is now 4.68/4.61.
## Screenshots

The UI shown is the Chinese one (same components in English; see [README.md](README.md)). Captured from a throwaway profile with an empty config, so no session or workspace data is visible.

| Colour themes · light | Colour themes · dark |
|---|---|
| ![light](docs/images/panel-light.png) | ![dark](docs/images/panel-dark.png) |

![Custom theme editor: drawer on the left, live UI preview on the right](docs/images/editor.png)

## Features

| Feature | Notes |
|---|---|
| Built-in themes | 12, each with light and dark token sets (224 tokens each) |
| Style presets | 12 (Glassmorphism, Neo-brutalism, Swiss International, Editorial, Luxury minimal, Organic, Morandi, Paper, Cyber terminal, Aurora, Developer terminal, Deep space) — one click fills anchors + radius + fonts |
| Custom themes | Clone a built-in theme and tune only 8 anchor colours; everything else is derived by relative offset. Adds two relationship multipliers (layer separation / scrim strength, 0.7.9). Only anchors are stored, not the full token set |
| AI generation | Turns a style description into anchors using the host's current model; the returned theme name pre-fills the Name field |
| Chat-box generation | Say "give me a cyberpunk palette" in the composer, get a preview card, apply on confirm (the Settings entry stays) |
| Paired light/dark | 8 light and 8 dark anchors are authored **independently** — dark is not derived from light |
| Paired textures | You are asked first; when yes, both a dark and a light texture are produced |
| Spot overrides | Beyond the 8 anchors, up to 4 extra `--dsw-*` keys are allowed |
| Image palette | Picks 6 dominant colours locally and maps them onto anchors; the image is never uploaded |
| Editor drawer | 392px drawer on the left, live UI preview on the right; six sections, sticky header and footer; closing with unsaved edits asks first |
| Theme background | Bind an image to a custom theme, stored in IndexedDB (3 MiB per image); **dark and light can each have one** — photos included: each mode takes its own and is never auto-inverted; with a single image both modes share it. Vector line art is still composited in blend mode (lines only, no base replacement) |
| Auto theme by time | Bind one **built-in** theme each to morning (6-12) / day (12-18) / evening (18-6); off by default. Switches only at slot boundaries — a theme you pick manually stays until the next boundary; only the hue rotates, light/dark still follows the host preference |
| Colour-only mode | One switch turns texture, glass and the brand mark off, leaving just the token palette. Use it to shrink to the minimum when something looks wrong (it tells you instantly whether the problem is in the palette layer or a decoration layer); the texture / glass / brand settings come back as soon as you turn it off |
| Preference mirror | The palette preference is also stored under the host data directory (`$DSH_HOME/dsh-zhuoer-theme/pref.json`), so the desktop app and a web instance stay in sync and clearing browser data does not lose it; whoever has the newer `savedAt` wins (no merging) |
| Photo opacity cap | **Custom photos** (not the built-in line art) are sampled at 64×64 to estimate whether text stays readable underneath, then capped (**max 0.7**): up to **12%** of sampled pixels may fall slightly below 4.5:1, but the worst pixel must stay **at or above 3:1**. The cap is solved **per image and per mode** (light themes want a bright photo, dark themes a dark one), and the panel reports "full = XX% opacity (limited by contrast)". Built-in line art is transparent by design and does not trigger the cap |
| Plugin-page icon | Root `icon.svg` + the `"icon"` field in `package.json`; the Plugins list shows the red Z on a dark tile |
| Settings-section icon | Registered into the `settings.section.icon` slot, so the "Zhuoer 主题" row shows the same red Z (an `icon` field on the registration is ignored — do not use that mechanism) |
| Plugin-page settings entry | Registered into the `plugins.bundle.config` slot (keyed slot, `key` = package name `dsh-zhuoer-theme`): the **plugin detail page** shows a one-line palette summary, and `view='page'` renders the same panel as the settings section (both read one pref store, so a change in either place shows up in the other) |
| Market icon | `assets/icon-180.png` (180×180, rasterised from `assets/logo/zhuoer.svg`) |
| Brand slot | Replaces the deepseek HARNESS wordmark; off by default. When on it uses the theme's own logo unless you upload an image (downscaled to 512px on the long edge) |
| Text size | Five steps (90 / 100 / 110 / 125 / 140). **The host's three-role font model (text / code / terminal) is the single source of truth**: the plugin reads the host's current values, scales them by the chosen step, clamps them into the host's own ranges, and writes them back to the body inline variables (`--dsh-content-font-size` / `--dsh-code-font-size` / `--dsh-terminal-font-size`) — so both directions work: changing the plugin's step moves bubbles and code blocks, and changing the size in DSH settings moves the plugin's markdown too. **100% means "hands off"**: nothing is written if the plugin never took over, and values are only restored to the host's own after it did; if the host values cannot be read, the inline declarations are removed instead of writing a possibly-wrong default (which would silently overwrite the user's setting). **Known boundary: text inside the terminal is not affected by this step** — the host's xterm takes its size from the JS value `theme.fontSizes.terminal` when the instance is created (`new Terminal({ fontSize })`, deps `[fontFamily, fontSize, model]`), not from the CSS variable; this plugin only writes the CSS variable, so the terminal follows the host's own "terminal font size" setting only. This is deliberate: a body-text step should not reach into the terminal. No geometric zoom is injected — `body{zoom}` breaks the host's sidebar-drag coordinate math and is banned by the gate |
| Quick theme picker | **Cmd / Ctrl + Shift + K** opens an overlay: 12 built-in themes + custom themes + light/dark/system + colour-only + the five text-size steps, with search (subsequence matching, works for Chinese), arrow keys, Enter to apply, Esc to close. Mounted on the host's `shell.overlay`, and the shortcut is **registered through the host's official `ctx.shortcuts` service** (command id `zhuoer-theme.quickPick`): it therefore shows up under Settings → General → Keyboard shortcuts, **can be rebound**, and takes part in the host's conflict checking. Versions up to 0.7.5 listened on `document` directly, which stole the host's `Cmd/Ctrl+K` (session search) — 0.7.6 moves the picker to its own key and hands `Cmd/Ctrl+K` back |
| Markdown rhythm | Line height and paragraph spacing are **two independent axes** (compact / standard / roomy each): line height only changes body line spacing; paragraph spacing also owns list, quote and table gaps and padding. The old single "reading rhythm" setting migrates to both axes on the same step, and the three diagonal combos stay field-for-field identical to before |
| Transcript width | 920 px by default (the host's own cap), narrowing automatically on small windows; enter 640–1600 to override. Only the host's `--dsh-chat-user-width` is written — no layout geometry is touched. The host's own formula self-measures the column and pins the width near its 680 floor, so this field is the escape hatch |
| Accent colour | Candidate colours per theme plus a free colour picker; button foregrounds are derived to stay readable |
| UI font | Override the UI font family; CJK glyphs fall back to the bundled subsets |
| Right-sidebar quick nav | Three modes: off / show three with hover expansion / show all. The rail is drawn by the theme itself (`dsh-rqn-rail`) and, under glass, shares the **sidebar's tier**: whatever transparency the sidebar is set to, the rail follows (since 0.7.10; it used to ride the "small control" tier that kept only ~16% of the image and read as solid). The hover bubble's fill is derived from the rail surface and falls back to the tint token when the rail is transparent — before 0.7.10 that derivation resolved to pure black |
| Import & export | Custom themes and all preferences export to JSON and import back; "Restore default settings" requires two clicks |
| Multilingual | UI copy in **8 languages** (中文 / English / 日本語 / Español / Français / Deutsch / Русский / Português), switching live with the host language; the set matches the host's own list exactly, and the gate fails if one is missing (theme names are localised as poetic translations, see the list below) |

## Themes

| id | Name | Dark canvas | Accent |
|---|---|---|---|
| zhuoer | Zhuoer · Vermilion | `#0e1015` | `#d13c3c` |
| absolutely | Terracotta | `#1b1b1a` | `#d97757` |
| beacon | Everlight | `#000000` | `#ffc233` |
| crt | Ink & Ash | `#090a09` | `#e8e8e8` |
| dash | Amber | `#1a1210` | `#cf8b4d` |
| knot | Crimson Knot | `#080808` | `#d92a3f` |
| manuscript | Lamplight | `#211e18` | `#8fa8e0` |
| miami | South Beach | `#140f1e` | `#f472b6` |
| phosphor | Fireflies | `#0a0f0a` | `#4ade80` |
| rose | Smoke Rose | `#191724` | `#ebbcba` |
| tide | Spring Tide | `#10151b` | `#5ab6d8` |
| vintage-paper | Old Letter | `#2d2621` | `#c0a080` |

Theme names are localised per language since 2026-11-28 (this supersedes decision A1 "names stay untranslated"): each name describes a palette's temperature and light rather than a metaphor, so it has to be read in your own language. The table above is the English set; the other seven locales carry their own.

Shape language is also per theme (one `SHAPES` table): brutalist themes are square, terminal themes near-square, paper/manuscript slightly rounded, soft palettes rounder. Shadow scales are defined per theme as well.

## Install

Use DSH's own plugin command. It forwards arguments to pnpm inside the profile **and auto-registers any package that declares `dsh.bundle` as a profile layer** — this plugin does, so all you need afterwards is a restart.

```bash
# From npm (recommended; @latest forces a fresh lookup past pnpm's metadata cache)
dsh plugin --profile <profile> add dsh-zhuoer-theme@latest

# Pin an exact version when you need reproducibility
dsh plugin --profile <profile> add dsh-zhuoer-theme@0.7.10

# From GitHub (pinned to a release tag with provenance)
dsh plugin --profile <profile> add github:zuoyunlai/dsh-zhuoer-theme#v0.7.10
```

Replace `<profile>` with the profile you actually use, e.g. `desktop` or `web` (each is a directory under `~/.dsh/profiles/<profile>`). **Restart DSH** afterwards.

> Why `@latest`: right after a release, cached package metadata can resolve a bare package name to the previous version (observed: installed 0.5.1 right after 0.5.3 shipped). `@latest` forces a fresh resolution; use `@x.y.z` when you want to pin.
>
> **If your default registry is npmmirror**, mirror sync usually lags by minutes to tens of minutes: `@latest` may still resolve an old version. Bypass it explicitly: `dsh plugin --profile <profile> add dsh-zhuoer-theme@latest --registry=https://registry.npmjs.org/`.

> If you see `declares no dsh.bundle — installed as a plain dependency, not a profile layer`, the package did not declare a bundle (not the case here); only then do you need to add the package name to that profile's `dsh.profile.bundles` manually.

> **Asset files require a restart**: the host's plugin asset routes only serve files that existed at boot. New or replaced fonts/backgrounds under `assets/` 404 until you restart (the page still works, the glyphs or image are just missing).
>
> The same applies to code updates (`client.js`): this plugin has no HMR channel.

## Add it to the plugin market (self-hosted index)

DSH **ships no index source** (the official docs are explicit: indexes are third-party content that users add themselves). This repository includes one; this **public URL was verified to work**:

```text
https://ghproxy.net/https://raw.githubusercontent.com/zuoyunlai/dsh-zhuoer-theme/main/market/index.json
```

Usage: **Plugins → Experimental plugins → enable “Custom plugin index” → Discover → Add index source → paste the URL above.** The card then appears in Discover, with title, description, icon, versions and author taken from that index.

**Reachability (measured 2026-11-25, DSH 0.2.2-rc.5)** — DSH fetches the index inside the host process and requires it to return 2xx **without a redirect**:

| URL | Result |
|---|---|
| `ghproxy.net/...` (above) | ✅ 200, no redirect; Discover renders the index title and the card |
| `gh-proxy.com/...` (same format, spare) | ✅ 200, usable as a fallback |
| `raw.githubusercontent.com/...` | ❌ `ECONNRESET` on the Node side (curl working does not imply the host can fetch it) |
| `gitee.com/<owner>/<repo>/raw/...` | ❌ 302 to a signed `raw.giteeusercontent.com` URL; DSH reports `unexpected redirect` |

Fallback: mirror [`market/index.json`](market/index.json) to any static host you can reach (object storage, your own server, a LAN http server; plain HTTP is fine) and add that URL instead.

The index lists the published versions (19 entries today: 0.7.10 → 0.6.29) and **deliberately skips 0.6.11**, which shipped a broken settings panel. The host picks “which version to install by default” from the highest version in `versions[]`, so ordering does not matter — but the index **must contain the current `package.json` version**, and `verify:market` now fails (it used to only warn) when it does not. Run `npm run verify:market` after editing — it checks the official schema (LocalizedText must contain `en`, exact SemVer, `source.type`, `engines.dsh`) and cross-checks it against this package’s `package.json` (versions are compared as semver, not as strings).

Run `npm run verify:market` after editing — it checks the official schema (LocalizedText must contain `en`, exact SemVer, `source.type`, `engines.dsh`) and cross-checks it against this package’s `package.json`.

## Generate a theme from the chat box

You do not have to open Settings: just describe the style in the composer.

> give me a cyberpunk palette

The assistant first asks one explicit question — **do you want a background texture?** — then:

1. generates **8 light + 8 dark anchors** (the dark set is authored independently, not derived from the light one);
2. when a texture is wanted, generates **two textures** (dark and light — a single dark image looks muddy under a light palette);
3. posts a **preview card** in the chat: swatches, theme name, fonts and radius;
4. applies nothing until you press Apply; Edit lets you tweak anchors first.

A few things worth knowing:

- **Never auto-applied**: the card is a preview, only your confirmation writes it.
- **Colours can come from a picture**: pass a reference image path (`imagePath`) and the anchors are sampled locally from it; the card lists the sampled hex values.
- **Chat sampling uses the faithful tier**: large flat areas no longer swallow small highlights such as sky blue or cloud white (the panel keeps the fast tier — three seconds matters more there).
- **The colour source is visible and switchable**: the card is labelled "sampled from image", the model palette is kept alongside, and you can switch back at any time; the dark row is editable too.
- **Shape and font can be requested directly**: `radiusScale` (0-3), `preset` (one of the 12 built-in preset ids) and `font` (one of the 14 shipped families, or `__mono__`) — no prompt wording needed. A family that is not shipped is replaced with Inter instead of silently falling back to a system font.
- **Texture strength can be requested too**: `textureWeight` (0/1/2, default 0) — 1 presses the light base to lightness 87.8% so the texture stops being compressed away (+57% visibility measured), 2 goes to the ceiling (+80%). It only applies with `texture=want`, and the pressing happens on the client before writing, so the sampled-from-photo path benefits as well.
- **At most 4 direct token keys**: the 8 anchors cover 156 tokens; the model may add up to 4 extra `--dsw-*` keys for spot fixes.
- **Both textures are mandatory**: with `texture=want` you must pass dark `texturePath` and light `texturePathLight` together; one alone is rejected (the other cannot substitute — reusing an inverted copy tints the whole light mode).
- **Ask about the material first**: `textureMode` (`ask` / `vector` / `raster`) — defaults to `ask`, so you are asked "vector line art or a bitmap texture?" before anything is generated; the material you pick must match what is passed, otherwise the call is rejected. Vector stays sharp at any resolution and weighs a few KB; bitmaps keep grain and hand-drawn brush feel — both channels ship side by side.
- **Textures have a resolution floor** (raster only): at least 1600 px wide (the built-in raster textures ship at 1600×997; `dash`/Amber has moved to vector); 3200×2000 is the recommended generation size. Anything narrower is **rejected at generation time** with a readable reason. Normalisation no longer shrinks a texture to 1000 — that cap used to turn 3200×2000 into 1000×625, which `cover` then scaled up 2.9× on the main column, smearing the anti-banding grain into soft blotches.
- **Raster textures are normalised**: on the client the image base is shifted onto that theme's `bg-base`, and strokes darker than the base are flipped to brighter than the base — otherwise the light-mode composite eats the lines entirely. Vector files skip this step (next bullet).
- **Two texture materials**: raster (PNG/JPEG/WebP, ≥1600 px wide, ≤3 MiB) or a **pure line-art SVG** (≤64 KiB, needs a `viewBox`, no script / foreignObject / event handlers / external refs / embedded images / filters). SVG is never pixel-normalised (that would rasterise it); stroke colours are written by the author, and it stays sharp at any resolution.
- **"Sidebar glass" is the whole glass system**: the slider runs 0–100% (default **0 = fully opaque, pixel-identical to not having the feature**). Once raised, the image covers the window and every surface becomes translucent on a "smaller means more solid" scale: **the sidebar itself** (large tier), **cards / bubbles / banner / card header** (medium), **tab containers and their indicator / new-session button / session rows / right-hand quick-nav** (small), and **markdown table headers and zebra rows** (stripe). Every surface paints its own copy of the image aligned to the viewport (`background-attachment: fixed`), so the artwork stays continuous across surfaces. **Background visibility is a global multiplier**: every surface's base-colour alpha is folded once by `α' = 1 − (1 − α) × visibility` (the main column already carries visibility, so it is not folded again), which means visibility 0 takes the sidebar, cards, bubbles and zebra rows back to the theme solid colour — before 0.7.10 only the main column followed it while the sidebar kept showing a layer of line art. **That value is fixed to `fixed`**: switching to `scroll` (scrolling with the element) really does cut raster tasks by 21%–48% while scrolling (measured on the real client; see `docs/audit-2026-11-30.md` · A.6), but on real hardware the difference is **not perceptible** — while the misalignment it causes (images inside chat cards and table zebra rows no longer lining up with the main background) is obvious at a glance. That was the verdict on real hardware, 2026-12-01. **Deliberately excluded**: the composer, the title bar and the native window buttons, code editors and terminals (they need a stable base). The right-hand panel is the host's own light paper and only drops to 85% opacity to lose the "dead white". **The sidebar additionally gets real frosting** (`backdrop-filter` on the sidebar's `::before`, enabled only for photo backgrounds), so the photo behind the sidebar is actually blurred rather than a merely faded sharp photo; cards and bubbles are not frosted — they already paint their own copy of the image, so there is nothing behind them to blur.
- **Three hard limits**: ① the contrast solver caps each image **per mode** (`α = 1 − visibility × slider/100 × (1 − floor)`, where the floor is solved from how bright the image is under the sidebar), so even at maximum the text never breaks; photos also have an **absolute 0.7 ceiling**, beyond which the theme's own base colour stops mattering. **The floor is tiered by background kind**: the photo tier (0.45) exists to hold back a photo's large low-frequency areas; line art must not use it — the built-in line art's worst ink delta measures only 22.8 levels, so the photo tier washes the sidebar down to 8.8 levels (below the 19-level "visible" threshold). Line art therefore gets its own tier (0.30), and two bounds pin that number: at `visibility 100% + slider 100%` the sidebar retains `1 − 0.30 = 0.7`, exactly the composite ceiling the contract was verified at (any lower and it crosses that ceiling). For line art the sidebar now always retains **the slider fraction of the main column** (slider 70% ⇒ 70% of the main column) rather than a fixed amount independent of visibility; photos use their own solved floor and scale with visibility the same way; ② covering the window always upscales, so the image must be **≥ 1.5× the window width** or `cover` turns it into blocks; ③ **blur lives only on the sidebar and only on a pseudo-element** — `filter`/`backdrop-filter` only creates the containing block for `position: fixed` descendants (misplacing overlays) and only becomes a CSS Backdrop Root (clipping overlays that overflow the element) when it sits on the element **itself**. The frosting layer sits on `[class*="sidebarCol"]::before`, and a pseudo-element has no descendants, so neither trap applies. **The rule holds for the element body only, not for pseudo-elements** — the 2026-11-30 audit found this repo had been reading it as "blur is never allowed", which vetoed real frosting outright (`dsh-ui-appearance` and `tianlight` both use the `::before` route and each ships a regression gate). `verify:host-filter` now enforces the narrower rule — no `filter`/`backdrop-filter` on an element body — so the policy is executable. That is also why it is enabled for **photos only**: a texture is faint line art where blur is invisible and would only buy a full-window repaint; cards and bubbles already paint their own aligned copy of the image, so blurring them buys nothing.
- **Textures draw lines, not a new base**: the blend follows the scheme — dark uses `mix-blend-mode: lighten` (only pixels brighter than the base survive); light uses **no blend at all**, just darker ink. Light must not use multiply: `multiply(b,b)=b²/255` darkens a full-bleed image whose base equals the base colour (222 → 193) and veils the whole surface. Since R-01 normalisation already guarantees the image base equals `bg-base`, plain alpha compositing is the identity there, and darker ink still shows through. Normalisation matches the composite (light ⇒ darker ink).
- **Two rulers, measuring two different questions**: the `rows` in `contracts/texture-luminance.json` are measured at **320×200** and answer "will this texture break the text?" (contrast erosion, enforced by `verify:texture`, with accepted gaps in `knownDebt`); the `ink` block in the same file is measured at **1390×869 (the real render scale, laid out with cover)** and records `haze` (share of pixels with alpha ≥1%), `solid` (share with alpha ≥15%) and `strokeRatio` (how much of the ink sits in solid strokes). **Why one ruler is not enough**: 320 px is a 1/10 downscale of a 3200-wide canvas, so a 2.0 px line becomes 0.2 px and averages into a faint veil — "does it read as brushwork or as dirt" is simply invisible at that scale. `node scripts/texture-report.mjs [files…] [--against bg-dash.svg]` measures any SVG/bitmap (including chat-generated textures) and compares it against the built-in band (measured: haze 1.16–2.52% / solid 0.11–0.41% / strokeRatio 4.5–25.5%). This is **a ruler, not a judge**: paper-grain textures (vintage-paper) legitimately land on the "fog" side by design, so the gate only checks that the ink block exists and covers every texture — never that the art is good.
- **SVG is used as an image only**: it reaches the page through CSS `url()` / `<img>` (secure static mode — no scripting, no external loads) and is **never inlined into the DOM**, which would open a script surface.
- **The effective palette is written to disk**: pressing Apply makes the client write the **final** palette (sampling results and texture keys included) to `last-theme.json` in the plugin data directory; `GET /dsh-zhuoer-theme/api/last-theme` serves the same copy, so scripts, audits or another agent outside the chat read exactly what you see.

## Usage

Settings → **Zhuoer 主题**.

- **Colour themes**: 12 built-in cards plus a "New theme" card. Each preview block is painted with that theme's own tokens, so the difference is visible at a glance.
- **Mode**: light / dark / follow system — the same preference as the host's Settings → Appearance, synced both ways.
- **Message text size / accent colour / UI font / right-sidebar quick nav**: apply immediately, no restart.
- **Custom theme cards**: Edit colours / Duplicate / Delete.

## Light–dark sync with the host

The host preference is the single source of truth; the plugin keeps a mirror:

| Direction | Behaviour |
|---|---|
| This page "Mode" → host Appearance | Calls `theme.setTheme('light' \| 'dark' \| 'system')`; the host settings page follows |
| Host Appearance → this page "Mode" | Subscribes to `theme/change`, mirrors `mode` and **recomputes tokens** before notifying the panel (fixed in 0.5.1: it used to re-render without recomputing) |
| Startup | Aligns the local mirror with the host preference, repairing stale local state |

Two things that are easy to confuse:

- `overrideTokens()` itself emits `theme/change`, so the subscriber drops same-value events; otherwise apply → override → apply loops forever (hit in v0.3.3).
- Escape hatch: `localStorage['dsh-zhuoer-theme:mute-sync'] = '1'` disables the subscription entirely. Symptom: "this page → host" works, "host → this page" does not. Check this key first when sync looks broken.

## Custom themes

> Design notes and trade-offs: [docs/ai-theme-plan.md](docs/ai-theme-plan.md). The shipped behaviour is whatever CHANGELOG says.

New themes **clone the currently selected built-in theme** and tune 8 anchors:

| Group | Anchor | Derived |
|---|---|---|
| Background | `--dsw-alias-bg-base` | layer-1/2/3/4, overlay, card, settings-card, skeleton |
| Text | `--dsw-alias-label-primary` | secondary / tertiary / quaternary |
| Border | `--dsw-alias-border-l1` | l2 / l3 / l4 / selected |
| Brand primary | `--dsw-alias-brand-primary` | button fill and hover, brand-text, invert, business, trajectory, onboarding |
| Brand secondary | `--dsw-alias-trajectory-accent` | trajectory and business derivatives |
| Danger | `--dsw-alias-state-error-primary` | label-error, error-secondary |
| Warning | `--dsw-alias-state-warn-primary` | warn-label, warn-secondary |
| Success | `--dsw-alias-state-success-primary` | success-secondary, success-tertiary |

Derivation uses **relative offset**: other tokens in a group shift by their RGB delta from the anchor, so changing the background does not destroy the existing hierarchy.

Beyond the 8 colour values, the bottom of the anchors section has two **relationship multipliers** (0.7.9) — not colours, but the two things colour values cannot express:

| Multiplier | Controls | Range / meaning of 1× |
|---|---|---|
| Layer separation | Distance between each surface and the page background (the dark-mode 4/8/12/16% ladder scales with it) | 0.4×–2×; 1× = identical to the cloned theme |
| Scrim strength | How deep the modal scrim reads (for rgba scrims it scales alpha) | 0.4×–2×; 1× = identical to the cloned theme |

Both default to 1×, so **older saved themes stay byte-for-byte unchanged**; light themes previously had no layer-separation control at all (the depth ladder only applied to dark).

The editor is a **left** 392px drawer; the right half is fully transparent and click-through — **the real UI is the preview**. Six sections (Appearance / Color anchors / Style presets / AI & color picking / Background image / Shape & fonts), sticky header and footer, and a confirmation before closing with unsaved edits.

- Light and dark are edited separately; switching the editing scheme only affects the preview, not the app preference.
- Every swatch shows live contrast; below 4.5 it warns but does not block saving.
- Only anchors are stored (about 20 hex values per theme), so hundreds of themes still fit in localStorage.
- **AI generation**: describe a style, review the returned name and palette, then press "Apply to current theme" to touch the draft. The name pre-fills unless you already typed one.
- **Image palette**: 6 dominant colours extracted locally; because photos are often bright, applying them switches to the light preview so dark derivation does not hide the effect.

### Theme background images

Source: follow global / theme built-in / custom image / none.

**Images live in IndexedDB** (database `dsh-zhuoer-theme-bg`), not localStorage — 5MB cannot hold several 1920px images and writes fail silently when full. Prefs keep only a reference key (`img_xxxx`); images are preloaded into memory at startup.

- 3 MiB per image
- **Material type is explicit** (0.7.9): the editor's "Line art / Photo" switch picks the render path — line art gets no sidebar blur and only strokes brighter than the base; a photo is shown whole, gets a 3px blur and is dimmed by the photo cap. A bitmap line-art texture (webp/png) uploaded through the editor starts as "Photo"; switch it to "Line art".
- **Centred, cover-fitted** (since 0.7.9): `cover` anchored at 50% 50%, so an aspect mismatch crops half top and half bottom; previously it was top-anchored and cut the whole bottom off on wide windows.
- **Resolution follows the screen** (0.7.9): the normalisation cap is the screen's device-pixel width (`screen.width × dpr`, 3200 floor, 4096 ceiling) — the screen rather than the window, so binding an image in a small window cannot freeze a 4K texture down to 3200. A 2K screen is fine with 3200×1800; **a maximised 4K screen needs 3840×2160 (16:9)** — a 3200-wide image is stretched 1.2× across 3840 device pixels, while 3840 is exactly 1.00×. Match the aspect too: `cover` crops 15–20% of a 3:2 / 4:3 composition and ~45% of a square. Run `JSON.parse(document.documentElement.dataset.zrBgFit)` in the console to read the actual size and upscale factor.
- **Two slots: dark (main) and light (optional).** Each mode takes its own image, and photos are **never auto-inverted** — inverting a photo yields a negative. Leave the light slot empty and light mode reuses the dark image (no on-the-fly tinting).
- Old saves keep working: a light slot without a recorded type is only trusted for line-art themes (that slot could hold a paper texture left over from before 0.6.27), so photo themes ignore it exactly as before.
- Deleting a theme removes its image
- JSON export excludes images (binary is not JSON); re-pick them on another machine

## Multilingual (Chinese / English)

All UI copy comes from a shared dictionary in `src/05-i18n.js` (`I18N.zh` / `I18N.en`, 526 keys × 8 languages), read through `t('key', { vars })`:

- The language comes from the host locale service; **anything not `zh*` falls back to English**.
- Changing the language in the host switches the UI live, no reload.
- The panel, editor, JSON modal, error messages, and `aria-label` / `title` / `placeholder` / `alt` all go through the dictionary.
- **Theme names are localised** (since 2026-11-28, superseding A1 for themes only): preset names stay untranslated because they are pure style labels, not brand identity.

To add a string: put it in both dictionaries, call `t('panel.xxx')`, then run `node scripts/verify-text.mjs --update` and `node scripts/verify-keys.mjs`. A bare-Chinese ratchet (`verify:i18n`) only lets the count go down. See [docs/i18n-plan.md](docs/i18n-plan.md).

## Development

Edit `src/` only: `client.js` is a build artifact (`npm run build` concatenates 21 shards, and `verify:build` byte-compares the result). The single source of truth for theme colours is `themes.mjs`; `THEMES` / `SHADOWS` in `src/10-themes.js` are generated from it — **change `themes.mjs`, not the copy**, and `npm run check:themes` will catch a copy that drifted.

```sh
npm run build                 # src/*.js -> client.js
npm run dev:sync -- --apply   # build, then push artifacts into the installed profile (keeps the registry install)
npm test                      # all gates + headless tests for the derived pure functions
```

`dev:sync` previews only unless you pass `--apply`; add `--watch` to rebuild and copy on save, and use `--profile` / `--dir` to retarget. A client-side change takes effect with one refresh, while `index.js` / `cordis.patch.yml` are the host half and need a plugin reload or an app restart.

Adding a built-in theme: add an entry to `THEMES` in `themes.mjs` (224 tokens for each of light and dark) → `npm run sync:themes && npm test`. If it needs its own shape language, add an entry to `SHAPES` — only `--dsw-radius-*`-style tokens, never colours.

## Gates and verification

```bash
npm test              # verify:all + headless derivation tests
npm run verify:all    # the gates listed below, in one pass
npm run coverage      # token coverage and the "deliberately not derived" allowlist
```

| Gate | What it checks |
|---|---|
| `verify:build` | `client.js` is byte-identical to re-concatenating `src/` |
| `verify:version` | `PVERSION`, `package.json` and the quoted three-part version string agree (block comments stripped first, so `s5.4.7` inside an SVG path is not mistaken for a version) |
| `verify:contrast` | 12 built-in themes × 2 schemes: body/hint/success and button foregrounds ≥ 4.5:1; the 12 presets are recomputed through the real `buildCustomTokens`; 681-pair ledger, ratchet-only |
| `verify:texture` | **Texture contrast gate**: composites each theme’s texture onto its base at the real rules (visibility × 0.7, line art via `lighten`) pixel by pixel, takes the worst percentile, and flags “passed at base but pushed under 4.5:1 by the texture” (absolute floor) plus “relative erosion over 40%” (a sanity cap; 0.6.44 relaxed it from 10%, because a visible texture necessarily erodes and the old budget only held while the texture was invisible). Swapping a texture or changing a base without re-measuring (sha256 / base mismatch) is red. Compositing lives in `scripts/measure-texture.mjs` (browser canvas — the repo is zero-dep and cannot decode WebP); the gate only re-does the maths from `contracts/texture-luminance.json` |
| `gen:hosttext` | Re-extract the host class → font-size table from `app.asar` (`src/15-host-text.js`). Run once after a host upgrade; skipping it only mismatches some sizes, never breaks interaction |
| `verify:scale` | Font scaling may touch text size only: **`body{zoom}` is banned** (it breaks the host's sidebar-drag hit testing); `--dsw-font-*` px scaling and `--dsh-content-font-*` assignments must both be present |
| `verify:important` | **Priority ratchet**: the `!important` count in client.js must not exceed the baseline (`contracts/important-baseline.json`, currently 123). The host adds one rule, the plugin would add two — this gate stops that arms race from escalating |
| `verify:themes` | Inlined copies equal the source token by token, both schemes complete, contrast met |
| `verify:host` | Host selectors reconciled with the contract, plus two silent-failure checks: contract id fragments still present, plugin icon triple (`icon` / `files` / `exports`) complete |
| `verify:drift` | **Host drift gate**: substring-matches the contract's 23 class fragments + 1 id fragment against the **local `app.asar`** (DSH matches with `class*=`, so substring is the right semantics). A missing fragment outside the baseline is red — when DSH renames a class that block of styling disappears **silently** (no error, the UI is just missing a piece), and `verify:host` cannot see it because both sides still list the name. SKIPs when no local host is present (normal in CI); `--asar <path>` points at another install |
| `verify:shortcut` | **Shortcut default-key gate**: our `ZR_SHORTCUT_DEFAULTS` must not overlap any host command's default binding **within the same profile**, must stay out of the officially reserved set (primary+KeyC/V/X/Z/Y/Q/H/A and friends), and must pass `isWebBindingAllowed` on the web profiles. Why it is mandatory: the host fails **hard** on overlapping defaults — the plugin entry fails and **the whole app goes blank** (hit for real on 2026-11-30). The occupancy table comes from `contracts/host-shortcuts.json` (a real-device `ctx.shortcuts.catalog` snapshot) merged with the static enumeration; a stale snapshot is reported so you re-collect it |
| `verify:host-fixture` | **Host fixture gate** (manual, **not in `verify:all`**): asserts against the **real DOM** over CDP that the 6 class fragments the theme hard-depends on are still present, and reports hit counts for every other fragment and attribute. It first asserts `data-zr-base` is mounted — run it on a profile without this plugin and it would **pass falsely**, because the host's class names are there anyway. What it catches is "still in `app.asar`, no longer in the rendered DOM". Zero npm dependencies (Node's built-in WebSocket); without `--url` it SKIPs with exit 0. Usage: `docs/backlog.md` §8 |
| `verify:market` | **Market index gate**: validates `market/index.json` against the official schema (LocalizedText must contain `en`, exact SemVer, `source.type`, `engines.dsh`) and cross-checks it with this package’s `package.json` |
| `verify:locale` | **Display metadata gate**: every `locale/*.json` has a non-empty `meta.title`, `en` exists, `exports`/`files` are complete, `./icon` is ≤256 KiB and matches the `icon` field |
| `verify:keys` | **Dictionary gate** (static): every key used by `t('…')` exists in both zh and en, with identical placeholder sets; a missing key or `{n}` vs `{count}` mismatch is red. Covers copy that never renders (drawer, errors, ARIA) |
| `verify:text` | **Copy gate** (deterministic): renders the panel in Node and compares 297 strings and attributes (`title`/`aria-label`/`placeholder`/`alt`) against `contracts/text-snapshot/{zh,en}.json`, versions normalised. Change copy ⇒ run `--update` |
| `verify:visual` | Pixel comparison of the panel (**still out of `verify:all`**): two consecutive captures of the same state differ by 2.3% in light mode, and a gate that cannot reproduce itself is a false sense of safety. Since 0.6.43 it carries **real-device baselines** (`contracts/visual-baseline/`: dark/light 559×2757, narrow 323×666) used for before/after review and for cropping docs images — not an automatic gate |
| `verify:csssnap` | Compares the **injected** CSS text byte for byte against `contracts/css-snapshot/`, reporting the first offset and context. SKIPs when `visual/css-current/` is absent; `--strict` makes it hard-fail. **Note: this is a runtime snapshot — the baseline also captures the preference state at capture time (background source theme↔none alone changes 4 rules), so it is a manual comparison aid, not a CI gate** |
| `verify:css-text` | **Injected-CSS gate** (offline, deterministic, **part of `verify:all`**): loads `client.js` in a minimal host stand-in, feeds a fixed fixture, lets the real `applyTokens` run, and compares the text written into `dsh-zhuoer-theme-tokens` byte for byte against `contracts/css-text-baseline.json`. Two fixtures: normal (~52 KB) and “colour-only + theme-owned background” (~51 KB). Re-capture with `--update` after changing CSS or `themes.mjs`; `--mutate` is the self-destruct mode that proves the gate can go red |
| `verify:host-filter` | **Host-body filter gate**: any rule in the injected CSS that carries `filter` / `backdrop-filter` must have a selector ending in `::before` / `::after` — a filter on the element body makes it a containing block for `position: fixed` descendants and a CSS Backdrop Root (misplaced / clipped overlays), while a pseudo-element has no descendants and therefore neither trap. Ships 6 negative self-proofs (a body-level filter must be detected), otherwise the gate is a no-op |
| `verify:readme` | **README gate**: image links must exist and be non-empty (raw.githubusercontent URLs are mapped back to local files), the zh/en versions must be structurally aligned (same counts of headings/images/code fences/table rows), the version string must match `package.json`, and stale wording is banned (e.g. "bilingual UI" or "why there is no pixel baseline any more" — both were real drifts found by hand) |
| `verify:claims` | **Public-claim gate**: theme count, version, background count, string count and the bare-Chinese baseline in README / market index / locale / package.json must equal the freshly computed truth (add a theme, forget the docs → red) |
| `verify:i18n` | Bare-Chinese **ratchet**: per-file baseline that may only go down; new strings must go through the dictionary. Currently 46 |
| `verify:panel` | **Panel smoke test**: loads `client.js` with a minimal host stand-in in Node, calls `apply()` and renders `settings.section` once; any render-time throw is red (this is the gate for the 0.6.11 `t is not defined` class of bug) |
| `verify:git` | Checks `.git` metadata (HEAD/config/index) integrity; `node scripts/git-doctor.mjs --fix` rebuilds it in one command (see `docs/git-integrity.md`) |
| `verify:release` | Release preflight: content-hash comparison of the working tree against HEAD (catches same-length edits swallowed by git's stat cache) plus the version triple |
| `verify:chain` | **Release-chain check**: local tag → `origin/main` → npm registry (including `dist-tags.latest`) → GitHub Release, all four aligned. `PENDING` means CI has published but the registry is still propagating — not a failure |
| `token-surface` | Which host tokens are covered and which are deliberately not derived |
| `verify:token-contract` | **Token contract** (in `verify:all`): exact two-way diff against the host's token **definition sites** — ghosts (we model it, the host neither defines nor references it) and "the host defines it, we don't model it and there is no exemption reason". **No substring matching**: the host's brand alias has a duplicated suffix (`…new-colorprimary-new-color`), so a substring check cannot tell it apart from the short name and a one-suffix typo stays green. Exemptions are grouped by family with a reason each; new host tokens must be registered here |
| `node --check` | Artefact syntax |
| `test-derive` | Runs the derivation functions headlessly: 151 keys × 4 bases × 2 schemes |
| `test-font-scale` | Font-size merge, pure functions: host three-role source, 100% is a no-op, per-step ratios, clamping, markdown unfreeze and idempotence |
| `test-font-unfreeze-all` | **Full-scope** unfreeze check over all 14 real markdown font tokens in `themes.mjs` (frozen leftovers / paren balance / stray literal / host-variable reference) — it catches "the rule works on the sample but not on the real data" |
| `test-quick-pick` | Quick picker, pure functions: row set, current-item marking, action mapping, patch purity (display fields never reach preferences), subsequence filter, case folding, junk input |
| `test-profile-dir` | Data-directory resolution: host source / env var / install-path fallback in that order, **symlinked installs**, illegal names rejected, two profiles cannot share a directory |
| `check-nowrap-overflow` | **Long-translation overflow registry gate** (in `verify:all`): only checks the one combination that really breaks layout — `white-space:nowrap` with no `overflow` handling; `nowrap` + `ellipsis` merely truncates and counts as safe. German/Spanish/French run 4–5× the Chinese length (measured: 193px vs 50px), and any newly added unregistered rule fails the gate |

Theme card previews, AI and palette behaviour are verified in the real UI; gates only cover what is mechanically decidable. **Switch through every theme after changing colours** — see "Known limits".

### Pixels: no comparison gate, but a real measurement

**Pixel comparison** (`verify:visual`) stays out. It was removed from `verify:all` in 0.6.15: same instance,
same state, zero code changes, and two consecutive captures of `.zp-root` differ by **2.301%** in light mode
(61,624 vs 61,130 bytes) while dark is byte-identical; freezing animations, zeroing ancestor scroll offsets and
disabling transitions does not help. A gate that goes red without meaning "broken" and green without meaning
"fine" is a false sense of safety. It is now a **real-device baseline** only: baselines live in
`contracts/visual-baseline/`, you run it by hand before/after a redesign, and `--capture` promotes explicitly.

**Pixel measurement** (`scripts/analyze-pixels.mjs`) is a different thing — a *reading*, not a comparison, so it can run:

- input is a real screenshot; output is the WCAG ratio of every text band plus p5/p50 percentiles;
- it only accepts pixels **lying on the blend line between a `label-*` token and the background** (text can only be an antialiased mix of those); the brand spine, dividers and icons never fall on that line — the first version skipped that step and measured a 3.59:1 spine and a 1.15:1 divider;
- two guards: the band's mode colour must cover ≥40% of the band (in a dense 12px hint line the mode *is* the text colour), and the blend factor t ≥ 0.55 (excludes antialiased edges);
- limits: the theme specimen cards contain **each theme's own miniature UI** (decoration) and are skipped by the guard; gradients/images under text are skipped too.

It is **not in `verify:all`**: thresholds are still human judgement and it needs a real screenshot as input.
Current reading (0.6.43, dark/light/narrow): p5 = 4.53 / 4.57 / 4.68, p50 = 4.62–4.68.

What replaced the pixel comparison remains these deterministic machine checks:

- `verify:text` — rendered panel copy and attributes as zh/en snapshots, item by item;
- `verify:keys` — static key and placeholder parity;
- `verify:csssnap` — injected CSS byte for byte (currently 71,806 / 71,806 B per scheme).

Refresh snapshots after copy changes:

```bash
node scripts/smoke-panel.mjs                       # first, confirm the panel still renders
node scripts/verify-text.mjs --update              # regenerate contracts/text-snapshot/{zh,en}.json
node scripts/verify-css-snapshot.mjs --capture visual/css-current   # only when CSS changed
```

To verify in the real UI (layout or colour changes, or an English pass), follow [docs/live-verify.md](docs/live-verify.md) and boot a throwaway profile: the `desktop` profile is owned by Electron and `dsh web` runs a different profile — neither is a good place to verify this plugin.

## Host contract

`client.js` depends implicitly on things like `[class*="_frame"]` and `[data-windows-titlebar]`. When DSH upgrades, CSS Modules hash suffixes change (we match stable substrings), but the substrings, attribute names and semantics can change too.

`contracts/host-contract.json` records each dependency: **where it is used, what breaks without it.** Reconciliation has only two outcomes:

- `ADDED` — the code added a host selector without registering it; add the semantics.
- `REMOVED` — registered but no longer used; run `--update` after confirming the removal is intentional.

This only covers the **static dependency list**; whether a selector actually matches still has to be checked in the real page (the contract's `breaksIfMissing` is there for exactly that step).

Official hard requirements (package contract + market index schema), this plugin's per-clause evidence, and two pitfalls of the self-check CLI live in [docs/official-requirements.md](docs/official-requirements.md) — walk it before every release.

## Layout

```
README.md            Chinese README (kept in sync)
client.js            build artefact (host entry point, do not edit)
index.js             server half: /api/report, /api/gen-theme, static asset routes
themes.mjs           single source of truth for colours and shadows
src/                 21 client shards (incl. 05-i18n.js dictionary)
build.mjs            src → client.js concatenation
scripts/             verify-* gates, sync-themes, coverage, token-surface,
                     analyze-pixels (pixel-level contrast reading), contrast-chart (README chart)
contracts/           host contract lists (positives / negatives), texture-luminance.json,
                     visual-baseline/ (real-device screenshots + labels.json)
visual/              local capture area: current/ screenshots, css-current/ injected CSS
docs/                design notes and runbooks: i18n-plan.md, live-verify.md, troubleshooting.md, color-derivation.md,
                     official-requirements.md (host requirements + how to read the asar originals),
                     official-alignment-2026-11-30.md (contract alignment: shortcuts / asset channel / settings entries),
                     feedback-2026-11-30.md (0.7.6 feedback: issue ledger, real-device acceptance, coverage gaps),
                     report-ui-appearance-glass-borrowing-2026-11-30.md (glass implementation comparison and borrowables),
                     backlog.md (open work and the reasons behind "decided not to"), git-integrity.md
lib/assets/          official package-assets output (25 files, content-hashed with the first 12 hex digits of SHA-1),
                     produced by scripts/build-assets.mjs and referenced as plugins/dsh-zhuoer-theme/assets/
assets/fonts/        23 woff2 files (14 Latin families + 3 CJK subsets) plus provenance — still on our own route,
                     because the official channel's media-type whitelist covers images only (no woff2)
assets/bg/           24 theme backgrounds (webp) + 2 vector ones (svg, used by dash/Amber) — sources;
                     served to the browser through the official channel via lib/assets/
assets/logo/         zhuoer.svg (brand-slot logo, same official channel)
assets/icon-180.png  market card icon (180×180, rasterised from zhuoer.svg)
icon.svg             plugin page icon (referenced by package.json "icon")
docs/images/         README screenshots (panel light/dark, 12-theme grid, editor drawer, contrast chart)
locale/{zh,en}.json  display metadata (meta.title / meta.description, read by the host and market)
llms.txt             agent-facing summary (theme/texture/persistence facts an AI needs)
```

## Release

Releases are tag-triggered in CI; never `npm publish` locally.

Two standing workflows live in `.github/workflows/`:

| Workflow | Trigger | What it runs |
|---|---|---|
| `ci.yml` | push to `main`, PRs targeting `main`, manual | `npm test` (43 gates + 61 test files). Zero dependencies, nothing to install. **Why**: until now only the tag-triggered `publish.yml` existed, so the 57 tests ran only at release time and nothing proved "main is always releasable" |
| `publish.yml` | `v*` tags, manual (`dry_run`) | tag/version check + `npm test` + OIDC publish + GitHub Release |

**Batch releases: bump the version once, at release time.** While working — code, copy, gates — do **not** touch `package.json` or `PVERSION`; append CHANGELOG entries per batch instead (e.g. 0.6.15 and 0.6.16 were accumulated batches, released together). Bumping for every change produces version numbers that were never published, and users cannot tell which one is current.

1. **At release time** bump once: `package.json` and `PVERSION`, plus a summary entry at the top of CHANGELOG listing the batches it contains.
2. Commit with `npm test` green, then run `npm run verify:release` (content hashes against HEAD), then tag `v<version>` and push.
3. GitHub Actions validates the tag against the version, runs the gates, publishes to npm via OIDC and creates a Release with `slsa.dev/provenance/v1` attestation.
4. **If DSH itself was upgraded before this release**: run `npm run gen:hosttext` first (re-extracts the host font-size table into `src/15-host-text.js`), then `node build.mjs`. Skipping it does not fail any gate; it only leaves some UI text sizes pointing at the previous host's numbers.
5. **Walk `docs/official-requirements.md` §2b (pre-release manual checklist)** before releasing: panel visual changes need the 9 screenshots re-captured (`scripts/shot-docs.mjs`), token changes need the injected CSS re-captured, texture swaps need the texture contract re-measured, and a DSH upgrade needs the font table regenerated plus the drift gate run. CI cannot judge any of these.
6. **Verify the publish with a cache-busting read** — the npm CDN caches the previous version, so a plain read can look like a failed publish:

```bash
curl -s "https://registry.npmjs.org/dsh-zhuoer-theme?t=$(date +%s)" | \
  node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j['dist-tags'].latest, Object.keys(j.versions).slice(-3).join(','))})"
gh release view v<version> -R zuoyunlai/dsh-zhuoer-theme --json isDraft --jq .isDraft
```

   All three must hold: `latest` is the new version, the version list tail contains it, and the Release exists with `draft=false`.

## Known limits

- **AI generation needs a configured host model.** No embedded key, no direct external requests; a missing model is an explicit error, never a silent fallback to random colours.
- **No unicode-range splitting for CJK fonts.** The three CJK faces are already ~4,400-glyph subsets; splitting by frequency saves only 11–12% while inlining ~22k characters of disjoint ranges and turning "download once" into "maybe twice". The real first-paint cost is not putting a serif CJK face on the default path — already the case.
- **Shadow scales**: `themes.mjs` `--dsw-elevation-*` and the plugin's own `shadow` are two different scales (the latter scales with light/dark). Merging them needs a new visual scale, which is data design rather than cleanup.
- **Colours and shapes need human eyes**: gates prove contrast and completeness, not that a radius looks good on your display.
- **The texture gate only judges erosion**: built-in line art measures p50 = 0 (transparent strokes, slightly lighter than the base), so it is not a defect source; the gate flags "passing at base but pushed under 4.5:1" and "erosion over 10%", and does not endorse a theme's design choices.
- **The photo cap is an estimate, not a guarantee**: 64×64 sampling plus an alpha sweep reliably stops obviously unreadable cases (a white photo on a dark base), but large low-frequency areas (faces, sky) can sample optimistically; it guarantees a floor, not per-pixel optimality.
- **The pixel reading depends on the capture**: `analyze-pixels` reads one real render; a different DSH version, theme or zoom changes it. It reports "measured at that moment", never a permanent contract.
- **DSH upgrades can break the contract**: class substrings and attribute names are not public API. `verify:host` reconciles "what the code uses ↔ what the contract records"; `verify:drift` adds "does that name still exist in the **local host**" by substring-matching `app.asar`. What neither can judge is **semantics** — the class may still exist while that chunk of DOM no longer does what it used to. `verify:host-fixture` closes part of that gap: it loads a real page over CDP and asserts the hard dependencies are in the rendered DOM, not just in the bundle.
- **Settings-section icon goes through a slot**: an `icon` field on the `settings.section` registration is ignored (dropped since 0.6.2, falls back to a gear). Register into `settings.section.icon` with `id` equal to the section id; the host calls it with `{ size, active }` (red Z shipped in 0.6.6). The three mechanisms — `package.json` `icon`, slot contribution, registration field — are unrelated; evidence lives in `contracts/host-contract.json` `positives` / `negatives`.
- **Theme names are localised** (decision A1 is superseded for themes only, 2026-11-28): each name describes its palette's temperature and light, so all eight locales carry a translation. Preset names are pure style labels and stay untranslated. Group labels, buttons, notes and error messages are always translated.

## Privacy

Endpoint trust boundary, on-disk artefacts and diagnostic switches: see [SECURITY.md](SECURITY.md).

- Preferences (theme id, mode mirror, font size, accent colour, background reference keys) live in the browser’s `localStorage` and are mirrored into the **host data directory** at `$DSH_HOME/profiles/<profile>/dsh-zhuoer-theme/pref.json` (or `$DSH_HOME/dsh-zhuoer-theme/` for a global install), so switching instances or clearing browser data does not lose them; **the background images themselves stay in browser IndexedDB and are not mirrored** — re-upload them after switching instances.
- Diagnostic logging is **off** by default. To reproduce an issue, run `localStorage['dsh-zhuoer-theme:debug'] = '1'` in the console and reload; logs go to the plugin data directory. Remove the key afterwards.
- The only action that sends your description anywhere is "Generate", which goes through the host model service — the same channel as normal chat.

## Licence

- Code: MIT (see [LICENSE](LICENSE)).
- Theme colours: derived from Zhuoer (MIT), remapped onto DSH tokens.
- Bundled fonts: all SIL Open Font License 1.1; provenance and subsetting in [assets/fonts/README.md](assets/fonts/README.md).
