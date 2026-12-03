# EmblemForge — Improvement plan

This plan turns the findings in [audit.md](audit.md) into ordered work. Each step names the finding IDs it closes and the check that proves it is done. Nothing here has been implemented yet.

Guiding rule (unchanged from the project guidelines): **performance and correctness first**. Every phase must keep the initial bundle under the 500 kB budget, keep Three.js inside the forge chunk, and keep `npm run build` and `npm test` green.

## Phase 1 — Quick wins (1–2 days)

Small, low-risk changes that remove visible breakage and WCAG Level A failures.

| # | Step | Closes | Done when |
| --- | --- | --- | --- |
| 1.1 | Catch `loadFile` errors in `ForgePage`; show the message in the stage status; validate MIME, byte size, and pixel size before decoding; drop SVG from `accept` or rasterise it with explicit size | QA-04 | Corrupt PNG shows an inline error; no `unhandledrejection` in the console |
| 1.2 | Render Codex validation errors next to the triggering control (`aria-describedby`, `aria-invalid`), and map `SyntaxError` to Spanish copy with line/column | QA-05, QA-16 | Empty roster error visible next to "Generar cuadro" at 1440×900 and 390×844 |
| 1.3 | Fix `.sr-only` (standard visually-hidden recipe) and add `position: relative` to `.dropzone` and file-button labels | QA-06 | Tabbing to "Cargar .json" leaves `document.documentElement.scrollTop === 0` |
| 1.4 | Add accessible names to the JSON textarea and timeline slider; `aria-valuetext` on sliders | QA-07 | No unnamed controls in the accessibility tree |
| 1.5 | Add `aria-pressed` (or radio semantics) to winner picks, overlay style tiles, and point buttons; group P1/P2 points with `role="group"` and labelled names ("P1: 2 puntos") | QA-08 | Screen reader announces the selected state on every toggle |
| 1.6 | Restore a 2 px `:focus-visible` outline on inputs; `ariaCurrentWhenActive="page"` on nav; move focus to "Mostrar panel" when hiding the panel | QA-18 | Keyboard walkthrough shows a visible ring on every control |
| 1.7 | Make colour inputs show their swatch (unset `.control` padding/background for `type="color"`) | DES (swatch) | P1/P2 colours visible in the overlay and forge |
| 1.8 | Publish a playback snapshot from `ForgeScene.setProject`; show the template label instead of the id in the timeline | QA-12, QA-20 | Duration change while paused updates the readout |
| 1.9 | Treat empty number input as "unchanged"; validate `start < end ≤ duration` with inline messages | QA-11 | Clearing "Inicio" keeps the previous value |
| 1.10 | Disable the sidebar with `inert` while exporting | QA-13 | Controls are unreachable while the progress bar is visible |
| 1.11 | Enable `strictTemplates` and `typeCheckHostBindings`; pin `@types/three` to the installed `three` minor | ARC-08, ARC-09 | `npm run build` passes with strict templates |
| 1.12 | Install `@vitest/coverage-v8`, add `angular-eslint`, and add a GitHub Actions workflow (`npm ci`, lint, build, test with coverage) | QA-24 | CI is green on the PR |
| 1.13 | Deterministic sample bracket (seeded winners) on first load | QA-21 | Two reloads render identical parchments |
| 1.14 | Not-found page served with HTTP 404 | QA-14 | `GET /torneos/2026` returns 404 and a branded page |

## Phase 2 — Core fixes, DDD/modular refactor, and security (1–2 weeks)

### 2A. Correctness of the tournament domain (do first)

1. **New domain model** (closes ARC-01, QA-01, QA-02, ARC-10):
   - `Entrant { id: EntrantId; name: string }` with a branded `EntrantId`.
   - `Slot = { kind: 'entrant'; entrantId } | { kind: 'bye' } | { kind: 'pending'; from: MatchRef }`.
   - `MatchResult = { kind: 'pending' } | { kind: 'decided'; winner: Side } | { kind: 'walkover'; winner: Side }`.
   - `Bracket` is an immutable aggregate built from a seeded entrant list. Standard seeding places BYEs against top seeds; BYE matches resolve as walkovers and are skipped by the timeline.
   - Winner propagation by position (`round r, match m → r+1, ⌊m/2⌋`), never by name.
2. **Anti-corruption mapper** `codexJsonV1 ↔ Bracket` keeps the published Spanish JSON contract (`titulo`, `rondas`, `combates`…) unchanged for existing files, with a `version` field for future formats.
3. **Property tests**: for N = 2…64, every entrant appears once, no BYE-vs-BYE match exists, there is exactly one champion, and changing a result only affects its own path.

