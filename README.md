# Clay Tanks · Alpha 4 · The Kiln

Run `npm ci && npm run build && npm run preview` with Node 22.12+ or 24. Open the printed URL. Append `?chapter=3` for a separate save slot that starts at mission 11 on first visit. Return to the base URL to play the full 25 missions. Saves are local to the browser and origin.

The workshop now extends from the cutting mat through ceramics to the drafting table, model railway and pottery studio. Moving brass rulers block tanks and reflect shots. They stop against obstacles. Clear stages 5, 10, 15 and 20 to earn a life and bank a checkpoint. Practice leaves Classic progress alone.

From the title, use Settings → Advanced → Developer mode or open `?dev=1` for all 25 Practice arenas with separate progress. Playtest history and sync consent remain browser-wide. Clearing Classic 20 earns the striped Engineer cap. An existing Engineer save opens Practice 21. Clear Classic 25 for the glazed crown. Approved paired playtest browsers can practice all missions from the normal menu without granting Classic rewards.

Run `node tests/dev.mjs` after building to verify the dev link and save isolation. Generate railway and pottery art with `node tests/bake.mjs cap crown extras 15 16 17 18 19 20 21 22 23 24` then `node tests/spawns.mjs 15`.

| Action | Standard Xbox layout | Keyboard / mouse |
| --- | --- | --- |
| Drive | Left stick | WASD or arrows |
| Aim | Right stick | Mouse |
| Fire | RT | Left click or F |
| Drop mine | LB | Space |
| Trigger armed mines | RB | E |
| Pause | Menu | Esc |

Pair the controller first, click the page to enable sound and press a controller button. Use the D-pad or left stick and A to choose, Menu to start or resume, B to go back. The right stick scrolls long lists. The controller being pressed takes over when two are connected. Disconnecting the active one pauses play or stops the countdown. Landscape touch uses the stick, tap to fire immediately and drag to aim, Mine to place and Pop to trigger. Mines arm for remote use after 0.25 seconds and retain their fuse. Get clear first.

Run `npm test`, then `node tests/replay.mjs` for a clean keyboard and mouse campaign and `node tests/drafting.mjs` for simulated standard controller and touch inputs. Use `node tests/workbench.mjs` for touch and checkpoint coverage. Browser tests use Chromium. Run `npm run balance -- --record` only when intentionally updating the replay fixture. Rebuild changed stage art with `node tests/bake.mjs 10 11 12 13 14` and previews with `node tests/spawns.mjs 10`. See CREDITS.md for asset provenance.

Tap to fire is the default. Under Settings → Controls, choose Twin stick to steer with your left thumb and drag with your right thumb in the firing direction. Center or lift your right thumb to stop. The ammunition turns amber when all five shots are in flight. In Twin stick an amber line also shows the pause between repeated shots. Rotate to landscape to play.

Version numbers come from package.json. Bump the patch for fixes or the minor for significant additions, updating the lockfile with npm version --no-git-tag-version. Settings also shows the short deployment commit. Run node tests/mobile.mjs after building for simultaneous steering, both firing modes, reload and orientation checks, and node tests/firing.mjs for quick distinct presses from a simulated mouse, keyboard, trigger and touch.

Each click, tap, F or RT press fires one shot at once while fewer than five are in flight. Holding does not repeat, and a press at the cap is ignored rather than queued. Only Twin stick repeats while deflected, every 205 ms. Records are in Settings → Advanced. Display → Performance uses the baked renderer and Quality uses WebGL. Preferences keep their original storage keys.

The railway and kiln have distinct surfaces. Mission 25 restarts both waves and the three-hit duel after a loss. Each color shares a behavior profile across chapters. For balance sampling, run `npx --no-install tsx tests/profiles.ts 12`. Each line reports stage, profile, attempts, clears, hits, timeouts, shots, ticks, stationary ticks, duel entries and damage. These are synthetic players with imperfect reactions and aim but full map knowledge.

