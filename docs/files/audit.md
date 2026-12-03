# EmblemForge — Audit

Audit date: 2026-12-03 · Commit audited: `21ace77` (`main`) · Angular 22.3 · Node dev server (`npm start`) on `http://127.0.0.1:4200`.

This report documents defects only. Nothing was fixed while auditing. The phased fix list is in [improvement-plan.md](improvement-plan.md). The as-built descriptions are in [architecture.md](architecture.md) and [design.md](design.md).

## Scope and method

| Item | Detail |
| --- | --- |
| Product | EmblemForge — browser studio for HEMA tournament graphics: 3D emblem clips (`/forge`), parchment brackets (`/codex`), fight HUD PNGs (`/overlay`) |
| Routes exercised | `/`, `/forge`, `/codex`, `/overlay`, an unknown deep link (`/torneos/2026`) |
| States exercised | Default, playing, paused, scrubbed, exporting (GIF and WebM), navigation during export, invalid upload, invalid JSON, empty roster, duplicate names, 20-entrant bracket, long names, every overlay backdrop, hidden panel |
| Viewports | 1440×900 desktop and 390×844 phone (device emulation) |
| Auth / roles / backend | **None exist.** The app has no accounts, server API, database, or storage, so there were no credentials to stub, and no role or RLS matrix to test. Security review covers the static client, the SSR server, and the dependencies. |
| Tooling | `npm run build`, `npx ng test`, `npm audit`, `npm outdated`, Chrome DevTools Protocol measurements, Impeccable design detector, two isolated design assessments |
| Evidence | File and line references are against `main`; screenshots live in [`docs/screenshots`](../screenshots) |

## Severity scale

| Level | Meaning |
| --- | --- |
| **Critical** | Produces wrong output or blocks a core workflow for common input |
| **High** | Data loss, broken state, WCAG A/AA failure, or a defect most users will hit |
| **Medium** | Real defect with a workaround, maintainability risk, or noticeable friction |
| **Low** | Polish, consistency, or hygiene |

## Summary

| Area | Critical | High | Medium | Low |
| --- | ---: | ---: | ---: | ---: |
| QA (functional, a11y, SEO, perf, tooling) | 1 | 8 | 10 | 5 |
| Architecture, DDD, SOLID, typing | 0 | 3 | 6 | 3 |
| Design taste | 0 | 5 | 6 | 3 |

Dual-agent design method: **A** `e5c43846` (heuristics, specificity, art direction) · **B** `1b59f864` (Impeccable detector, contrast, touch targets). Nielsen total **20/40**. Cognitive load **high**. Design-specificity: the canvases are authored; the chrome is category-interchangeable. Impeccable health **8/20** (a11y 1, performance 2, theming 1, responsive 2, implementation 2).

---

## 1. Regular-user walkthrough

**First impression.** The home page is a dark page with a large Cinzel headline, a paragraph about how "three tools that used to live apart now share one app", and three identical text cards ([home](../screenshots/audit-desktop-home.png)). It never shows what the tools make. The paragraph describes the codebase's history rather than the user's goal.

**Naming.** One studio has three names: "Codex" in the nav, "Codex Duelli" as the card kicker, and "Pergamino" as the card title. Card kickers show the retired project names (BlasonFX, Codex Duelli, Fight HUD).

**Forge.** The example shield animates immediately and looks good on desktop ([forge](../screenshots/forge.png)). A corrupt upload does nothing visible. Changing the duration while paused leaves the readout at the old value ([stale state](../screenshots/audit-desktop-forge-stale-state.png)). On a phone the preview is a 142 px strip and the controls are a 284 px scroll window ([mobile forge](../screenshots/audit-mobile-forge.png)).

**Codex.** Picking a winner changes a button border but not the parchment, which stays on "Tabla Inicial" with "— Por dilucidar —" ([duplicate names](../screenshots/audit-desktop-codex-duplicate-names.png)). Pressing "Generar cuadro" with an empty list appears to do nothing, because the error prints off-screen in the JSON panel ([empty roster](../screenshots/audit-desktop-codex-empty-roster.png)). A 20-person event produces an unreadable, partly clipped parchment ([32 bracket](../screenshots/audit-desktop-codex-32-bracket.png)).

