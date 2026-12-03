# EmblemForge — Design system (as built)

This document records the visual system that ships today. The Spanish rules that produced it are in [design_guidelines.md](design_guidelines.md). The critique of this system and the proposed art direction are in [audit.md](audit.md#design-taste) and [improvement-plan.md](improvement-plan.md#phase-3--design-refresh).

## Surfaces and mode

All four routes are **Operate** surfaces (tools where the user completes a task). The home page acts as a launcher, not a marketing page. The studios share one layout:

- **Desktop (≥ 64rem):** fixed header, a 23rem left **sidebar** of stacked control panels, a right **stage** with the canvas and a transport bar, and a footer.
- **Mobile (< 64rem):** the stage sits on top (flex 1.6) and the sidebar scrolls below it (flex 1). The document never scrolls. `html`, `body`, and `.app-frame` use `overflow: hidden`.

Screenshots: [home](../screenshots/audit-desktop-home.png), [forge](../screenshots/forge.png), [codex](../screenshots/codex.png), [overlay](../screenshots/overlay.png), [mobile forge](../screenshots/audit-mobile-forge.png).

## Tokens (`src/styles.css:1-31`)

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#0b0c10` | Page and input background |
| `--color-surface` | `#14161e` | Header, footer, sidebar |
| `--color-surface-raised` | `#1c1f2b` | Panels and studio cards |
| `--color-border` | `#2a2f42` | All 1px borders |
| `--color-text` | `#f3f4f6` | Body text (Tailwind gray-100) |
| `--color-muted` | `#9ca3af` | Hints, meta, lede (Tailwind gray-400) |
| `--color-accent` | `#f59e0b` | Primary actions, active states, kickers (Tailwind amber-500) |
| `--color-accent-strong` | `#d97706` | Primary gradient end (Tailwind amber-600) |
| `--color-danger` | `#ef4444` | GIF button, errors (Tailwind red-500) |
| `--color-gold` | `#e8bc62` | Codex WebM button, link hover |
| `--color-crimson`, `--color-vellum`, `--color-ink` | `#b93428`, `#f1e3c4`, `#241811` | Declared for the parchment world; unused by the UI chrome |
| `--space-2xs … --space-2xl` | 0.25 → 3rem | All gaps and paddings |
| `--radius-sm`, `--radius-md` | 0.375rem, 0.625rem | Controls, panels |
| `--header-h`, `--sidebar-w` | 3.625rem, 23rem | Shell metrics |

Hard-coded colours outside tokens remain in `styles.css` (for example `#b91c1c`, `#c89333`, `#fca5a5`, the timeline segment colours `#fecaca` / `#fde68a` / `#bfdbfe`, backdrop swatches). Canvas palettes live in `core/data/*.data.ts`.

## Typography

| Role | Family | Where |
| --- | --- | --- |
| Display (brand, h1, panel titles, kickers) | Cinzel 600–900 | `--font-display` |
| UI text | Montserrat 600–800 | `--font-ui` |
| Code / JSON / readouts | `ui-monospace`, Cascadia Code | `--font-mono` |
| Canvas only | EB Garamond, IM Fell English (parchment); Bebas Neue, Russo One (HUD and forge titles) | `index.html:14` |

All six Google Fonts families load on every route from `fonts.googleapis.com` with `display=swap`. Sizes are `rem`; the hero uses `clamp(2rem, 4vw, 3.25rem)`.

## Layout rules in force

- No sibling margins. A global reset sets `margin: 0`, and spacing comes from `gap` on flex or grid parents.
- Utility classes (`.stack`, `.stack-xs`, `.row`, `.row-between`, `.grid-2`, `.grid-3`, `.choice-grid`) carry most layout; component CSS files only set `:host` display.
- Mobile-first. Breakpoints are `20rem` (two-column control grids) and `64rem` (sidebar beside stage, three studio cards in a row).
- Shared shells use `display: contents` so the semantic element participates in the parent layout.

## Components

| Pattern | Classes | Notes |
| --- | --- | --- |
| Buttons | `.btn` + `.btn-primary` (amber gradient), `.btn-secondary` / `.btn-ghost` (identical dark outline), `.btn-fire` (red gradient), `.btn-gold` (gold gradient) | Minimum height 2.75rem; selection shown with `.is-active` border only |
| Choice tiles | `.choice`, `.choice-wide`, `.is-active` | Forge templates and overlay style |
| Inputs | `.control`, `.textarea`, `.range` | `:focus` replaces the outline with a 1px accent border |
| Upload | `.dropzone` + hidden `.sr-only` input | Dashed border; drag state `.is-dragover` |
| Panels | `app-panel-card` → `section.panel` + `.panel-title` | Numbered titles: "1. Escudo" (forge), "I. Participantes" (codex), unnumbered "Estilo" (overlay) |
| Stage | `.canvas-frame`, `.timeline`, `.tracks`, `.playhead`, `.progress` | Canvas uses `object-fit: contain` |
| Overlay backdrops | `.backdrop-checker | -dark | -parchment | -chroma | -clear` | Preview only; export is always transparent |
| Status | `.status`, `.status.is-error` | `aria-live="polite"` |

## Motion

- UI chrome has almost no motion: colour changes on hover only.
- All motion lives in the canvases: Three.js templates, particle bursts, parchment clashes, HUD redraws.
- `prefers-reduced-motion` sets every CSS animation and transition to `0.01ms` and starts the forge paused.

## Iconography and imagery

There are no icons and no raster images in the UI chrome. The only imagery is what the canvases draw: the procedural wolf shield, the parchment bracket, and the HUD. The home page shows no preview of any studio output.