Run `node tests/menus.mjs` for menu focus and safety with a simulated controller, `node tests/smooth.mjs` for frame pacing, overlapping taps, sound recovery and paint, and `node tests/faults.mjs` for blocked storage, damaged saves and lost graphics or audio. After building, run `node tests/inputs.mjs`, `node tests/touch.mjs`, `node tests/layout.mjs`, `node tests/mix.mjs` and `node tests/kiln.mjs`. The mobile tests simulate touch in Chromium. Layout uses CSS safe-area overrides and a capped simulation clock. Kiln audio checks skip waves using local QA controls. Replay uses standard player inputs and controlled frame timestamps.

## Multiplayer

Multiplayer on the home menu holds co-op (two players, all 25 missions) and battles (two to four, free for all or 2 v 2, first to three wins). Any mix of keyboard and mouse, touch, controllers and online players works. Co-op has no lives: a fallen tank returns on the next mission, and when both fall the run goes back to the last checkpoint. Team mates can hit each other. Co-op progress has its own storage key and solo saves never change.

Online, Invite opens a room with a four-letter code, and Join takes one. Browsers connect directly over WebRTC. The host's computer runs the game at the usual fixed step, and guests show their own tank ahead of the host and correct it (`src/sync.ts`). `api/room.js` only passes the first offer and answer along, stored for 15 minutes in Vercel's Runtime Cache. It needs no environment variables and works locally through `vite.config.ts`. There is no relay, so some strict networks cannot connect. Players who connect directly can see each other's IP address. All players need the same version. `/api/room?check=1` reports whether codes can be stored.

After building, run `node tests/multiplayer.mjs` for shared-screen play with simulated controllers and `node tests/online.mjs` for up to four browser pages over real local WebRTC links with simulated lag and loss.

The helicopter flight between areas is drawn from art baked by `node tests/bake.mjs flight`. It is skipped with reduced motion.

## Private playtests

On the production origin, Settings → Advanced → Playtest log → Enable sync queues future attempts locally. Only a device approved by the reviewer can upload. The server uses sensitive production variables CLAY_REVIEW and BLOB_READ_WRITE_TOKEN. Keep credentials outside the client and repository. Run `node --experimental-test-module-mocks tests/private.mjs` to test the API with mock storage.

For local-only testing use `npm run lab` after building and visit http://127.0.0.1:4194. Sign in as tester using the temporary password printed in your terminal. The dashboard is at /dashboard on that host. Future attempt statistics sync until you stop sync or clear the log. Stopping deletes pending attempts and leaves existing totals on the host. Public static deployments have browser-local history only. Use `?practice=15` for Master Plan with separate progress.

## Earlier release notes · Alpha 2.2

Ten-mission preview from Alpha 2.1 plus mobile fix 531ad00. [Review the new arenas](review/arenas.jpg) and [audio controls](review/settings.png). Independent of the live 20-stage edition. No account, external analytics provider or hosted database required. See CREDITS.md for original asset sources. Earlier QA.md, BETA-AUDIT.md, STATUS.md and BACKLOG.md describe the previous game. Earlier smoke, flow, window, audit, interruption and stress scripts target its maps and saves. Use the commands below for this build.

## Play

Use Node 22.12+ or 24. Run `npm ci && npm run build && npm run lab`, or just `node lab.mjs` from the extracted folder with the included dist. Open http://127.0.0.1:4194/. For the standalone edition open the downloaded HTML in a desktop browser. If local file policy blocks it or browser storage is unavailable, use the server. Run `node offline.mjs` after building to recreate the single page.

Classic starts with three lives. Clear five for a life and a checkpoint. Clear ten to win. No field pickups or extra hearts. Retries keep eliminated enemies and broken cover, then a full restart resets tactical memory. Continue restores the last recorded briefing or retry. Practice isolates progress. Alpha 1 browser saves are untouched. Use arrows or WASD, mouse aim, click or hold to shoot, Space to mine and Esc to pause. In landscape use the stick to drive and tap off the stick or drag then release to shoot.