**Overlay.** The quickest win of the three: names, points, and themes update instantly ([overlay](../screenshots/audit-desktop-overlay-long-names-chroma.png)). Colour pickers show no swatch. "Ocultar panel" still leaves the header, footer, frame, and a full-width orange button on screen, so the result cannot be window-captured cleanly ([panel hidden](../screenshots/audit-desktop-overlay-panel-hidden.png)). A refresh resets the score.

**Search.** The app has no searchable content and no search feature. A search box adds nothing here; finding the right studio is a navigation and naming problem (see QA-15).

---

## 2. QA and software engineering findings

### Critical

#### QA-01 · Brackets for any non-power-of-two field are invalid
- **Evidence:** `src/app/core/services/tournament/tournament.engine.ts:65-67` appends every BYE at the end of the seed list; `pickSide` (`:53-57`) picks a random "winner" when both sides are BYE.
- **Reproduced:** 20 entrants → 32 slots → 12 BYEs at the bottom → **10 BYE-vs-BYE matches**, and a phantom "Paso Franco (BYE)" reaches the **semifinal** (checked from the generated JSON). The animation then runs 205.5 s because each phantom clash is animated. Screenshot: [audit-desktop-codex-32-bracket.png](../screenshots/audit-desktop-codex-32-bracket.png).
- **Impact:** Most real fields (5–7, 9–15, 17–31 fencers) get an incorrect bracket, and that output is what the user exports and publishes.
- **Fix:** Use standard seeding (spread BYEs so each pairs with a top seed), auto-advance BYE matches without animating them, and add property tests over N = 2…64.

### High

#### QA-02 · Duplicate participant names corrupt the bracket
- **Evidence:** `tournament.engine.ts:164-175` propagates a winner change by replacing every later slot whose **name** equals the old winner.
- **Reproduced:** roster `Ana, Luis, Ana, Marta` → both Anas win → change match 1 to Luis → the final becomes **"Luis VS Luis"**. Screenshot: [audit-desktop-codex-duplicate-names.png](../screenshots/audit-desktop-codex-duplicate-names.png).
- **Fix:** Give participants stable IDs and propagate by bracket position (`round r, match m → round r+1, match ⌊m/2⌋, side m mod 2`). Reject or disambiguate duplicate names at input.

#### QA-03 · Leaving `/forge` during a WebM export crashes the export loop and leaks the recorder
- **Evidence:** `ForgeScene.dispose()` (`forge-scene.ts:212-220`) disposes the renderer and forces context loss without cancelling the export. `recordSteppedWebm` keeps calling `draw()` (`webm-recorder.ts:35-45`), which throws `TypeError: Cannot read properties of null (reading 'trim')` inside Three.js `WebGLProgram.getUniforms`. The promise never settles, so `MediaRecorder` and the canvas stream are never stopped. `CodexPlayer.dispose()` (`codex-player.ts:121-123`) has the same gap.
- **Fix:** Pass an `AbortSignal` to every export, stop the recorder in `finally`, and make `dispose()` abort in-flight work before releasing GPU resources.

#### QA-04 · Invalid image uploads fail silently with an unhandled rejection
- **Evidence:** `forge.page.ts:45-47` awaits `scene.loadFile()` with no `try/catch`; `loadHtmlImage` rejects (`forge-emblem.ts:8`).
- **Reproduced:** a corrupt `escudo-roto.png` → console `ERROR Error: No se pudo leer la imagen.` + `unhandledrejection`, no message in the UI. Screenshot: [audit-desktop-forge-after-bad-upload.png](../screenshots/audit-desktop-forge-after-bad-upload.png).
- **Also:** no size, dimension, or MIME validation. `accept` allows SVG (`forge-controls.component.html:6`), and SVGs without intrinsic size load with `width = 0`.
- **Fix:** Wrap the call, surface the error in the stage status, and validate type, byte size (for example ≤ 8 MB), and pixel size before decoding.