### 2B. Feature-first bounded contexts

Target layout (keeps `core` and `shared`, adds explicit contexts):

```text
src/app/
  core/                    app-wide singletons only: providers, error handler, storage, download, i18n
  shared/
    ui/                    header, footer, sidebar, panel, studio-card, field, toggle-group, status
    media/                 webm-recorder, gif encoders, export-job (shared kernel, no domain)
    util/                  easing, slug, type guards
  features/
    tournament/
      domain/              bracket.model.ts, seeding.ts, results.ts (+ spec)
      application/         codex.store.ts (signals), codex-player.ts (clock + export use cases)
      infrastructure/      codex-json.mapper.ts, parchment renderer (canvas)
      ui/                  codex.page, codex-controls, codex-stage
    forge/                 same four folders; Three.js only in infrastructure/
    overlay/               same four folders; scoreboard rules in domain/
  pages/home/              launcher
```

- Each context exposes a small `index.ts` public API. Add `eslint-plugin-boundaries` (or Nx-style tags) so `features/forge` cannot import `features/tournament` internals and `domain/` cannot import Angular or the DOM. (Closes ARC-02.)
- Interfaces move next to their context (`features/tournament/domain/*.ts`). The project guideline "all interfaces in `core/interfaces`" changes to "all **cross-context** contracts in `shared/`; context types live in the context's `domain/`". Update `architecture_guidelines.md` to match.

### 2C. Application layer and SOLID

1. Extract `PlaybackClock` (time, playing, rAF throttling, reduced-motion awareness) shared by forge and codex (ARC-03, QA-22).
2. Extract `ExportJob` with `AbortSignal`, progress, and cleanup; `dispose()` aborts in-flight jobs before releasing WebGL (QA-03).
3. One signal store per context (`ForgeStore`, `CodexStore`, `OverlayStore`) that accepts intents (`setTitleStart`, `pickWinner`…) instead of full snapshots (QA-10, ARC-04).
4. Provide renderers through injection tokens (`FORGE_RENDERER`, `PARCHMENT_RENDERER`) so components and stores can be tested with fakes (ARC-03, ARC-12).
5. Template registry `Record<ForgeTemplate, TemplateTimeline>` and HUD style registry (ARC-11).
6. Type guards for every `<select>` union; drop all `as` casts outside the JSON mapper (ARC-07).
7. Unify feedback with one `StatusMessage` component and one export controller (ARC-06).

### 2D. Persistence and live overlay

1. Persist each store to `localStorage` with a versioned schema and debounced writes; restore on boot (QA-09).
2. Split `Scoreboard` from `OverlayViewPrefs` (ARC-05).
3. Add `/overlay/output`: a chrome-less, transparent route for OBS browser sources, kept in sync with the control route through `BroadcastChannel` (design finding on the hidden-panel mode).

### 2E. Limits and performance

1. Cap roster size (64), title length, and forge duration; estimate export size before starting (QA-17).
2. Stream frames into the GIF encoders instead of buffering them all; move encoding to a Web Worker with `OffscreenCanvas` where supported.
3. Self-host subsetted fonts; load canvas-only families on demand with `FontFace` (QA-19).

### 2F. Security and deployment readiness

1. Add CSP, `Referrer-Policy`, `X-Content-Type-Options`, and `Permissions-Policy` in `server.ts` (or hosting headers); set `allowedHosts` (QA-23).
2. Per-route `Title`/`Meta` with Open Graph images, canonical URLs, `robots.txt`, `sitemap.xml`, and a branded favicon set (QA-15).
3. Add Playwright e2e smoke tests for each studio (load, interact, export a short clip) and screenshot baselines at 1440×900 and 390×844.

## Phase 3 — Design Refresh

Do this **after** Phase 2 so the new chrome sits on a correct domain and a chromeless overlay route. Use Impeccable on the running app (`shape`, `typeset`, `colorize`, `layout`, `adapt`, `clarify`, `polish`) against the incumbent canvases, not against a generic dashboard template. Closes DES-01–DES-14.

### 3A. Art direction (tokens and type)

1. Replace Tailwind stock tokens in `src/styles.css` with heraldic tinctures:
   - Metals: Or `#C9A227`, Argent `#E9E4D8`.
   - Colours: Gules `#9E2A20`, Azure `#1F3A68`, Vert `#2F5D3A`.
   - Grounds: Sable `#16120E` (night scriptorium), vellum `#EFE4C9` / ink `#2A1D14` (day editing).
   - Tincture rule: no colour on colour, no metal on metal.
