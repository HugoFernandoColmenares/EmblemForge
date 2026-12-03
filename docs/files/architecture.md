# EmblemForge — Architecture (as built)

This document describes the code that exists today on `main`. The prescriptive Spanish guide that drove the first implementation is [architecture_guidelines.md](architecture_guidelines.md). Known defects and the refactoring roadmap are in [audit.md](audit.md) and [improvement-plan.md](improvement-plan.md).

## Product in one paragraph

EmblemForge is a browser-only studio for tournament graphics, built for historical European martial arts (HEMA) events and fight streams. It merges three former vanilla-JS tools into one Angular 22 app:

| Route | Studio | Former project | Output |
| --- | --- | --- | --- |
| `/` | Home | — | Links to the three studios (prerendered) |
| `/forge` | Forja 3D | BlasonFX | A PNG emblem extruded with Three.js, animated with one of five templates, exported to WebM or GIF |
| `/codex` | Codex Duelli | scroll-tournament | A single-elimination bracket painted on parchment, animated, exported to WebM, GIF, or JSON |
| `/overlay` | Fight HUD | overlay-fight | An arcade or manuscript scoreboard, exported to a 1920×1080 transparent PNG |

There is no backend, no database, no authentication, and no user roles. All files stay in the browser. Nothing is persisted between reloads.

## Runtime and rendering

| Concern | Choice | Where |
| --- | --- | --- |
| Framework | Angular 22, standalone components, zoneless change detection | `src/app/app.config.ts` |
| Change detection | `OnPush` on every component | each `*.component.ts` / `*.page.ts` |
| UI state | `signal`, `computed`, `effect`, `input()`, `output()` | pages and components |
| Routing | Lazy `loadComponent` per studio; `**` redirects to `/` | `src/app/app.routes.ts` |
| SSR | `@angular/ssr` with Express. Home is `Prerender`; studios are `Client` | `src/app/app.routes.server.ts`, `src/server.ts` |
| 3D | `three@0.170` loaded only inside the `/forge` lazy chunk | `core/services/forge/*` |
| Media | Hand-written WebM recorder (`MediaRecorder`) and two GIF encoders | `core/services/media/*` |
| Tests | Vitest via `ng test` (2 spec files, 8 tests) | `app.spec.ts`, `tournament.engine.spec.ts` |

Production build (`npm run build`): initial bundle ≈ 296 kB raw / 82 kB transfer; the forge chunk ≈ 523 kB raw / 111 kB transfer (almost all Three.js); codex ≈ 34 kB; overlay ≈ 19 kB; home ≈ 2 kB.

## Folder organisation

The project follows a **layer-first** layout (`core` / `shared` / `pages`), as the original guidelines require.

```text
src/app/
  app.ts | app.html | app.config.ts | app.routes.ts | app.routes.server.ts
  core/
    interfaces/   every interface and type alias in the app (10 files)
    data/         constant presets: navigation, studios, forge, tournament, overlay
    services/
      download.service.ts   the only @Injectable (providedIn: 'root')
      utils/                easing.ts, dom-value.ts (slugify, input readers, reduced motion)
      media/                webm-recorder.ts, median-gif.encoder.ts, palette-gif.encoder.ts
      forge/                forge-scene (orchestrator), -emblem, -particles, -animation, -composite, -shaders
      tournament/           tournament.engine (domain rules), codex-timeline, codex-scenes,
                            codex-player (orchestrator), parchment-bracket, parchment-primitives
      overlay/              overlay-renderer, overlay-arcade, overlay-manuscript, overlay-draw
  shared/components/      header, footer, sidebar, panel-card, studio-card
  pages/
    home/                 home.page
    forge/                forge.page + components/forge-controls, forge-stage
    codex/                codex.page + components/codex-controls, codex-stage
    overlay/              overlay.page + components/overlay-controls, overlay-stage
```

### What each layer actually holds

- **`core/interfaces`** — all contracts. Domain types (`Tournament`, `ForgeProject`, `OverlayState`), view snapshots (`ForgePlaybackSnapshot`, `CodexPlaybackSnapshot`), renderer contracts (`ForgeAnimationTarget`, `BracketSlot`), and option lists for selects. No interface is declared outside this folder.
- **`core/data`** — literal presets and palettes, including hex values duplicated from CSS for canvas painting.
- **`core/services`** — everything that is not a template. In practice it mixes four kinds of code:
  1. **Domain rules**: `tournament.engine.ts` (bracket generation, winner propagation, JSON validation).
  2. **Application orchestration**: `ForgeScene` and `CodexPlayer` (playback clock, export workflow, lifecycle).
  3. **Rendering adapters**: Three.js scene parts, Canvas 2D painters for parchment and HUDs.
  4. **Infrastructure**: `MediaRecorder` wrapper, GIF encoders, `DownloadService`.