#### QA-05 · Validation errors render off-screen, far from the action
- **Evidence:** `CodexPage.fail()` writes to `status` (`codex.page.ts:124-126`), which only renders at the bottom of panel III (`codex-controls.component.html:43-45`).
- **Reproduced:** empty roster → "Generar cuadro" → the error sits at y = 1163 px inside an 795 px sidebar, invisible. Screenshot: [audit-desktop-codex-empty-roster.png](../screenshots/audit-desktop-codex-empty-roster.png).
- **Fix:** Render the message next to the control that caused it, link it with `aria-describedby`, and set `aria-invalid` on the field.

#### QA-06 · Keyboard focus on a hidden file input scrolls the locked page and hides the header
- **Evidence:** `.sr-only` (`styles.css:594-600`) is `position: absolute` with no positioned ancestor, so the "Cargar .json" input sits at y≈1145 px of the document. `html`/`body` are `overflow: hidden` (`styles.css:41-55`).
- **Reproduced:** focusing the input sets `document.documentElement.scrollTop = 246`. The header slides off-screen and a black band appears; the user cannot scroll back. Screenshot: [audit-desktop-codex-json-error.png](../screenshots/audit-desktop-codex-json-error.png).
- **Fix:** Add `position: relative` to `.dropzone` and to the `label.btn` wrapper, and use the standard visually-hidden recipe (`clip-path: inset(50%)`, `white-space: nowrap`).

#### QA-07 · Form controls without accessible names (WCAG 1.3.1, 4.1.2 — Level A)
- **Evidence:** JSON editor `<textarea>` (`codex-controls.component.html:33`) and the timeline `<input type="range">` (`codex-stage.component.html:15`) have no label. The accessibility tree reports them as `textbox ""` and `slider ""`.
- **Fix:** Add visible labels or `aria-label` ("Código JSON del cuadro", "Posición en la línea de tiempo"), plus `aria-valuetext` with seconds on the slider.

#### QA-08 · Selection state is conveyed by a border colour only (WCAG 1.4.1, 4.1.2)
- **Evidence:** winner picks (`codex-controls.component.html:23-25`), overlay style tiles (`overlay-controls.component.html:3-4`), and points buttons (`:37-48`) toggle `.is-active` / `.is-winner` without `aria-pressed`. Points buttons are named only "0"–"3", repeated for P1 and P2, and grouped by a `<p>` rather than a `fieldset`/`role="group"`.
- **Fix:** Use `aria-pressed` (or radio groups), group with `role="group" aria-labelledby`, and add a non-colour cue (check mark or fill).

#### QA-09 · No persistence: reload or route change resets every studio
- **Evidence:** all state is component-local `signal(...)` initialised from constants (`forge.page.ts:27`, `codex.page.ts:34-37`, `overlay.page.ts:28`).
- **Impact:** An operator who refreshes the OBS browser source, or visits Codex and comes back, loses the live score, the bracket, or the forge setup.
- **Fix:** Persist each aggregate to `localStorage` (versioned schema, debounced writes) and restore on boot; add "Reset" actions.

### Medium

#### QA-10 · Lost updates from controls that emit full snapshots
- **Evidence:** `forge-controls.component.ts:47-57` builds `{ ...this.project(), ...partial }` from the `input()` value, which only refreshes after change detection.
- **Reproduced:** two input events in one tick (title start = 4.5, then end = 1) → the DOM shows start 4.5 but the model keeps 0 (timeline segment at `left: 0%`). Screenshot: [audit-desktop-forge-stale-state.png](../screenshots/audit-desktop-forge-stale-state.png).
- **Fix:** Emit intents (`patch` objects) and apply them in the owner with `signal.update()`.

#### QA-11 · Number fields accept impossible values
- **Evidence:** `inputNumber` (`dom-value.ts:23-26`) maps `''` to `0` (Number('') is finite). Title and subtitle `start` > `end` is accepted with no message. Duration is clamped silently (99 → 15).
- **Fix:** Validate in the domain (`start < end ≤ duration`), show inline errors, and treat empty input as "unchanged".

