# AmazeING

**AmazeING** is a responsive spatial-memory maze adventure. Instead of solving
a maze through trial and error, the player studies a complete map for a few
seconds and then leads a collectible explorer through a living 3D world from
memory.

[Play the private production build](https://amazeing-memory-maze.isaayo15.chatgpt.site)

## MVP status

Version `0.2.0` is a complete playable web MVP with:

- Procedurally generated perfect mazes with exactly one route between any two
  cells
- Easy (`8×8`), Medium (`12×12`), and Hard (`20×20`) difficulties
- A timed memory phase with an optional early-start bonus
- A cinematic map-to-gameplay transition
- A true 3D third-person camera following the selected explorer from inside the
  maze
- Six collectible characters with milestone-based unlocks and local selection
- Rotating Forest, Ember, and Frost worlds with distinct geometry, lighting,
  fog, materials, portals, and particles
- WASD, arrow-key, and touch joystick controls
- Step, wrong-turn, time, efficiency, and memory-bonus scoring
- One-to-three-star performance grades
- Local statistics, settings, level progression, and reset controls
- Generative ambient audio and interaction sounds
- Responsive portrait and landscape layouts
- Accessible labels, keyboard focus states, and reduced-motion support

## Product loop

```mermaid
flowchart LR
    A["Generate a perfect maze"] --> B["Memorize the full map"]
    B --> C["Cinematic transition"]
    C --> D["Navigate from memory"]
    D --> E["Reach the exit"]
    E --> F["Score and statistics"]
    F --> A
```

## Controls

| Platform | Input | Action |
| --- | --- | --- |
| Desktop | `W` or `↑` | Move north |
| Desktop | `D` or `→` | Move east |
| Desktop | `S` or `↓` | Move south |
| Desktop | `A` or `←` | Move west |
| Desktop | `Esc` | Pause or resume |
| Touch | Virtual joystick | Move in the selected direction |

Movement is world-relative and collision-safe. Pressing toward a wall produces
feedback without increasing the step count.

## Project structure

```text
app/
  globals.css            Product-wide visual system and responsive layouts
  layout.tsx             Metadata, fonts, and root HTML layout
  page.tsx               Application shell, screens, state, scoring, and audio
components/game/
  MazeCanvases.tsx       Full-map memory-phase canvas renderer
  MazeWorld3D.tsx        Three.js world, biome, avatar, and camera renderer
  VirtualJoystick.tsx    Touch and click movement control
lib/
  game-content.ts        Character roster, unlocks, and biome rotation
  maze.ts                Perfect-maze generation and movement primitives
tests/
  maze.test.mjs          Generator connectivity and uniqueness checks
  rendered-html.test.mjs Production shell rendering check
worker/
  index.ts               Cloudflare-compatible application entry point
.openai/
  hosting.json           Sites project metadata
```

The product requirements are in [PRD.md](./PRD.md), implementation rules for
future coding agents are in [AGENT.md](./AGENT.md), and the complete runtime
flow is in [WORK_LOGIC.md](./WORK_LOGIC.md).

## Local development

### Requirements

- Node.js `22.13.0` or newer
- npm

### Start the app

```bash
npm install
npm run dev
```

The local development server normally starts at `http://localhost:3000`.

### Validate a change

```bash
npm test
npx tsc --noEmit
```

`npm test` creates a production build, verifies the rendered game shell, and
generates multiple mazes at every supported size to check connectivity, wall
symmetry, and the perfect-maze edge invariant.

## Persistence and privacy

AmazeING has no login, backend, analytics, advertising, or remote gameplay
database. Preferences and gameplay statistics are stored only in browser
`localStorage` under versioned keys:

- `amazeing-settings-v1`
- `amazeing-stats-v1`

Clearing browser storage or using **Settings → Reset progress** removes this
local data.

## Documentation

- [PRD.md](./PRD.md) — product requirements and acceptance criteria
- [AGENT.md](./AGENT.md) — repository rules for coding agents
- [SECURITY.md](./SECURITY.md) — security model and reporting policy
- [CHANGELOG.md](./CHANGELOG.md) — release history
- [WORK_LOGIC.md](./WORK_LOGIC.md) — game state, algorithms, scoring, and data
  flow

## License

No license has been granted yet. All rights are reserved by the repository
owner until a license file is added.