2. Retire Montserrat from chrome. Display: Cinzel (brand and studio titles only). UI copy: EB Garamond or Cormorant (already loaded). Scores and times: tabular serif.
3. Rubrication as hierarchy: Gules drop-caps and "I. II. III." for panels; primary action is red ink, not an amber gradient. Muted text is faded iron-gall, not gray-400.
4. Materials: SVG vellum grain, deckled panel masks, gold-leaf hairlines, corner bosses matching the parchment canvas. Export is a wax-seal ("Sellar y exportar").
5. Recolour "Portal arcano" / drop "Neón" so the 3D templates stay on treatise ground (DES-13).
6. Re-measure `.btn-fire` (or remove it); every text/control pair ≥ 4.5:1 (DES-05).

**Done when:** `impeccable detect` on all four routes is clean of `overused-font` and `low-contrast`; `--color-vellum` and `--color-ink` are used in chrome; screenshot baselines look like one product.

### 3B. Home as frontispiece

1. Replace the three identical cards with asymmetric illuminated plates that show a live (or captured) miniature of each output: spinning shield, parchment thumbnail, HUD strip (DES-07).
2. Rewrite the lede around the organiser's job ("arma el emblema, el cuadro y el marcador del torneo"), not the repo history.
3. One name per studio everywhere: e.g. La Forja, El Códice, El Marcador. Legacy names only in a footnote (DES-08).
4. One `<h1>` per route; studios use the studio name as `h1` in the stage header (DES-04).
5. Fix the skip link so it never navigates to `/` (DES-03).

### 3C. Folio layout (desktop and mobile)

1. Stage = recto page; controls = numbered marginal gloss; transport = ribbon bookmark along the bottom. Shared export split-button in the same place in every studio (DES-10).
2. Colour inputs: 2.75 rem swatch + hex readout (DES-09). Selected points: filled Gules, not a 1 px border.
3. Mobile: hide the footer inside studios; collapse nav into the brand row; tabs or a bottom sheet for "Vista / Ajustes" so the canvas is readable (DES-11).
4. Overlay: `/overlay/output` fills the viewport with no chrome; Esc returns; a corner hint shows the key (DES-06). Default the control route to manuscript + treatise names, not RYU/KYO (DES-02).
5. Forge loading: vellum skeleton ("Templando la forja…") instead of a 2 s blank.
6. Motion: 200–300 ms ink-bleed / page-turn; fire stays on the canvas; `prefers-reduced-motion` fades only.

### 3D. Operator console (overlay)

1. Keyboard: Q/A P1 points, P/L P2, S swap, Space play/pause, E export. Show key badges.
2. Configurable "Puntos para ganar" (5 / 7 / 10) and optional doubles.
3. Style switch re-skins palette only; it does not overwrite names or round text (or offers undo).
4. One-line help for OBS (transparent PNG vs chroma) next to the backdrop control.

**Done when:** a 13" laptop can score a bout without the mouse, a phone can read the parchment, and a blind keyboard user can name every control and hear pressed state. Refresh screenshots in `docs/screenshots`.

## Phase 4 — Nice-to-haves

| # | Idea | Why |
| --- | --- | --- |
| 4.1 | i18n with Angular `$localize` (Spanish source, English translation) | The README and audience extend beyond Spanish speakers |
| 4.2 | PWA (offline shell, installable) | Organisers work in venues with poor connectivity |
| 4.3 | Import a roster from CSV / spreadsheet paste | Faster setup for large events |
| 4.4 | Pools (round-robin) and double elimination in Codex | Common HEMA formats |
| 4.5 | Overlay keyboard shortcuts (P1/P2 point hotkeys) and a timer | Live operation without the mouse |
| 4.6 | Shared "event kit": one tournament name, palette, and emblem reused across all three studios | Brand consistency across outputs |
| 4.7 | Lighthouse CI budgets and Web Vitals reporting | Keep the performance-first promise measurable |
| 4.8 | Upgrade path: three 0.187, Vitest 5, jsdom 31, TypeScript 7 once Angular supports it | Dependency health |

## Sequencing and verification

```text
Phase 1 ──▶ 2A (domain) ──▶ 2B/2C (structure, stores) ──▶ 2D/2E/2F ──▶ Phase 3 ──▶ Phase 4
            └── tests first: property tests for brackets, store tests, e2e smoke
```

Each phase ends with: `npm ci && npm run lint && npm run build && npm test -- --coverage`, an e2e run, refreshed screenshots in `docs/screenshots`, and a re-run of the audit checks that the phase claims to close.