#### QA-12 · Playback readout goes stale while paused
- **Evidence:** `ForgeScene.setProject()` (`forge-scene.ts:109-117`) re-renders but never calls `publish()`. After changing duration to 15 the readout still says `2.73s / 5.00s`.
- **Fix:** Publish a snapshot whenever the project changes.

#### QA-13 · Controls stay live during export
- **Evidence:** 0 of 25 forge sidebar controls are disabled while "Comprimiendo GIF…" runs. Changing **Formato** mid-export resizes the source canvas (`forge-scene.ts:242-250`) while the GIF loop keeps a fixed frame size (`:181-195`).
- **Fix:** Disable the sidebar (`inert`) during export, or snapshot the project at export start.

#### QA-14 · Soft 404 and silent redirect for unknown deep links
- **Evidence:** `app.routes.ts:24` redirects `**` to `/`; the server answers `GET /torneos/2026` with **200**.
- **Fix:** Add a not-found page and serve it with status 404 via `RenderMode.Server` + `RESPONSE_INIT`, or a static 404 in hosting config.

#### QA-15 · SEO and sharing metadata are minimal
- **Evidence:** `index.html` has one static description for every route, no Open Graph or Twitter tags, no canonical URL, no `robots.txt` or `sitemap.xml`. The favicon is the Angular CLI default (`public/favicon.ico`, 15 086 bytes). Studio routes are client-rendered, so crawlers receive `<title>EmblemForge</title>` and an empty `<app-root>` (checked with a raw HTTP GET of `/forge`).
- **Fix:** Use per-route `Meta` updates, add OG images that show each studio's output, a branded favicon set, and prerender a static description shell for studio routes.

#### QA-16 · Untranslated browser errors in a Spanish UI
- **Evidence:** invalid JSON shows `Unexpected end of JSON input` (`codex.page.ts:73` passes the native `SyntaxError` message through `errorMessage`). Screenshot: [audit-desktop-codex-json-error.png](../screenshots/audit-desktop-codex-json-error.png).
- **Fix:** Map known error types to localized copy with a line/column hint.

#### QA-17 · Unbounded work for large inputs
- **Evidence:** no cap on roster size, title length, or animation length; a 32-slot bracket runs 205.5 s, and its GIF export would encode ~2,900 frames at 14 fps (`codex-player.ts:110`). Forge GIF keeps every frame in memory (`forge-scene.ts:191-198`); a 15 s 9:16 export holds ≈ 225 × 560×996×4 B ≈ 500 MB.
- **Fix:** Cap inputs, estimate export size before starting, stream frames into the encoder, and offer a shorter "highlights" timeline.

#### QA-18 · Focus handling gaps
- **Evidence:** `.control:focus { outline: none }` (`styles.css:381-385`) replaces the global ring with a 1 px border colour change. After "Ocultar panel" focus falls back to `<body>`. The active nav link has no `aria-current="page"` (`header.component.html:6`, `routerLinkActive` without `ariaCurrentWhenActive`).
- **Fix:** Keep a 2 px `:focus-visible` outline on inputs, move focus to "Mostrar panel" when hiding, and set `ariaCurrentWhenActive="page"`.

#### QA-19 · Third-party, render-blocking font CSS on every route
- **Evidence:** `index.html:14` loads six Google Fonts families (Cinzel, Montserrat, Bebas Neue, EB Garamond, IM Fell English, Russo One) on every page, though four are used only by canvases in specific studios.
- **Impact:** an extra render-blocking origin, layout shift when the fonts swap, and visitor IPs sent to Google (a GDPR consideration in the EU).
- **Fix:** Self-host subsetted WOFF2 files, preload only Cinzel and Montserrat, and load canvas fonts with `FontFace` inside each studio.

### Low

#### QA-20 · Raw template id shown in the timeline
`forge-stage.component.html:24` prints `{{ project().template }}` → "armagedon" instead of "Impacto Armagedón".

