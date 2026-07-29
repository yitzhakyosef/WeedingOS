# Product Requirements Document

## 1. Product summary

| Field | Definition |
| --- | --- |
| Product | AmazeING |
| Version | MVP `0.2.0` |
| Platform | Responsive web app |
| Genre | Spatial-memory puzzle |
| Primary interaction | Memorize a maze, then navigate it without the full map |
| Data model | Device-local only |
| Audience | Casual puzzle players, students, lecturers, investors, early testers |

AmazeING reframes the familiar maze as a memory challenge. The full route is
available only during a short study period. When play begins, the complete map
is removed and the player must rely on their spatial memory.

## 2. Product vision

Create a polished, immediately understandable memory game that feels calm,
premium, fair, and replayable. A first-time player should understand the
objective without a tutorial wall, while repeat players should find meaningful
challenge through larger procedural mazes and shorter study periods.

### Design principles

1. **Memory over guessing** — the full map is always shown before navigation.
2. **Fair challenge** — every maze is solvable and has one unique path between
   any pair of cells.
3. **Low friction** — no account, installation, onboarding form, or backend is
   required.
4. **Quiet clarity** — hierarchy, motion, audio, and feedback remain restrained.
5. **Earned difficulty** — complexity grows through maze size, route length,
   intersections, and memory pressure rather than surprise mechanics.

## 3. Goals and non-goals

### MVP goals

- Deliver the complete study-to-navigation-to-victory loop.
- Generate replayable mazes without impossible layouts.
- Support keyboard and touch play.
- Store preferences and progress locally.
- Present a credible commercial-quality visual and interaction direction.
- Maintain smooth performance on contemporary desktop and mobile browsers.

### MVP non-goals

- User accounts or cloud save
- Multiplayer or friend challenges
- Global leaderboards
- Monetization, subscriptions, or advertising
- Analytics or behavioral tracking
- Daily challenges
- Skins, achievements, power-ups, or seasonal content
- A custom maze editor

These capabilities may be considered after the core retention and difficulty
curve have been validated.

## 4. Target users

### Casual puzzle player

Wants a short, calming challenge that can be understood in seconds and played
in a browser without commitment.

### Mastery-oriented player

Wants increasingly difficult mazes, measurable improvement, cleaner runs, and a
high score to beat.

### Lecturer or evaluator

Wants a polished, coherent demonstration of procedural generation, game state,
interaction design, local persistence, and responsive web engineering.

## 5. Core user journey

1. The player arrives at the main menu.
2. The player chooses Easy, Medium, or Hard.
3. The app generates a new perfect maze.
4. The full map, entrance, exit, and countdown appear.
5. The player studies the route or chooses **I'm ready** early.
6. The map zooms away and the local gameplay view appears.
7. The player navigates with keyboard or touch controls.
8. The HUD reports time, steps, wrong turns, level, attempts, and progress.
9. Reaching the exit stops the run and calculates a score.
10. The victory screen shows stars, score, run metrics, and next actions.
11. Statistics and level progress are stored locally.

## 6. Functional requirements

### 6.1 Main menu

- Show the AmazeING identity and product proposition.
- Offer Play, Statistics, Settings, and Exit.
- Let the player select a difficulty before starting.
- Show current level and best score when available.
- Show memory duration and the perfect-maze promise.

### 6.2 Maze generation

- Generate a new maze for each run.
- Support `8×8`, `12×12`, and `20×20` cell grids.
- Produce a connected spanning tree:
  - every cell is reachable;
  - there are no loops;
  - there is exactly one valid path between any two cells.
- Keep entrance and exit visually distinct.
- Precompute distance-to-exit data for progress and wrong-turn detection.

### 6.3 Memory phase

- Display the entire maze top-down.
- Highlight the entrance in mint and the exit in amber.
- Display a visible countdown.
- Allow the player to start early.
- Carry unused study time into the score as a bounded bonus.
- Reduce study time gradually as the saved level rises, with a three-second
  lower bound.

### 6.4 Transition

- Remove the complete map through a cinematic zoom, tilt, blur, and fade.
- Display a short confidence cue before navigation.
- Respect the operating system's reduced-motion preference.

### 6.5 Gameplay

- Render a real-time 3D environment from a camera following behind the
  character inside the maze.
- Hide the complete maze.
- Translate directional input relative to the character-facing camera while
  preserving immediate, non-tank movement.
- Prevent movement through walls.
- Smoothly interpolate visual movement between cells.
- Rotate the character and camera toward the attempted direction, including
  when inspecting a blocked corridor.
- Count a step only after a successful move.
- Count a wrong turn when the player first enters an unvisited cell farther
  from the exit than the current cell.
- Avoid counting repeated exploration of the same wrong cell more than once.
- Detect victory when the player reaches the exit.

### 6.6 Characters and collection

