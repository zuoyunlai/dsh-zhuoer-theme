# Engineering

The engineering detail that used to sit at the tail of the README: the gate list, the host contract,
the layout map, and the release process. Written for people changing this repo, not for people
installing the plugin — that audience has [README](../README.md) and the
[Wiki](https://github.com/zuoyunlai/dsh-zhuoer-theme/wiki).

> It moved out because the README's first reader is someone about to install the plugin, and the gate
> table alone was 87 lines; leaving it there meant a visitor scrolled through CI before anything else.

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
| `verify:important` | **Priority ratchet**: the `!important` count in client.js must not exceed the baseline (`contracts/important-baseline.json`, currently 124). The host adds one rule, the plugin would add two — this gate stops that arms race from escalating |
| `verify:themes` | Inlined copies equal the source token by token, both schemes complete, contrast met |
| `verify:host` | Host selectors reconciled with the contract, plus two silent-failure checks: contract id fragments still present, plugin icon triple (`icon` / `files` / `exports`) complete |
| `verify:data-dirs` | **Data directory declaration gate**: the `dsh.dataDirs` declaration in `package.json` reconciled **both ways** against the real on-disk layout in `index.js` — a new user-data file missing from the `include` whitelist is red (it would silently stay out of backups), a drifted directory name is red (the backup tool would keep collecting the old path and silently get an empty directory); plus protocol checks per `dsh-data-dirs`: §5.13 reserved paths (`profiles` and friends — a hit voids the whole declaration), `id` uniqueness across the tree, `label` must contain `en`. Why it exists: the declaration is static metadata and the code is a second, independent source — they drift silently. The single source of truth is `DATA_DIRS_CONTRACT` exported by `index.js`; the gate only reconciles, it never restates |
| `verify:drift` | **Host drift gate**: substring-matches the contract's 37 class fragments + 1 id fragment + 5 live-state signals (projection keys / slot name / standard props) against the **local `app.asar`** (DSH matches with `class*=`, so substring is the right semantics). A missing fragment outside the baseline is red — when DSH renames a class that block of styling disappears **silently** (no error, the UI is just missing a piece), and `verify:host` cannot see it because both sides still list the name. Live-state signals match on their call form (`useProjection(`key`)`, all three quote styles tried); a bare key name does not count, since it appears all over the host and would prove nothing. SKIPs when no local host is present (normal in CI); `--asar <path>` points at another install |
| `verify:shortcut` | **Shortcut default-key gate**: our `ZR_SHORTCUT_DEFAULTS` must not overlap any host command's default binding **within the same profile**, must stay out of the officially reserved set (primary+KeyC/V/X/Z/Y/Q/H/A and friends), and must pass `isWebBindingAllowed` on the web profiles. Why it is mandatory: the host fails **hard** on overlapping defaults — the plugin entry fails and **the whole app goes blank** (hit for real on 2026-11-30). The occupancy table comes from `contracts/host-shortcuts.json` (a real-device `ctx.shortcuts.catalog` snapshot) merged with the static enumeration; a stale snapshot is reported so you re-collect it |
| `verify:host-fixture` | **Host fixture gate** (manual, **not in `verify:all`**): asserts against the **real DOM** over CDP that the 6 class fragments the theme hard-depends on are still present, and reports hit counts for every other fragment and attribute. It first asserts `data-zr-base` is mounted — run it on a profile without this plugin and it would **pass falsely**, because the host's class names are there anyway. What it catches is "still in `app.asar`, no longer in the rendered DOM". Zero npm dependencies (Node's built-in WebSocket); without `--url` it SKIPs with exit 0. Usage: `docs/backlog.md` §8 |
| `verify:market` | **Market index gate**: validates `market/index.json` against the official schema (LocalizedText must contain `en`, exact SemVer, `source.type`, `engines.dsh`) and cross-checks it with this package’s `package.json` |
| `verify:locale` | **Display metadata gate**: every `locale/*.json` has a non-empty `meta.title`, `en` exists, `exports`/`files` are complete, `./icon` is ≤256 KiB and matches the `icon` field |
| `verify:keys` | **Dictionary gate** (static): every key used by `t('…')` exists in both zh and en, with identical placeholder sets; a missing key or `{n}` vs `{count}` mismatch is red. Covers copy that never renders (drawer, errors, ARIA) |
| `verify:text` | **Copy gate** (deterministic): renders the panel in Node and compares 361 strings and attributes (`title`/`aria-label`/`placeholder`/`alt`) against `contracts/text-snapshot/{zh,en}.json`, versions normalised. Change copy ⇒ run `--update` |
| `verify:visual` | Pixel comparison of the panel (**still out of `verify:all`**): two consecutive captures of the same state differ by 2.3% in light mode, and a gate that cannot reproduce itself is a false sense of safety. Since 0.6.43 it carries **real-device baselines** (`contracts/visual-baseline/`: dark/light 559×2757, narrow 323×666) used for before/after review and for cropping docs images — not an automatic gate |
| `verify:csssnap` | Compares the **injected** CSS text byte for byte against `contracts/css-snapshot/`, reporting the first offset and context. SKIPs when `visual/css-current/` is absent; `--strict` makes it hard-fail. **Note: this is a runtime snapshot — the baseline also captures the preference state at capture time (background source theme↔none alone changes 4 rules), so it is a manual comparison aid, not a CI gate** |
| `verify:css-text` | **Injected-CSS gate** (offline, deterministic, **part of `verify:all`**): loads `client.js` in a minimal host stand-in, feeds a fixed fixture, lets the real `applyTokens` run, and compares the text written into `dsh-zhuoer-theme-tokens` byte for byte against `contracts/css-text-baseline.json`. Two fixtures: normal (~52 KB) and “colour-only + theme-owned background” (~51 KB). Re-capture with `--update` after changing CSS or `themes.mjs`; `--mutate` is the self-destruct mode that proves the gate can go red |
| `verify:host-filter` | **Host-body filter gate**: any rule in the injected CSS that carries `filter` / `backdrop-filter` must have a selector ending in `::before` / `::after` — a filter on the element body makes it a containing block for `position: fixed` descendants and a CSS Backdrop Root (misplaced / clipped overlays), while a pseudo-element has no descendants and therefore neither trap. Ships 6 negative self-proofs (a body-level filter must be detected), otherwise the gate is a no-op |
| `verify:readme` | **README gate**: image links must exist and be non-empty (raw.githubusercontent URLs are mapped back to local files), the zh/en versions must be structurally aligned (same counts of headings/images/code fences/table rows), the version string must match `package.json`, and stale wording is banned (e.g. "bilingual UI" or "why there is no pixel baseline any more" — both were real drifts found by hand) |
| `verify:claims` | **Public-claim gate**: theme count, version, background count, string count and the bare-Chinese baseline in README / market index / locale / package.json must equal the freshly computed truth (add a theme, forget the docs → red) |
| `verify:i18n` | Bare-Chinese **ratchet**: per-file baseline that may only go down; new strings must go through the dictionary. Currently 44 |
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
- `verify:csssnap` — injected CSS byte for byte (currently 65,759 / 65,787 B per scheme (dark / light)).