#### QA-21 · Random default bracket on every visit
`codex.page.ts:19` builds the sample bracket with `pickSide` randomness, so screenshots, tests, and first impressions differ on each reload.

#### QA-22 · Idle animation loop
`ForgeScene.loop` (`forge-scene.ts:259-273`) schedules `requestAnimationFrame` every frame even while paused. Stop the loop when idle and restart it on play.

#### QA-23 · Server hardening missing
`src/server.ts` sets no CSP, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy`, and `angular.json:32-34` ships `allowedHosts: []`, which must be set before deploying behind a real hostname.

#### QA-24 · Tooling gaps
No ESLint (`angular-eslint`), no CI workflow, no coverage provider (`ng test --coverage` fails: `@vitest/coverage-v8` missing), no e2e or visual-regression suite. Tests cover only the tournament engine and the shell (2 files, 8 tests). GIF encoders, timeline, slug, validators, renderers, and every component are untested.

### Dependency health

| Package | Installed | Latest | Note |
| --- | --- | --- | --- |
| `npm audit` | — | — | **0 vulnerabilities** |
| `three` | 0.170.0 | 0.187.0 | `@types/three` is already 0.187 → type/runtime mismatch (ARC-09) |
| `typescript` | 6.0.3 | 7.0.2 | Angular 22 pins `~6.0`; wait for Angular support. `baseUrl` already needs `ignoreDeprecations: "6.0"` |
| `vitest` | 4.1.12 | 5.1.2 | Major; follow `@angular/build` support |
| `jsdom` | 28.1.0 | 31.0.1 | Major |
| `@types/node` | 20.x | 26.x | Align with the Node runtime used in CI |

Production build passes with budgets (initial 296 kB / 82 kB transfer).

---

## 3. Architecture, DDD, SOLID, and typing findings

### High

#### ARC-01 · The tournament domain model is the JSON wire format
- **Evidence:** `core/interfaces/tournament.interface.ts:1-20` — the aggregate uses Spanish transport keys, is fully mutable, and represents participants as display strings. `ganador?: string` holds either a side or a name, interpreted by `resolveMatchWinnerSide` (`tournament.engine.ts:37-45`).
- **Consequence:** identity by name causes QA-02; BYE and "pending" are fake participants (`BYE_LABEL`, `PENDING_LABEL`), which causes QA-01; exhibition flags exist at both match and round level.
- **Fix:** Introduce a domain model (`Bracket`, `Round`, `Match`, `Entrant { id, name }`, `MatchResult = { kind: 'pending' } | { kind: 'decided', winner: Side } | { kind: 'walkover', winner: Side }`) with a mapper to and from the v1 JSON contract.

#### ARC-02 · `core/services` mixes domain, application, rendering, and infrastructure
- **Evidence:** `core/services/tournament/` contains pure rules (`tournament.engine.ts`), an orchestrator with timers (`codex-player.ts`), Canvas painters (`parchment-*.ts`, `codex-scenes.ts`), and it depends on `media/` encoders. The same holds for `forge/` (Three.js) and `overlay/`.
- **Consequence:** each studio's code lives in four places (`core/interfaces`, `core/data`, `core/services/<x>`, `pages/<x>`), so a feature change touches four folders, and nothing stops a page from importing another studio's internals.
- **Fix:** Move to feature-first bounded contexts (`features/tournament/{domain,application,infrastructure,ui}`) with `core/` reserved for app-wide singletons and `shared/` for UI primitives and the media kernel. Enforce boundaries with lint rules (see the improvement plan, Phase 2).

#### ARC-03 · Orchestrators violate SRP and are not injectable (DIP)
- **Evidence:** `ForgeScene` (281 lines) owns renderer setup, the playback clock, image loading, WebM and GIF export orchestration, and lifecycle. `CodexPlayer` repeats the clock and export logic. Pages create them with `new` (`forge.page.ts:81`, `codex.page.ts:119`, `overlay.page.ts:24`), so they cannot be replaced by fakes in tests.
- **Fix:** Extract a shared `PlaybackClock`, an `ExportJob` (with abort and progress), and keep `ForgeScene` as a renderer only. Provide factories through injection tokens.

### Medium

#### ARC-04 · Scoreboard rules live in a presentational component
`overlay-controls.component.ts:44-91` implements style switching, theme application, point toggling, and side swap. These are domain operations of the overlay context and should be pure functions over `OverlayState`, unit-tested and reused by a future remote control.

#### ARC-05 · View state mixed into domain state
`OverlayState` carries `backdrop` and `controlsHidden` (`overlay.interface.ts:17, 32`); persisting or syncing the scoreboard would also sync UI layout. Split `Scoreboard` from `OverlayViewPrefs`.

#### ARC-06 · Duplicated feedback and export plumbing (DRY)
Three status mechanisms (`playback.message`, `status`, `notice`) and three copies of "produce blob → save → report error" (`forge.page.ts:89-100`, `codex.page.ts:135-143`, `overlay.page.ts:43-54`). Extract one `ExportController`/`StatusMessage` pattern.

#### ARC-07 · Unchecked casts from DOM strings to unions
`forge-controls.component.ts:67-85` and `overlay-controls.component.ts:36-42` cast `select.value` with `as ForgeTheme` and so on. Replace with type guards built from the option arrays (`isForgeTheme(value)`), or Angular Signal Forms with typed controls.

#### ARC-08 · `strictTemplates` is off
`tsconfig.json:25-29` lacks `strictTemplates` and `typeCheckHostBindings`, so template expressions (for example `winner.emit({ roundIndex, matchIndex, side: 'izquierda' })`) are checked loosely.

#### ARC-09 · Type definitions newer than the runtime
`package.json`: `three ^0.170.0` with `@types/three ^0.187.0`. The compiler accepts APIs that do not exist at runtime. Pin both to the same minor version.

### Low

#### ARC-10 · Inconsistent immutability
Forge and overlay models are `readonly`; tournament models are mutable and mutated after `structuredClone` (`tournament.engine.ts:116-150`). Make all aggregates `readonly` and return new objects.

#### ARC-11 · Open/closed friction for templates and HUD styles
Adding a forge template requires editing the union (`forge.interface.ts:1`), the option list (`forge.data.ts`), and an `if` chain in `forge-animation.ts:21+`. A `Record<ForgeTemplate, TemplateTimeline>` registry would make it additive. Same for `OverlayRenderer.paint` (`overlay-renderer.ts:26-29`).

#### ARC-12 · Global DOM access in services
`DownloadService` uses `document` directly (`download.service.ts:7`) and `prefersReducedMotion` reads `matchMedia` globally. Inject `DOCUMENT` and a `MediaQuery` provider so services stay SSR-safe and testable.

### What is already solid

- Strict TypeScript with no `any`, interfaces centralised, explicit return types on public APIs.
- Signals, `OnPush`, zoneless, lazy routes, and a client-only render mode for WebGL routes.
- Pure, framework-free domain functions (easy to unit-test once the model is fixed).
- Clean split of renderers by concern (`forge-emblem`, `forge-particles`, `forge-shaders`, `parchment-primitives`, `overlay-draw`).

---

## 4. Design taste

Method: dual-agent (A: `e5c43846-ffcf-4a6f-be1a-be821d91dce1` · B: `1b59f864-8315-4095-81b6-123ad73c5fb7`).

### Design-specificity verdict

The three canvases already speak HEMA: Cinzel captions, vellum, cinnabar rules, corner bosses, "Por dilucidar", "Finis Coronat Opus", a shield-shaped VS plate, and a cracked-lava forge floor. The chrome around them does not. Tokens in `src/styles.css:2-14` are Tailwind stock (`#f59e0b` amber-500, `#9ca3af` gray-400, `#ef4444` red-500) on a blue-black `#0b0c10`, with 10 px-radius cards, letter-spaced kickers, and diagonal gradient buttons. `--color-vellum`, `--color-ink`, and `--color-crimson` are declared and never used in the UI chrome. **The stage is authored; the frame is interchangeable.** Swap Cinzel for Inter and this could be any dark SaaS launcher.