- **`shared/components`** — five presentational shells. They use `display: contents` so the semantic element (`header`, `aside`, `section`, `a`) is the flex/grid item. They hold no domain logic.
- **`pages`** — one folder per route. Each studio page is a coordinator: it owns the state `signal`, creates the orchestrator with `new`, and passes snapshots down to a `*-controls` component (left sidebar) and a `*-stage` component (canvas and transport).

## Bounded contexts (implicit)

The code has three clear bounded contexts plus a shared media kernel. They are not modelled as explicit modules; they are spread across `core/interfaces`, `core/data`, `core/services/<context>`, and `pages/<context>`.

| Context | Aggregate / main model | Domain logic | Orchestrator | UI |
| --- | --- | --- | --- | --- |
| Emblem animation (Forge) | `ForgeProject` | `forge-animation.ts` (template timelines) | `ForgeScene` | `pages/forge` |
| Tournament (Codex) | `Tournament` → `TournamentRound` → `TournamentMatch` | `tournament.engine.ts`, `codex-timeline.ts` | `CodexPlayer` | `pages/codex` |
| Scoreboard (Overlay) | `OverlayState` | inline in `overlay-controls.component.ts` (`setPoints`, `swap`, `chooseStyle`) | `OverlayRenderer` | `pages/overlay` |
| Media export (shared kernel) | `SteppedWebmRequest`, `RealtimeWebmRequest`, `MedianGifRequest`, `PaletteGifRequest` | encoders | — | — |

Observations that matter for the roadmap:

- The tournament **aggregate is the JSON transport contract**. `Tournament` uses Spanish wire names (`titulo`, `rondas`, `combates`, `izquierda`, `derecha`, `ganador`) and is mutable. Participants are plain strings, so identity is the display name.
- `TournamentMatch.ganador` is a loose `string` that may hold a side (`'izquierda' | 'derecha'`) or a participant name; `resolveMatchWinnerSide` interprets both.
- `OverlayState` mixes scoreboard facts (names, points, health) with view preferences (`backdrop`, `controlsHidden`).
- `ForgeScene` and `CodexPlayer` each re-implement a playback clock (`time`, `playing`, `exporting`, `raf`, `publish`).

## Data flow

```text
user input ─▶ *-controls (output: full next state) ─▶ page signal.set()
                                                     │
                                  effect() / method call
                                                     ▼
                           orchestrator (ForgeScene | CodexPlayer | OverlayRenderer)
                                                     │ draws to <canvas>
                                                     ▼
                           onPlayback(snapshot) ─▶ page playback signal ─▶ *-stage
```

- Controls emit the **whole next object** built from their current `input()` value (`forge-controls.component.ts:47-49`, `overlay-controls.component.ts:24-26`). Two events in the same tick can therefore overwrite each other.
- Orchestrators are plain classes created with `new` inside `afterNextRender` (`forge.page.ts:81`, `codex.page.ts:119`). They are not injectable and are disposed through `DestroyRef`.
- Exports return a `Blob`; the page calls `DownloadService.save()`.

## Typing posture

- `tsconfig.json`: `strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `strictInjectionParameters`, `strictInputAccessModifiers`.
- **Missing**: `strictTemplates` (and `typeCheckHostBindings`) in `angularCompilerOptions`, so template bindings are checked only in basic mode.
- No `any`. Seven unchecked `as` casts convert `<select>` values to unions (`forge-controls.component.ts:67-85`, `overlay-controls.component.ts:36-42`). Three `as Record<string, unknown>` casts exist in the JSON validator, which is the right place for narrowing.
- Public methods mostly declare return types; component helper methods do.
- Immutability is mixed. Forge and Overlay models are `readonly`; tournament models are mutable and the engine mutates `structuredClone` copies.
- `@types/three@0.187` describes a newer API than the installed `three@0.170` runtime.

## Cross-cutting concerns

| Concern | Current state |
| --- | --- |
| Error handling | `try/catch` around exports and JSON; messages come from `Error.message` (some are browser English). `ForgeScene.loadFile` is uncaught. |
| Feedback | Three different mechanisms: `playback.message` (forge), `status` + `playback.message` (codex), `notice` (overlay). |
| Persistence | None. Reload or route change resets every studio. |
| Accessibility | Skip link, `:focus-visible` ring, `aria-live` status lines, `aria-pressed` on forge templates only. |
| i18n | Spanish strings are hard-coded in templates and services. |
| Security | Static client app. No CSP or security headers in `server.ts`. Google Fonts loaded from a third-party origin. |
| Tooling | Prettier config; no ESLint, no CI workflow, no coverage provider, no e2e tests. |

## Performance decisions worth keeping

- Three.js isolated in the forge lazy chunk; studios client-rendered; home prerendered.
- Playback signals throttled to ~30 Hz while WebGL renders every animation frame.
- Emblem rebuild debounced 120 ms; parchment texture and overlay noise cached and deterministic.
- Codex GIF quantisation through a 32³ lookup table.
- Global CSS with component styles limited to `:host` rules (all component CSS < 0.2 kB).
