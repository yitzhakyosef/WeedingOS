# Changelog

All notable changes to AmazeING are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project intends to use [Semantic Versioning](https://semver.org/) after
the MVP.

## [Unreleased]

### Planned

- Playtest-driven difficulty balancing
- Deterministic seeds for future daily challenges
- Additional automated tests for scoring and persistence migrations

## [0.1.0] — 2026-07-29

### Added

- Premium responsive main menu
- Easy `8×8`, Medium `12×12`, and Hard `20×20` difficulty selection
- Recursive-backtracking perfect-maze generator
- Distance-to-exit preprocessing for route progress and wrong-turn detection
- Full-map memory phase with countdown and early-start option
- Cinematic transition from map study to gameplay
- Limited isometric third-person maze renderer
- Smooth player interpolation and collision feedback
- WASD and arrow-key controls
- Touch virtual joystick with hold-to-repeat movement
- Pause and resume flow
- Completion timer, steps, wrong turns, attempts, and progress HUD
- Efficiency, speed, memory-bonus, and wrong-turn scoring
- One-to-three-star performance grade
- Victory screen with next, retry, and menu actions
- Local statistics for games, wins, win rate, fastest solve, average time,
  streaks, total steps, level, and best score
- Local settings for music, sound, sensitivity, and graphics
- Two-step reset-progress control
- Generative Web Audio ambience and interaction cues
- Reduced-motion behavior and accessible labels
- Responsive portrait, landscape, desktop, and touch layouts
- Cloudflare-compatible production build and private Sites deployment
- Maze invariant tests and rendered production-shell test
- Product, agent, security, changelog, and runtime-logic documentation

### Security

- Kept gameplay and preferences device-local
- Shipped without login, analytics, advertising, backend data, or unnecessary
  browser permissions

[Unreleased]: https://github.com/yitzhakyosef/AmazeING/commits/main
[0.1.0]: https://github.com/yitzhakyosef/AmazeING/tree/main