### Nielsen heuristics (Assessment A)

| # | Heuristic | Score /4 | Key issue |
| --- | --- | ---: | --- |
| 1 | Visibility of system status | 2 | Blank forge load; colour pickers hide the swatch; selected points are a 1 px border |
| 2 | Match with the real world | 3 | Strong Spanish treatise copy, then RYU / KYO / "ROUND 1" / "Street Fighter clásico" |
| 3 | User control and freedom | 2 | Style switch overwrites fields; regenerate discards winners; refresh wipes state |
| 4 | Consistency and standards | 2 | Three names per studio; three export button dialects; "1." vs "I." vs none |
| 5 | Error prevention | 2 | Start after end is accepted; points cap at 3 |
| 6 | Recognition rather than recall | 3 | "Grietas" shown for templates without cracks; point buttons are bare digits |
| 7 | Flexibility and efficiency | 1 | No keyboard shortcuts for a live scoring tool |
| 8 | Aesthetic and minimalist design | 2 | Rich stages, equal-weight sidebars, empty home bottom, two amber primaries |
| 9 | Error recognition and recovery | 2 | Codex errors render in the JSON panel, far from the trigger (QA-05) |
| 10 | Help and documentation | 1 | No OBS / chroma / JSON schema help |
| | **Total** | **20/40** | Cognitive load **high** (chunking, hierarchy, choice count, and disclosure fail) |

