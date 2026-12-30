# NEXORUN

**RUN. JUMP. SURVIVE.** A neon 2D endless runner built with Phaser 3, TypeScript and Vite.

## Run it

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # development server at http://localhost:5173
npm run build      # type-check and build into dist/
npm run preview    # serve the production build locally
```

To play on a phone on the same network, run `npm run dev -- --host`.

## Controls

| Action         | Desktop                       | Touch               |
| -------------- | ----------------------------- | ------------------- |
| Jump           | Space, Arrow Up, W or click   | Tap the playfield   |
| Pause / resume | Escape                        | Pause button        |
| Start / restart | Space or Enter               | On-screen button    |
| Sound on / off | M                             | Sound button        |

## Code map

```
src/
  main.ts      Boots Phaser
  config/      Gameplay tuning, obstacle table, colours
  core/        Game state machine, viewport scaling, storage, shared services
  scenes/      Boot, Game (the world) and the Menu / Pause / GameOver overlays
  entities/    Player, Obstacle
  systems/     Input, obstacles, difficulty, score, audio, music
  world/       Parallax backdrop, ground, particles
  graphics/    Original artwork, drawn in code at start-up
  ui/          HUD, buttons, text
```

- **Tuning:** speeds, jump feel, spacing and scoring are in `src/config/gameConfig.ts`.
- **New obstacle:** add a row to `src/config/obstacles.ts` and a painter to `src/graphics/obstacleArt.ts`.
- **Recorded audio:** sounds are synthesised in `src/systems/AudioManager.ts`; replace the body of a
  `play...` method to use a file instead.
- **Flow:** everything follows `GameStateMachine` (`MENU`, `PLAYING`, `PAUSED`, `GAME_OVER`).
