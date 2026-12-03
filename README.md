# EmblemForge

EmblemForge is a browser studio for tournament graphics. It brings three tools that used to live apart into one Angular application: a 3D emblem forge, an animated parchment bracket, and a fight HUD for OBS.

Everything runs locally in the browser. Uploaded shields, brackets, and exports never leave the machine.

Author: [HugoFernandoColmenares](https://github.com/HugoFernandoColmenares)

License: [MIT](LICENSE)

## Studios

| Route | Studio | What it does |
| --- | --- | --- |
| `/forge` | Forja 3D | Extrudes a PNG emblem, animates it (impact, orbit, forge, portal, or charge), and exports WebM or GIF. |
| `/codex` | Codex Duelli | Builds a single-elimination bracket, assigns winners, plays the parchment sequence, and exports WebM, GIF, or JSON. |
| `/overlay` | Fight HUD | Composes an arcade or manuscript scoreboard and downloads a transparent PNG. |

## Screenshots

### Home

![EmblemForge home, with the three studio cards](docs/screenshots/home.png)

### Forja 3D

![3D wolf shield over a cracked obsidian floor, with the title Torneo de Armas Libre](docs/screenshots/forge.png)

### Codex Duelli

![Parchment bracket for Torneo de la Espada Larga](docs/screenshots/codex.png)

### Fight HUD

Arcade scoreboard:

![Arcade HUD for RYU versus KYO KUSANAGI](docs/screenshots/overlay.png)

Manuscript scoreboard:

![Manuscript HUD with the round label Assault I](docs/screenshots/overlay-manuscript.png)

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Scripts

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

```bash
npm run build
npm test
```

`npm run build` writes the production app to `dist/EmblemForge`. The home page is prerendered. The three studios render in the browser only, because they depend on canvas, WebGL, and `MediaRecorder`. Three.js is loaded only when Forja 3D opens.

`npm test` runs the Vitest suite (brand shell and the tournament engine).

## Project layout

- `src/app/core` — interfaces, data, and shared services (media export, tournament engine, 3D forge, overlay drawing)
- `src/app/shared` — header, footer, sidebar, and reusable panels
- `src/app/pages` — home, forge, codex, and overlay

UI state uses Angular signals. Components are standalone and use `OnPush`. Interfaces live only in `core/interfaces`.

## Documentation

As-built descriptions, the 2026-12-03 audit, and the phased improvement plan (documentation only; the plan is not implemented):

- [Architecture (as built)](docs/files/architecture.md)
- [Design (as built)](docs/files/design.md)
- [Audit](docs/files/audit.md)
- [Improvement plan](docs/files/improvement-plan.md)
- [Architecture guidelines](docs/files/architecture_guidelines.md) (project rules)
- [Design guidelines](docs/files/design_guidelines.md) (project rules)

Audit screenshots live in [`docs/screenshots`](docs/screenshots).