### Detector (Assessment B)

`impeccable detect --json src` returned `[]` (static markup). URL scans of `/`, `/forge`, `/codex`, `/overlay` at 1440×900 and 390×844 exited 2:

| Rule | Severity | Where |
| --- | --- | --- |
| `overused-font` | warning | Montserrat is 68–88% of on-screen text (`styles.css:52`, `index.html:14`) |
| `hero-eyebrow-chip` / `kicker-above-heading` | warning | `p.kicker` on home (`home.page.html:2`) — same element, two names |
| `straggler` | advisory | Last word of the lede and two studio cards |
| `low-contrast` | advisory | `.btn-fire` white on `#df3838` ≈ 4.4:1; measured worst stop **3.76:1** |
| `nested-cards` | warning | Codex `article.match-card` inside the panel card |

False positives discarded: amber/gold gradients measured against the page background (~1.1:1); they pass against the actual stops (5.82–9.72). Footer link is in-sentence. Skip-link target size is fine; the **href** is not (DES-03).

### Contrast and touch (B, both viewports)

Body, hints, readout, and nav all pass (6.46–17.76). **Fail:** `.btn-fire` "GIF" (`styles.css:362`) white on `#ef4444`→`#b91c1c`, **3.76:1** on the light half (14 px / 700). Active `.choice small` is 4.84:1 (just passes).

Under 24 px: Codex timeline range is 16 px tall (`codex-stage.component.html:15`); Overlay "Barras de vida" checkbox is 13×13. Between 24 and 44 px: overlay point buttons 31–35×44; most selects 38 px; nav links 36 px.

### High

