# Work Logic

This document is the authoritative technical description of the AmazeING MVP
runtime. It explains how user actions, game state, maze data, scoring,
persistence, rendering, and audio fit together.

## 1. Runtime architecture

```mermaid
flowchart TB
    UI["app/page.tsx<br/>screens and run orchestration"]
    GEN["lib/maze.ts<br/>maze domain logic"]
    MAP["MemoryMazeCanvas<br/>full-map renderer"]
    WORLD["MazeWorldCanvas<br/>local isometric renderer"]
    TOUCH["VirtualJoystick<br/>touch direction source"]
    KEYS["Keyboard listener<br/>desktop direction source"]
    STORE["localStorage<br/>settings and statistics"]
    AUDIO["Web Audio API<br/>ambient and cues"]

    UI --> GEN
    UI --> MAP
    UI --> WORLD
    TOUCH --> UI
    KEYS --> UI
    UI <--> STORE
    UI --> AUDIO
```

The maze module is pure and does not depend on React, browser APIs, rendering,
or persistence. Canvas components receive immutable maze and player data and
render it. The page component owns the state machine and all side effects.

## 2. Screen state

The top-level `screen` value selects one application surface:

| Screen | Purpose |
| --- | --- |
| `menu` | Difficulty selection and main navigation |
| `game` | Memory, transition, play, pause, and victory phases |
| `settings` | Local audio, input, graphics, and reset controls |
| `statistics` | Aggregated local progress |
| `exit` | Web-appropriate end-of-session state |

Only `game` has a nested run phase.

## 3. Run phase state machine

```mermaid
stateDiagram-v2
    [*] --> memory: Start game
    memory --> transition: Countdown reaches zero
    memory --> transition: Player selects "I'm ready"
    transition --> play: 1.45 second camera transition
    play --> paused: Pause or Escape
    paused --> play: Resume or Escape
    paused --> memory: Restart maze
    play --> victory: Player enters exit cell
    victory --> memory: Next maze
    victory --> memory: Play again
    victory --> [*]: Main menu
```

### `memory`

- The complete maze is visible.
- `memoryLeft` decreases every `100 ms`.
- A tone plays when the displayed integer countdown changes.
- Selecting **I'm ready** preserves remaining time in `memoryBonus`.
- Reaching zero automatically starts the transition.

### `transition`

- The memory map visually scales, tilts, blurs, and fades.
- Movement is disabled.
- After `1.45 seconds`, `playStartedAt` is set and phase becomes `play`.

### `play`

- The full map is removed.
- The clock derives from `Date.now() - playStartedAt`.
- Keyboard and virtual joystick input call the same movement function.
- Only a local radius is rendered around the player.

### `paused`

- Movement and the play timer interval stop.
- Resume reconstructs `playStartedAt` as:

```text
Date.now() - elapsedSeconds × 1000
```

This excludes paused time without maintaining a separate pause accumulator.

### `victory`

- Movement stops.
- Final elapsed time and score are frozen.
- Statistics update once.
- A three-note victory cue plays.

## 4. Maze data model

```ts
type Maze = {
  cells: Cell[][];
  distances: number[][];
  exit: Point;
  size: number;
  solutionLength: number;
  start: Point;
};

type Cell = {
  x: number;
  y: number;
  walls: {
    north: boolean;
    east: boolean;
    south: boolean;
    west: boolean;
  };
};
```

Coordinates use `x` from left to right and `y` from top to bottom. The entrance
is at `(0, size - 1)` and the exit is at `(size - 1, 0)`.

## 5. Perfect-maze generation

The generator uses randomized depth-first search with recursive-backtracking
behavior implemented iteratively with a stack.

### Generation algorithm

1. Create an `N×N` grid with all four walls closed.
2. Mark the entrance as visited and push it onto a stack.
3. Read the cell at the top of the stack.
4. Collect its in-bounds, unvisited cardinal neighbors.
5. If none exist, pop the cell and continue.
6. Otherwise, choose a random neighbor.
7. Remove the current cell's wall toward that neighbor.
8. Remove the neighbor's opposite wall.
9. Mark the neighbor visited and push it.
10. Continue until the stack is empty.

This produces a connected spanning tree. For `N²` cells, the result has exactly
`N² - 1` open cell-to-cell edges. A tree has one and only one simple path
between any pair of cells, which satisfies the product's unique-solution
requirement.

### Distance preprocessing

After generation, breadth-first search starts at the exit and records the
shortest number of cell moves to the exit for every cell:

```text
distances[exit.y][exit.x] = 0
```

Because the maze is a tree, this shortest route is also the only route.

The entrance's distance becomes `solutionLength`.

## 6. Movement

All inputs resolve to one of four directions:

```text
north = ( 0, -1)
east  = (+1,  0)
south = ( 0, +1)
west  = (-1,  0)
```

### Movement pipeline

```mermaid
flowchart TD
    INPUT["Keyboard or joystick direction"] --> PHASE{"Phase is play?"}
    PHASE -- No --> STOP["Ignore input"]
    PHASE -- Yes --> LOCK{"Movement delay passed?"}
    LOCK -- No --> STOP
    LOCK -- Yes --> WALL{"Wall blocks direction?"}
    WALL -- Yes --> BUMP["Visual bump + low tone"]
    WALL -- No --> MOVE["Calculate next cell"]
    MOVE --> METRICS["Update steps, visited set, wrong turns"]
    METRICS --> PLAYER["Set player target"]
    PLAYER --> EXIT{"At exit?"}
    EXIT -- No --> DONE["Continue run"]
    EXIT -- Yes --> WIN["Freeze time and score run"]
```

