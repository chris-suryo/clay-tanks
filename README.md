# Clay Tanks

A single-player arcade game set in four handmade clay dioramas. Play through 20 stages in **Classic** or revisit unlocked rooms in **Practice**. Clay Tanks is a working title for this independent prototype.

Drive the tank with the little yellow triangle. A shot can intercept another pellet or bounce off a wall and come straight back. Try a bank shot off the long wall in **Split Pea**.

## Play locally

Use Node.js 22.12+ or 24 with npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite in a current Chromium browser. Choose **Classic** and **Start**. Keep the terminal open while playing. Press Ctrl+C to stop the server.

## Build and preview

```sh
npm run build
npm run preview
```

The build type-checks the project and creates a standalone static site in `dist/`. Serve that folder over HTTP. It includes the art, fonts and sound effects. Play needs no accounts, API keys or backend. Progress is stored in the browser and is separate for each origin, including different local ports.

For Vercel, use the repository root. `vercel.json` selects Vite, installs the locked dependencies with `npm ci`, runs `npm run build` and serves `dist/`. There are no required environment variables. The artwork in `public/plates/` is ready to use.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Steer the hull, including diagonals. Reverse without swinging the turret. |
| Mouse | Aim independently of the hull. |
| Left click or hold | Shoot. Four white pellets can be out at once. |
| Space | Drop a mine. Two can be out at once. Leave the blast area. |
| Esc or pause button | Pause or resume. Losing focus also pauses. |
| Enter | Confirm a stage briefing or advance from a result. |

### Landscape touch controls

On a touch browser, rotate to landscape. Drag the steering stick to drive. Tap elsewhere to shoot at that point or slide to adjust aim and lift to shoot. Tap **Mine** and keep moving. Use the pause button for controls and settings. Turning to portrait pauses the round. This control scheme was tested through browser emulation. Actual iPhone Safari behavior remains unverified.

**Classic** starts with three lives. Clear all 20 stages to win. Stages 5, 10 and 15 award a life up to a maximum of five. After the tally, the next stage starts automatically following a briefing and countdown. A hit costs one life. Retry a stage with the remaining opponents and broken cover preserved. If everyone went down together, retry the full stage. Restart Classic to begin a fresh run.

**Practice** lets you play any stage you've reached in Classic. Retries restore the full stage and cost nothing. The highest unlocked stage, completion flag, learned briefing tips, sound, graphics quality and shake strength stay in this browser's local storage. **Continue** restores the last Classic briefing in the same browser. The game saves after each clear and death, including the remaining lives, retry opponents, broken walls and tally. Leaving during play restarts that attempt. At game over choose a new run or restore the tally at the last checkpoint with three lives (missions 1, 6, 11 and 16). Practice never replaces this save. Main menu → Settings → Reset data clears this game's settings and progress after confirmation.

## Read the table

- Brown fires slow direct shots. Orange fires bursts. Red chases. Purple dodges. Green banks twice. Yellow lays mines. Ivory fires fast shots that stop at walls. Charcoal combines hot bank shots with mines.
- Drive over a pickup for a one-hit shield (4 and 13), five double-bounce shots (6 and 19), a heart (8 and 15) or five fast shots (10 and 17).
- In **Garage**, cycle paint finishes and hats. Clear 1, 3, 5, 7, 9, 12, 15, 18 and 20 in Classic to unlock the top hat, cap, daisy, cowboy hat, Viking helmet, propeller, party hat, duck and crown. Paint colors are available from the start. Turn on Portrait for a face on menu and transition screens only.
- Your shots bounce once and can hit you. Enemy pellets can hit other enemies. Opposing pellets pop on contact. Firing straight into a nearby block is dangerous.
- Dark pits stop tanks while pellets pass overhead. Cream walls stay put. Cracked red clay breaks on impact or in a mine blast. Mines trigger on a timer, proximity, a direct hit or another explosion. A flashing circle warns of the blast radius.
- Settings has a sound toggle, a shake slider that goes to zero, a graphics toggle and fullscreen on browsers that permit it. Fullscreen may reserve the first Escape press for exiting fullscreen. The pause button also works.
- Fine renders moving models in Three.js with WebGL 2. Fast draws turntable views of those models on Canvas 2D. Touch devices, software graphics and browsers without WebGL 2 default to Fast. If play stutters, choose Fast.

## Tests and artwork

See [QA.md](QA.md) for the follow-up checks, fixes, measured results and remaining device tests. Run browser checks after `npm run build`. The test harnesses serve the build on loopback and use temporary browser profiles. The flow test targets localhost unless GAME_URL is supplied.

| Command | Purpose |
| --- | --- |
| `npm test` | Headless simulation, storage and progression assertions |
| `npm run balance` | Six deterministic controller trials per stage, with times and player shot counts |
| `npm run build && npm run smoke` | Browser checks against the built game, including screenshots in `captures/` |
| `npm run flow` | Garage persistence, countdown, first clear, automatic advance and Practice unlocks |
| `npm run touch` | Multi-touch, cancel and rotation smoke against the built game in Chromium |
| `npm run replay` | Replay a complete Classic run with recorded keyboard and mouse inputs, then check unlocks after reload |
| `npm run loading` | Hold back an arena, fail one image, retry and finish the stage on touch |
| `npm run window` | Exercise sound gain, zoom, resized HUD and letterboxed mouse input |
| `npm run profile` | Sample synchronous stage setup and frame times while moving and firing |
| `npm run art` | Optional offline regeneration of the original 3D scenery and turntable sheets into `public/plates/` |
| `npm run art -- -1 0` | Regenerate the alternate procedural workshop and the first stage. The production title illustration is independent. Stage indices are zero-based. |
| `npm run art -- trinkets` | Render the accessories and pickups from src/trinkets.ts |
| `npm run art -- sheets` | Regenerate tank, breakable block and effect frames only. |

Browser commands use `CHROME_PATH` if set, then system Chromium at `/usr/bin/chromium`, then Playwright's Chromium. Install a local browser with `npx playwright install chromium` if needed. Art generation requires WebGL 2 and can take several minutes with software graphics. It is independent of the normal build. Re-bake affected art after changing geometry, camera or level blocks, then run the build again.

## Where things live

- `src/game.ts` owns the 120 Hz simulation, AI and run progression. `physics.ts` handles contacts and shared navigation. `levels.ts` is the stage data.
- `src/main.ts` coordinates browser input, timing, screens and saves. `touch.ts` tracks two independent pointers. `ui.ts`, `style.css`, `save.ts` and `sound.ts` handle their own domains.
- `src/clay.ts`, `models.ts` and `workshop.ts` build and light the dioramas. `lens.ts`, `bake.ts` and `atlas.ts` define projection, asset generation and frame placement. `view.ts` renders live play and feedback.
- `STATUS.md` describes verification, scope and next steps. `CREDITS.md` records references and asset origins.
