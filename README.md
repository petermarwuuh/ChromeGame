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

## Install on an Android phone over USB

Needs Node.js 24+, JDK 21, the Android SDK (`ANDROID_HOME` set) and a phone with USB debugging enabled.

```bash
adb devices                # the phone should be listed as "device"
npm run android:install    # builds the game and installs the NEXORUN app
```

The app works offline once installed. Run the same command again to update it.

## How to score

- Surviving earns points, faster as the speed rises.
- **Gold cells** and **near misses** build a chain. Every 8 links raise the multiplier, up to x5; the
  chain breaks if the timer bar runs out.
- A **shield** absorbs one crash and destroys the obstacle.
- Hold jump to go higher; tap for a quick hop. Slide under the hanging laser curtains: hold, do not tap.
- Cells around an obstacle fly to you when a shield destroys it.
- Cells from every run add up and unlock new **runners**, chosen in the menu.
- Every 20 seconds the run enters a new **zone** with its own colours.

## Controls

| Action         | Desktop                       | Touch               |
| -------------- | ----------------------------- | ------------------- |
| Jump           | Space, Arrow Up, W or click   | Right side          |
| Slide          | Arrow Down or S               | Left side           |
| Pause / resume | Escape                        | Pause button        |
| Start / restart | Space or Enter               | On-screen button    |
| Sound on / off | M                             | Sound button        |

## Study mode

Another page of the same site can host the game in an iframe with `?mode=study`. The game then stops at every
second zone, and once after a crash, and asks that page for a question. The page draws the question and sends back
the result. All messages are listed in `src/core/studyBridge.ts`; the pace is `STUDY_DIFFICULTY` and `STUDY` in
`src/config/gameConfig.ts`. A correct answer earns a dash, and every 20 cells earn a shield. Opened without an iframe, `?mode=study` is the normal game.

To try it, run `npm run dev` and open `/dev/study.html`.

## Code map

```
src/
  main.ts      Boots Phaser
  config/      Gameplay tuning, obstacle table, zones, colours
  core/        Game state machine, viewport scaling, storage, shared services
  scenes/      Boot, Game (the world) and the Menu / Pause / Question / GameOver overlays
  entities/    Player, Obstacle, Pickup
  systems/     Input, obstacles, pickups, combo, zones, runner unlocks, difficulty, score, audio, music
  world/       Parallax backdrop, ground, particles
  graphics/    Original artwork, drawn in code at start-up
  ui/          HUD, buttons, text
```

- **Tuning:** speeds, jump feel, spacing and scoring are in `src/config/gameConfig.ts`.
- **New runner:** add a row to `src/config/skins.ts`.
- **New zone:** add a palette to `src/config/zones.ts`.
- **New obstacle:** add a row to `src/config/obstacles.ts` and a painter to `src/graphics/obstacleArt.ts`.
- **Recorded audio:** sounds are synthesised in `src/systems/AudioManager.ts`; replace the body of a
  `play...` method to use a file instead.
- **Flow:** everything follows `GameStateMachine` (`MENU`, `PLAYING`, `PAUSED`, `QUESTION`, `GAME_OVER`).