#### DES-01 · Chrome is stock dark-SaaS; canvases are manuscript
Tokens at `src/styles.css:2-14`. Home is a centred-left hero over three identical cards ([home](../screenshots/audit-desktop-home.png)). Rebuild chrome from heraldic tinctures (see [Phase 3](improvement-plan.md#phase-3--design-refresh)).

#### DES-02 · Overlay defaults to fighting-game IP
`overlay.data.ts:6,45-57` opens on "Street Fighter clásico", `RYU`, `KYO KUSANAGI`, `ROUND 1` ([overlay](../screenshots/overlay.png)). Off-domain for HEMA and a trademark risk. Default to manuscript + treatise names ([manuscript](../screenshots/overlay-manuscript.png)).

#### DES-03 · Skip link leaves the studio
`header.component.html:2` uses `href="#contenido"` with `<base href="/">` (`index.html:6`), so it resolves to `/#contenido`. Activating it on `/overlay` loaded home. Use a click handler that focuses `#contenido`, or an absolute path plus hash.

#### DES-04 · Studios have no `<h1>`
Home is correct. `/forge`, `/codex`, `/overlay` start at `h2` (panel titles). Landmark tree is otherwise complete (`header`, `nav[aria-label=Estudios]`, `main#contenido`, `footer`, `aside`). Promote the studio name to `h1` (visually in the stage header).

#### DES-05 · Red GIF button fails WCAG contrast
`.btn-fire` at `styles.css:362`, used in `forge-stage.component.html:19` and `codex-stage.component.html:29`. White on the light stop of `#ef4444` is **3.76:1**. Red is also the danger colour used for a non-destructive export.

### Medium

#### DES-06 · "Ocultar panel" is not a capture view
Header, footer, rounded frame, and a full-width amber "Mostrar panel" remain ([panel hidden](../screenshots/audit-desktop-overlay-panel-hidden.png)). Overlay's job is an OBS source; this mode fails that job. Ship `/overlay/output` chromeless.

#### DES-07 · Home is three identical cards on empty space
`home.page.html` + `styles.css:241-256`. No imagery of outputs; copy is about the codebase's history. Bottom ~40% of 1440×900 is empty ([home](../screenshots/audit-desktop-home.png), [mobile home](../screenshots/audit-mobile-home.png)).

#### DES-08 · One studio, three names
Nav "Codex" vs card kicker "Codex Duelli" vs card title "Pergamino"; kickers still say BlasonFX / Fight HUD (`navigation.data.ts`, `studios.data.ts`).

#### DES-09 · Colour inputs hide the swatch
`.control` padding on `input[type=color]` (`styles.css:372-379`) shrinks the native swatch to a ~9 px line.

#### DES-10 · Export hierarchy fights itself
Forge: amber "WebM" + red "GIF". Codex: gold "Vídeo .webm" + red "GIF". Overlay: amber "PNG transparente" buried under four equal buttons. Two primaries compete on the forge transport.

#### DES-11 · Mobile chrome starves the stage
At 390×844 the forge canvas is 358×142, the sidebar 284 px tall holding 1,535 px of content ([mobile forge](../screenshots/audit-mobile-forge.png), [mobile overlay](../screenshots/audit-mobile-overlay.png)). Codex has three nested scrolls. Header + nav + footer consume ~150 px.

### Low

#### DES-12 · Montserrat dominates; Cinzel is a wordmark only
Detector `overused-font`: 68% (home) to 88% (overlay) of text. Studio-card `h2`s fall back to the UI face. The loaded Garamond / Cormorant families are unused in chrome.

#### DES-13 · "Portal arcano" / "Neón" break the treatise tone
Cyan–magenta ring on a product whose authority is historical manuscripts.

#### DES-14 · Inconsistent rubric numbering and orphaned last lines
Forge "1.", Codex "I.", Overlay none. Detector `straggler` on the home lede.

### Strengths (keep)

1. Canvas art direction is specific and good: parchment, manuscript HUD, forge floor.
2. Shared studio skeleton (sidebar + stage + transport), 2.75 rem button floor, skip link intent, `lang="es"`, `aria-live`, `prefers-reduced-motion`.
3. Every studio opens on a finished example, not an empty canvas.

### Bespoke art direction (do this in Phase 3)

Heraldic tinctures, not Tailwind: Or `#C9A227`, Argent `#E9E4D8`, Gules `#9E2A20`, Azure `#1F3A68`, Vert `#2F5D3A`, Sable `#16120E`. Two grounds: vellum light (`#EFE4C9` / ink `#2A1D14`) and night scriptorium. Display Cinzel (or Unifraktur) for brand only; UI in EB Garamond / Cormorant; tabular serif for scores. Rubrication (Gules drop-caps, "I. II. III.") instead of amber gradients. Deckled panel edges, gold-leaf hairlines, wax-seal export. Each studio is a folio: stage = recto, controls = marginal gloss, transport = ribbon bookmark. Home is a frontispiece of three illuminated plates showing real outputs. Voice: "Asalto", "Lance", "Vencedor", "Sellar", "Blasón" — move "WebM" / "JSON" / "HUD" to format detail.