- Provide six original collectible explorers: Sprig, Ember, Frost, Mossfox,
  Pebble, and Nova.
- Begin with Sprig unlocked.
- Unlock additional explorers at levels `2`, `3`, `5`, `7`, and `10`.
- Provide a dedicated collection screen.
- Allow any unlocked character to be selected.
- Preserve character selection locally.
- Announce a newly unlocked explorer on the victory screen.
- Keep gameplay ability identical across characters in the MVP.

### 6.7 Biome rotation

- Cycle the run environment by saved level:
  - Whispering Forest
  - Ember Hollow
  - Frostbound Vale
- Give each biome distinct walls, ground, lighting, fog, particles, and exit
  presentation.
- Keep maze topology and collision rules identical across themes.
- Show the upcoming biome on the main menu and memory screen.

### 6.8 HUD and pause

- Show level, elapsed time, attempts, steps, wrong turns, and route progress.
- Provide a pause button.
- Support `Esc` to pause and resume on desktop.
- Stop the run clock while paused.
- Offer Resume, Restart maze, and Main menu.

### 6.9 Victory and scoring

- Stop the clock on arrival at the exit.
- Display completion time, wrong turns, steps, score, best score, and stars.
- Offer Next maze, Play again, and Main menu.
- Update local statistics after a completed run.

### 6.10 Statistics

Store and display:

- Games played
- Wins and win rate
- Fastest solve
- Average solve time
- Current streak
- Longest streak
- Total completed-run steps
- Best score
- Current level

### 6.11 Settings

- Ambient music toggle
- Sound effects toggle
- Movement sensitivity slider
- Low and High graphics modes
- Two-step local progress reset

### 6.12 Audio

- Generate a quiet ambient tone after user interaction when music is enabled.
- Provide soft cues for countdown, movement, wall contact, transition, and
  victory.
- Never autoplay audio before a user gesture.

### 6.13 Exit

- Provide a web-appropriate end-of-session screen.
- Confirm that local progress is saved.
- Allow the player to return to the game.

## 7. Difficulty model

| Difficulty | Grid | Base study time | Expected behavior |
| --- | ---: | ---: | --- |
| Easy | `8×8` | 7 seconds | Learn the loop and form a route memory |
| Medium | `12×12` | 5 seconds | More intersections and longer solutions |
| Hard | `20×20` | 4 seconds | High route density and sustained recall |

Every fourth saved level reduces the selected difficulty's study time by one
second until the three-second minimum is reached.

## 8. Scoring model

The score combines:

- `46%` route efficiency
- `44%` completion speed
- `10%` unused memory time
- an `18` point deduction for each wrong turn

The result is floored at `100` points. Star thresholds are:

| Stars | Score |
| --- | ---: |
| ★★★ | `850+` |
| ★★ | `650–849` |
| ★ | `100–649` |

The exact formula is documented in [WORK_LOGIC.md](./WORK_LOGIC.md).

## 9. UX and visual requirements

- Premium minimalism inspired by quiet architectural puzzle games.
- Deep green environment, mint entrance/player, and amber exit/reward.
- Rounded controls and restrained translucency.
- Strong typography with low visual clutter.
- Clear hover, pressed, disabled, and keyboard-focus states.
- Portrait and landscape support.
- Touch targets sized for comfortable mobile play.
- No pixel art, aggressive flashes, or loud audio.

## 10. Accessibility requirements

- Keyboard-accessible menus and controls
- Visible focus indicators
- Accessible names for icon-only controls and canvases
- Live announcements for important state changes
- Sufficient text and control contrast
- Reduced-motion mode
- No essential information conveyed by color alone

## 11. Non-functional requirements

- Fast initial load
- No application backend
- No unnecessary runtime dependencies
- High-frame-rate WebGL gameplay rendering
- Instanced maze geometry and a capped device pixel ratio to control rendering
  cost
- Local persistence failures must not prevent play
- Maze generation must complete synchronously at supported sizes
- Production output must be Cloudflare Worker-compatible

## 12. Success criteria

The MVP is acceptable when:

1. Every generated maze at every supported size is connected and perfect.
2. A player can complete the entire loop with keyboard or touch input.
3. Pausing does not add time to a run.
4. Statistics survive a page refresh on the same device.
5. Reset progress clears locally stored gameplay statistics.
6. The interface remains usable in portrait and landscape layouts.
7. Production build, type-check, maze tests, and rendered-shell test pass.

## 13. Future roadmap

Potential post-MVP work, in suggested validation order:

1. Difficulty telemetry and playtest balancing
2. Daily challenge with deterministic seeds
3. Ghost replay and route review
4. Achievements and cosmetic player skins
5. Challenge links and friend comparisons
6. Cloud save and authenticated profiles
7. Ranked leaderboards and anti-cheat controls
8. Custom maze creator
9. Multiplayer variants
10. Ethical monetization only after retention is proven