The movement delay is:

```text
175 - sensitivity × 0.85 milliseconds
```

The sensitivity range is `10–100`, producing a bounded input-repeat interval.

### Visual interpolation

Logical movement changes the player cell immediately. The world canvas keeps a
separate visual point and moves it toward the logical target each animation
frame:

```text
visual += (target - visual) × 0.16
```

Collision and victory remain grid-exact while the presentation feels smooth.

## 7. Wrong-turn logic

A wrong turn is counted when all conditions are true:

1. The move is valid.
2. The destination cell has not been visited during this run.
3. The destination's exit distance is greater than the current cell's exit
   distance.

```text
isNewWrongTurn =
  destination not in visited
  AND distance(destination) > distance(current)
```

This model:

- recognizes movement away from the exit;
- avoids punishing a player repeatedly for the same branch;
- does not count wall collisions;
- does not count necessary movement toward the exit.

## 8. Progress

The HUD progress percentage is derived from remaining exit distance:

```text
progress =
  clamp(
    (solutionLength - currentDistance) / solutionLength,
    0,
    1
  ) × 100
```

Progress can decrease when the player takes a wrong branch, which accurately
reflects movement away from the exit without exposing the map.

## 9. Scoring

### Components

```text
efficiency = min(1, solutionLength / completedSteps)

targetTime = solutionLength × 1.15 + 12

speed = min(1, targetTime / max(1, solveTime))

memory =
  min(1, unusedMemorySeconds / max(1, configuredMemorySeconds))
```

### Final formula

```text
rawScore =
  1000 × (
    efficiency × 0.46 +
    speed × 0.44 +
    memory × 0.10
  ) -
  wrongTurns × 18

finalScore = max(100, round(rawScore))
```

### Grade

```text
score >= 850  →  ★★★
score >= 650  →  ★★
otherwise     →  ★
```

The score prioritizes route recall and completion speed while allowing an
optional reward for ending the study phase early.

## 10. Statistics

The stored statistics shape is:

```ts
type GameStats = {
  bestScore: number;
  currentStreak: number;
  fastest: number;
  gamesPlayed: number;
  level: number;
  longestStreak: number;
  totalSolveTime: number;
  totalSteps: number;
  wins: number;
};
```

### Update timing

- `gamesPlayed` increments when a maze run starts.
- `wins`, solve time, completed steps, score, streak, and level update only on
  victory.
- `winRate = wins / gamesPlayed`.
- `averageSolveTime = totalSolveTime / wins`.
- `fastest = min(previousFastest, currentSolveTime)`, with zero treated as
  unset.

Abandoned runs reduce win rate but do not add completed-run time or steps.

## 11. Settings

```ts
type GameSettings = {
  graphics: "high" | "low";
  music: boolean;
  sensitivity: number;
  sound: boolean;
};
```

- High graphics renders a larger local radius than Low.
- Sensitivity changes the movement-repeat delay.
- Music controls the ambient oscillator gain.
- Sound controls one-shot effects.

## 12. Local persistence

On initial client mount:

1. Read both versioned storage keys.
2. Parse saved JSON.
3. Merge saved values over safe defaults.
4. Continue with defaults if access or parsing fails.
5. Mark hydration complete.

After hydration, settings and statistics are serialized whenever they change.

```text
amazeing-settings-v1
amazeing-stats-v1
```

Reset progress replaces statistics with defaults. It does not change
preferences.

## 13. Rendering

### Memory canvas

- Fits the maze into the available canvas rectangle.
- Draws alternating subtle cell surfaces.
- Draws each cell's four walls.
- Adds glowing entrance and exit markers.
- Caps device pixel ratio at `2`.

### World canvas

- Keeps the player near screen center.
- Projects local `(x, y)` offsets into isometric screen coordinates.
- Draws floor diamonds in depth order.
- Extrudes visible walls with top and side faces.
- Fades geometry near the view-radius boundary.
- Draws the exit only when it falls within the local view.
- Draws a glowing player orb and vignette.
- Low graphics uses a smaller draw radius.

The complete maze data exists in memory, but only the local radius is rendered
during play.

## 14. Audio

Audio is created through the Web Audio API after user interaction.

- Ambient music: a very low-volume sine oscillator
- Countdown: short high-frequency ticks
- Movement: alternating quiet footstep-like tones
- Wall contact: short low-frequency cue
- Transition: soft confirmation tone
- Victory: delayed ascending three-note chord

Gain ramps prevent clicks and keep all sounds restrained.

## 15. Responsive behavior

- Desktop uses a two-column menu and keyboard hints.
- Tablet collapses the menu to one column.
- Touch or narrow layouts display the joystick.
- Portrait memory view stacks copy above the maze.
- Short landscape layouts reduce vertical spacing and control size.
- The game uses `100svh` to account for mobile browser chrome.
- Reduced-motion preference collapses animation and transition durations.

## 16. Validation

### Maze invariant test

For multiple generated mazes at each supported size, tests assert:

- every cell has a non-negative exit distance;
- east/west and north/south walls are symmetrical;
- open edge count equals `N² - 1`;
- entrance-to-exit solution length is positive.

### Rendered shell test

The production worker is loaded and requested as HTML. The test checks:

- HTTP success;
- HTML content type;
- product metadata and key menu copy;
- absence of starter-preview artifacts.

### Release gate

```bash
npm test
npx tsc --noEmit
```

Both must pass before a release source commit is packaged or deployed.
