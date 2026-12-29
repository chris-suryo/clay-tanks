# Clay Tanks · Alpha 2 / Five

Experimental five-mission branch off 5548d716. Independent of the live 20-stage edition. No account, external analytics provider or hosted database required. See CREDITS.md for original asset sources. Earlier QA.md, BETA-AUDIT.md, STATUS.md and BACKLOG.md describe the previous game. Earlier smoke, flow, window, audit, fault, layout and stress scripts target its maps and saves. Use the commands below for Five.

## Play

Use Node 22.12+ or 24. Run `npm ci && npm run build && npm run lab`, or just `node lab.mjs` from the extracted folder with the included dist. Open http://127.0.0.1:4194/. For the standalone edition open the downloaded HTML in a desktop browser. If local file policy blocks it or browser storage is unavailable, use the server. Run `node offline.mjs` after building to recreate the single page.

Classic starts with three lives. Clear all five to win. No field pickups or extra hearts. Retries keep eliminated enemies and broken cover, then a full restart resets tactical memory. Continue restores the last recorded briefing or retry. Practice isolates progress. Alpha 1 browser saves are untouched. Use arrows or WASD, mouse aim, click or hold to shoot, Space to mine and Esc to pause. In landscape use the stick to drive and tap off the stick or drag then release to shoot.

In Settings → Playtest, choose Music to play a local audio file at low volume. Tap again to stop. File bytes stay in the browser and the choice expires on reload. No new music ships with this test. The existing short victory cue remains.

## Data and consent

Each completed attempt records up to 200 recent entries per browser in total, with stage, outcome, duration, movement, shot and elimination counts and observed campaign tendencies. Playtest → Export downloads JSON. Clear log deletes local history and disables sharing. A new campaign resets enemy learning without deleting the evaluation log.

This private test branch runs only on loopback. Launch `npm run lab` in an interactive terminal. Sign into the game and /dashboard as tester with the temporary password printed there. For unattended use supply CLAY_ADMIN through a private environment. Never expose this HTTP host to the network. The static and standalone builds have no collector.

In a dedicated browser profile, use Settings → Playtest → Enable auto-sync. This opts in on this origin across reloads. Only future attempts sync. Up to 200 pending attempts survive a lost connection, with retries on reconnect, reopen and after 30 seconds while open. Stop sync drops pending uploads. A request already received can still count. Clear log also removes local playtest history. Neither operation removes a game save or the server totals.

The private dashboard separates Classic and Practice by mission and reports attempts, wins, time, shots, eliminations, mines, bank kills and stationary fraction. No names, raw inputs, music, IP logs or stable player IDs. The server retains totals and the latest 4096 random attempt IDs for retry deduplication in .clay-stats-private.json outside dist. Stop the server and delete this file to reset its totals. Keep CLAY_DATA outside dist and source control. Old .clay-stats.json files are untouched. This is a local proof of concept. No mobile sync endpoint or recurring assistant access has been configured.

## Validation

With Chromium installed at /usr/bin/chromium or CHROME_PATH set, run after building:

    mkdir -p captures
    npm test
    npm run replay
    node tests/lab.mjs
    npm run trials
    python3 tests/report.py

Run `npm run balance -- --record` only when deliberately rebuilding the deterministic keyboard/mouse solution. The stronger controller has full world state. Replay uses ordinary inputs on a controlled clock in Chromium. The lab test uses localhost inspection for the held-key assertion and a separate touch context. Field-Notes.html uses the final seeds and browser screenshots. npm run trials simulates 24 seconds max per fresh Practice attempt, one idle and 80 seeds each for sentry, rush, evade, patrol and defense per mission. No cross-attempt learning in these isolated trials. A 6×4 occupancy grid samples every 24 ticks. Pressure counts samples with a nearby enemy shot. First loss is the first opponent elimination with player surviving, or -1. Times use 120 ticks/second.

## Interpretation

The game learns from sightings at 5 Hz. Edge play, stationary time and lateral dodges bias flanking and lead. AI uses short shared memory, line-of-sight, staggered attacks and a search pattern. No training service. These are bounded statistical heuristics. Teams can still hit moving allies. Enemy mine kills triggered by a player pellet are credited to the player. No boss or new multiplayer mode. Test the step from 2 to 3, holding spawn on 4 and how many lives you need for 5. Test desktop and phone separately. Browser emulation does not establish Safari or physical performance.