In Settings → Advanced → Playtest, choose Music to play a local audio file at low volume. Tap again to stop. File bytes stay in the browser and the choice expires on reload. The first tap starts Tin Parade. In Settings, tap the track to switch to Night Shift, or adjust Music and Effects separately. The existing short victory cue remains.

## Data and consent

Each completed attempt records up to 200 recent entries per browser in total, with stage, outcome, duration, movement, shot and elimination counts and observed campaign tendencies. Playtest → Export downloads JSON. Clear log deletes local history and disables sharing. A new campaign resets enemy learning without deleting the evaluation log.

Optional collector in lab.mjs binds only to loopback. Open /dashboard with username tester and the generated terminal password. Use a separate browser profile for players. Sharing is off by default, expires on reload and sends only future stage, result, simulation ticks, shots and elimination counts to the same host. No names, raw inputs, sound files or persistent identifiers are included. Aggregate totals live in .clay-stats-ten.json outside dist. Stop the host and remove that file to clear the aggregate. Do not put CLAY_DATA inside dist. The standalone edition has no sharing. The static Vite preview has no collector. The lab server is for trusted testing. Public multi-user hosting needs HTTPS, authenticated access, persistent storage, abuse controls and a privacy/retention decision. No external collector has been provisioned.

## Validation

With Chromium installed at /usr/bin/chromium or CHROME_PATH set, run after building:

    mkdir -p captures
    npm test
    npm run replay
    node tests/mix.mjs
    node tests/phone.mjs
    node tests/interruption.mjs
    node tests/lab.mjs
    npm run trials
    python3 tests/report.py

Run `npm run balance -- --record` only when deliberately rebuilding the deterministic keyboard/mouse solution. The stronger controller has full world state. Replay uses ordinary inputs on a controlled clock in Chromium. The lab test uses localhost inspection for the held-key assertion and a separate touch context. Field-Notes.html uses the final seeds and browser screenshots. npm run trials simulates 24 seconds max per fresh Practice attempt, one idle and 80 seeds each for sentry, rush, evade, patrol and defense per mission. No cross-attempt learning in these isolated trials. A 6×4 occupancy grid samples every 24 ticks. Pressure counts samples with a nearby enemy shot. First loss is the first opponent elimination with player surviving, or -1. Times use 120 ticks/second.

## Interpretation

The game learns from sightings at 5 Hz. Edge play, stationary time and lateral dodges bias flanking and lead. AI uses short shared memory, line-of-sight, staggered attacks and a search pattern. No training service. These are bounded statistical heuristics. Teams can still hit moving allies. Enemy mine kills triggered by a player pellet are credited to the player. Black Guard pairs two elite black tanks with six escorts under the usual one-hit rules. Test the step from 2 to 3, holding spawn on 4 and how many lives you need for 5. Test desktop and phone separately. Browser emulation does not establish Safari or physical performance.

## Alpha 2.2 checks

The original five layouts and input tapes still pass. The full Chromium replay used keyboard and mouse with a controlled frame clock from a clean profile through Classic victory and ten Practice unlocks. The recording controller with campaign memory cleared 8, 10, 3, 3 and 1 of 18 attempts in rooms 6–10 respectively. This indicates an easier opening after the checkpoint and a steep finish. The controller has perfect information. These results do not estimate human win rates.

35 tests passed, including checkpoint reloads, old saves, settings and hostile input. Browser checks covered portrait interruption, two-touch cancellation, safe-area layout, both loops, silence when muted, source starts, output samples, the victory cue and audio recovery. The mix check uses a forced outcome for the cue. The audio tests measure browser output digitally. Physical speaker quality, silent switch behavior, Safari Home Screen relaunch and hardware performance need device testing.

Saves stay in the browser on each preview origin. An existing five-stage winner on the same origin keeps hats and unlocks Practice 6. A new preview hostname starts fresh. No private collector is deployed.