Refresh snapshots after copy changes:

```bash
node scripts/smoke-panel.mjs                       # first, confirm the panel still renders
node scripts/verify-text.mjs --update              # regenerate contracts/text-snapshot/{zh,en}.json
node scripts/verify-css-snapshot.mjs --capture visual/css-current   # only when CSS changed
```

To verify in the real UI (layout or colour changes, or an English pass), follow [docs/live-verify.md](live-verify.md) and boot a throwaway profile: the `desktop` profile is owned by Electron and `dsh web` runs a different profile — neither is a good place to verify this plugin.

## Host contract

`client.js` depends implicitly on things like `[class*="_frame"]` and `[data-windows-titlebar]`. When DSH upgrades, CSS Modules hash suffixes change (we match stable substrings), but the substrings, attribute names and semantics can change too.

`contracts/host-contract.json` records each dependency: **where it is used, what breaks without it.** Reconciliation has only two outcomes:

- `ADDED` — the code added a host selector without registering it; add the semantics.
- `REMOVED` — registered but no longer used; run `--update` after confirming the removal is intentional.

This only covers the **static dependency list**; whether a selector actually matches still has to be checked in the real page (the contract's `breaksIfMissing` is there for exactly that step).

Official hard requirements (package contract + market index schema), this plugin's per-clause evidence, and two pitfalls of the self-check CLI live in [docs/official-requirements.md](official-requirements.md) — walk it before every release.

## Layout

```
README.md            Chinese README (kept in sync)
client.js            build artefact (host entry point, do not edit)
index.js             server half: /api/* endpoints, static asset routes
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
                     backlog.md (open work and the reasons behind "decided not to"), git-integrity.md
                     — borrowing reports (report-*-borrowing-*.md) and feedback reports (feedback-*.md) stay local only, never committed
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
| `ci.yml` | push to `main`, PRs targeting `main`, manual | `npm test` (46 gates + 63 test files). Zero dependencies, nothing to install. **Why**: until now only the tag-triggered `publish.yml` existed, so the 57 tests ran only at release time and nothing proved "main is always releasable" |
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

   **A successful publish is not immediately readable** (measured 2026-12-08): CI printed
   `+ dsh-zhuoer-theme@0.7.20` at 12:04:52Z, yet npm recorded `time["0.7.20"]` as **12:17:09Z**. For those
   12 minutes the exact version endpoint `/-/dsh-zhuoer-theme/0.7.20` returned 404 and `dist-tags` still
   pointed at the previous version, so `verify:chain` stayed `PENDING`. That is npm's **processing window** —
   not a 2FA hold and not CDN caching. Re-pushing the tag, rolling back the market index or editing the
   README version string would all be wrong responses (I nearly did exactly that at minute 10).

   Four checks decide "it really shipped"; the first three are above, the fourth looks at the artefact:

   - the exact version endpoint returns 200 and `dist-tags.latest` is the new version;
   - `time[<version>]` is populated (a publish still being processed never writes it);
   - `_npmUser` is `GitHub Actions` and `dist.attestations.provenance` is `slsa.dev/provenance/v1` —
     both true only for a CI publish (a local publish has neither);
   - `dist.shasum` equals the `npm notice shasum` line in the CI log (0.7.20 = `7895dcf4b43af14d920cabcf0be06559130a5201`).

   If they are not all true within 15 minutes, keep waiting and change nothing. npmmirror follows in roughly
   the same window; `npm view <pkg> version` against the default registry re-checks install-side readability.
