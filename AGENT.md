# Coding Agent Guide

This file defines the working contract for automated coding agents and future
contributors modifying AmazeING.

## Product invariant

AmazeING is a **memory game**, not a trial-and-error maze solver. Every change
must preserve the sequence:

`generate → memorize → transition → navigate without the full map → score`

Do not expose the complete maze during gameplay, add unavoidable randomness
after the memory phase, or introduce mechanics that make the memorized route
incorrect.

## Repository priorities

When requirements compete, use this order:

1. Solvable and fair game logic
2. Input reliability
3. Clear state transitions
4. Accessibility
5. Performance
6. Visual polish
7. Extensibility

## Architecture

| Surface | Responsibility |
| --- | --- |
| `lib/maze.ts` | Pure maze data, generation, distances, and movement helpers |
| `lib/game-content.ts` | Character roster, unlock milestones, and biome cycle |
| `components/game/MazeCanvases.tsx` | Full-map memory-phase presentation |
| `components/game/MazeWorld3D.tsx` | Three.js biomes, characters, camera, and gameplay presentation |
| `components/game/VirtualJoystick.tsx` | Touch/click directional input |
| `app/page.tsx` | Screens, run state, persistence, scoring, audio, orchestration |
| `app/globals.css` | Design tokens, layout, motion, and responsive behavior |
| `tests/` | Generator invariants and deployable shell checks |

Keep maze rules out of rendering code. Keep rendering code from mutating maze
data. Keep local-storage parsing and browser APIs inside client-side lifecycle
code.

## Required invariants

### Maze

- The maze must remain a connected spanning tree.
- Open walls must be symmetrical between adjacent cells.
- Supported sizes are `8`, `12`, and `20`.
- `distances[y][x]` must contain the shortest cell distance to the exit.
- Entrance and exit must remain reachable.

### Run state

- Only `play` accepts movement.
- A wall collision must not increment steps.
- A successful move increments steps exactly once.
- A wrong turn is counted only on first entry to an unvisited cell whose exit
  distance is greater than the current cell's.
- Victory must be triggered once, after entering the exit cell.
- Paused time must not be included in elapsed time.

### Persistence

- The app must remain playable if storage is blocked or corrupt.
- Storage keys must be versioned.
- Changes to stored shapes require migration or a new key version.
- Never store secrets, identifiers, or sensitive personal information.

## Development commands

```bash
npm install
npm run dev
npm test
npx tsc --noEmit
```

Before committing a behavior change:

1. Run `npm test`.
2. Run `npx tsc --noEmit`.
3. Confirm no generated build artifacts are staged.
4. Update `CHANGELOG.md` for user-visible changes.
5. Update `PRD.md` or `WORK_LOGIC.md` when behavior or data flow changes.

## Coding rules

- Use TypeScript with explicit domain types.
- Prefer pure functions for maze and scoring logic.
- Use descriptive names; avoid single-letter state outside local math.
- Avoid adding dependencies for behavior that can be implemented clearly with
  platform APIs.
- Do not add a backend to solve a device-local requirement.
- Keep comments for non-obvious intent, not line-by-line narration.
- Preserve touch and keyboard parity.
- Provide accessible labels for canvas and icon-only controls.
- Respect `prefers-reduced-motion`.
- Keep the WebGL device pixel ratio capped unless measurements justify a
  change.
- Preserve instanced wall and biome geometry for large `20×20` mazes.
- Dispose WebGL geometries, materials, observers, frames, and the renderer when
  the world unmounts.

## UI rules

- Preserve the deep-green, mint, amber, and warm-cream palette unless the
  product direction explicitly changes.
- Maintain one obvious primary action per screen.
- Avoid dashboard-style clutter inside the game.
- Do not display the complete maze, a minimap, breadcrumbs, or the solution
  during `play`.
- Use motion to clarify a phase change; motion must never delay input longer
  than the designed transition.
- Validate narrow portrait and short landscape layouts after structural UI
  changes.

## Testing rules

Generator tests must continue to verify:

- all cells are reachable;
- shared walls agree;
- a size `N` maze has `N² - 1` open cell-to-cell edges;
- start-to-exit distance is positive.

Add focused tests for new pure logic. Do not replace invariant tests with
snapshot-only coverage.

## Security rules

- Never commit credentials, deployment tokens, `.env` files, or user data.
- Do not transmit local statistics to a remote service without an explicit
  product and privacy change.
- Treat imported maze seeds, challenge links, and replay data as untrusted if
  those features are added.
- Review [SECURITY.md](./SECURITY.md) before adding persistence, authentication,
  networking, user-generated content, or third-party scripts.

## Deployment

The application uses the `vinext` build and Cloudflare-compatible worker entry
already present in the repository. Preserve `.openai/hosting.json` and the
Sites Vite plugin when deploying through Sites.

The deployment sequence is:

1. Validate and build.
2. Commit the exact source state.
3. Push that commit.
4. Package the matching `dist/` output.
5. Save and deploy that version.

Never deploy a build produced from a different commit than the published
source.

## Documentation ownership

- `README.md`: current repository overview and setup
- `PRD.md`: product intent and acceptance criteria
- `AGENT.md`: implementation constraints
- `SECURITY.md`: security posture and reporting
- `CHANGELOG.md`: user-visible release history
- `WORK_LOGIC.md`: authoritative runtime and algorithm description

Documentation must describe shipped behavior, not planned behavior presented as
complete.
