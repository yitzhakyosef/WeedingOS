# AmazeING

AmazeING is a responsive spatial-memory maze game. Players study a procedurally
generated perfect maze, then navigate a limited third-person view from memory.

## Features

- Perfect 8×8, 12×12, and 20×20 procedural mazes
- Timed memory phase and cinematic transition
- Keyboard, arrow-key, and touch joystick controls
- Scoring based on speed, route efficiency, wrong turns, and memory time
- Local statistics and settings
- Responsive portrait and landscape layouts
- Generative ambient audio and interaction sounds

## Development

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
npm test
```

The game has no backend. Progress and preferences are stored locally in the
browser.
