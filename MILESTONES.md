# Clay Tanks release handoff

Production is v1.4.2 Alpha at `45764754bed566414d712d31a4e7e6f04fc3340b`. Its rollback is `e1b4a4ad901e6d9eeb1a480fed10d7013e7d53e9`. The v1.4.3 work is on `release/integrity-143`. Keep the production version until the campaign replay and pacing checks pass.

## v1.4.3 gameplay integrity

- Existing mouse, tap and gamepad shots use a press edge. Twin stick keeps deliberate deflection to fire and neutral to stop. The HUD highlights all five occupied slots.
- Mines now reach 3.1 units, warn more often and shorten their fuse when targets approach. Cracked barriers withstand pellets. Mission 3 introduces the mine shortcut. Compare enough full clears to check that forced detours and mine placement stay fair.
- Rulers move tanks only when there is room. A blocked push restores every moved tank. Still need visual verification of train and tank overlap in both renderers.
- The Quality renderer removes ordnance when it leaves the simulation, including at a wave transition. Check the Sovereign with live projectiles before a wave clear. Curved cover samples circular surfaces for pellet sweeps. Tank collision still uses the existing wheel geometry.
- Built-in kiln themes follow the existing defaults until an explicit soundtrack change. The new setting survives reload. The mine blast leaves no floor decal. Tank breakup uses larger fragments.
- The private collector accepts optional build tags and keeps the existing mode and Dev Mode fields. The read-only snapshot contained 65 runs, of which 53 report keyboard or mouse and 12 lack input metadata. Two Mission 25 Practice clears took 43.7 and 55.4 seconds. None reported a build. The snapshot cannot establish which build produced these runs.

## Release checks still needed

The focused physics, progression and rail tests passed (52). The private API mock, desktop input/save smoke and kiln soundtrack smoke passed. The overall test suite has one failure in the old campaign replay. The pre-change input tape diverges at Mission 4 under the revised rules. Keep the old tape as evidence while producing and verifying a replacement. A 350-attempt synthetic sample cleared every mission through 24 and had zero clears in 14 attempts at 25. The small sample and bots’ limited mine tactics leave the impact on normal play uncertain. Verify the finale with the new rules before releasing.

Future passes cover intentional level review and an arcade Field Guide and records in v1.5, followed by chapter and victory cinematics and the Sound Lab in v1.6. Recheck physical iPhone and Xbox controllers. Record the previous production commit before each release, then verify the exact main commit in Vercel and play from a signed-out browser. Keep soundtrack selection with Chris.

## Matched regression check

Compared production 45764754 with candidate b57c763 using the same seven player profiles, six seeds per profile, in isolated Practice simulations. Mission 4 had 14/42 clears on production and 10/42 on the candidate. Mission 25 had 1/42 on production and 2/42 on the candidate. These short simulated samples do not establish human difficulty. Reverting the mine radius and warning timing alone in a temporary candidate produced 9/42 on Mission 4 and 3/42 on Mission 25. The test pilots rarely use mines and do not deliberately open cracked walls, so this does not demonstrate a human-feasible route or isolate all changes. Existing Classic replay still fails at Mission 4. A replacement actual-input replay and a visual inspection of train overlap in both renderers remain required before release. No difficulty tuning has been applied from these results.

## v1.4.3 follow-up

The original tape remains in 45764754:tests/fixtures/classic.json. Mission 4 diverged at tick 36 when a shot opened the cracked slab on the old build. Now it stops at the slab. The new input sequence starts by moving right then down-right, using the lower approach. Its decisions are 225 ms apart. Masterpiece begins by moving up-right and uses 267 ms decisions. Both are scripted routes with precise aim, not human playtest measurements. The replay preserves the existing checks, no mission skips, no changes to enemy/boss parameters or shot cooldown.

Quality mode previously drew the freight cars on top of the tank canvas. They now draw between floor marks and tanks, with a dedicated layer allocated at full resolution only for Quality freight scenes. Railway floor splats use the shared flat treatment. The train hitboxes, track, speed and movement rules are unchanged.

- npm run build and npm test (55/55), node --experimental-test-module-mocks tests/private.mjs
- node tests/rail-contact.mjs (near shoulder in both renderers), node tests/drafting.mjs (emulated pad and touch)
- npm run replay checks full Classic with timed browser input and a fresh profile. Recheck real phone touch and Xbox hardware before claiming physical-device results.
- Rollback target 45764754bed566414d712d31a4e7e6f04fc3340b. Do not include any private run files in git.
- Browser gate passed through all 25, victory and 25 unlocked after reload. Scripted clears were 12.10 s at 4 and 23.72 s at 25.

## Production and first v1.5 layout screen

v1.4.3 Alpha 710a24db50847a78ac4a2c654fed16bd745202d2 verified READY on clay-tanks.vercel.app. Signed-out Chromium phone emulation with older Continue save passed safe viewport, Settings, Dev isolation, centered countdown and three taps on press. No sync request. Previous main 45764754bed566414d712d31a4e7e6f04fc3340b.

Initial mechanical triage only. All 25 stage starts checked for pellet line of sight and static walkable space at 0.25-unit spacing using the simulation tank radius. Ignored moving props for the space check. No stage began with more than two unobstructed lines to the player. Reachable area alone does not establish that a shortcut saves time.

- 03 and 10 gained only 16 and 14 grid cells when cracked cover was removed. Check whether the opening is actually tank-width and worth spending a mine. Compare with 08, where one initial open sightline and seven opponents yielded a 22-second scripted route.
- 23 starts with both opponents exposed. A precise script cleared in 3.65 seconds, but only 7 of 14 initial simulated attempts won. Check the opening before changing Guard behavior. Contrast 25 with no open starting sightline and a 23.72-second winning script.
- Still pending: visual and traversal pass, test new encounter ideas separately, Field Guide, records, presentation and audio work. No v1.5 player-facing changes released.

## v1.4.4 Field Guide

Encountered active enemy types are saved locally when play starts or a later wave appears. Older saves begin with no discoveries because encounter history was not retained. Practice contributes discoveries to the same local guide, while Developer Mode uses its isolated save. Entries use existing tank art and describe existing behavior. Mission completion notes new discoveries; a reload mid-mission keeps unlocks but does not restore the temporary notification. No enemy behavior or Classic rewards changed. Rollback is 710a24db50847a78ac4a2c654fed16bd745202d2.

Validation: build, 57 automated tests, browser desktop and emulated phone guide discovery/reload and touch scrolling. Actual iPhone and Xbox untested. Arcade records, rotating models and additional tier marks remain future work.

## v1.4.5 local Classic records

Fresh Classic runs track cleared stage, deaths, checkpoint restarts and active simulation ticks. Records rank complete-history runs by stage and fewest deaths, and show fastest clear, perfect and checkpoint-free awards. A checkpoint-free complete-history win unlocks gold paint. Practice and Developer Mode do not create records. Older saves and runs resumed after reloading during active play are ineligible because missing events or time cannot be reconstructed; resuming a saved briefing or checkpoint retains eligibility. Time counts active simulation and is displayed rounded down. A run's name is captured at its start. Records are local to the browser, capped at 100 while preserving fastest and a checkpoint-free win.

Validation: production build, 61 tests before the final focused additions, six focused records tests after changes, Developer Classic isolation, and desktop/phone-emulated browser records flow. Browser screenshots use QA outcome hooks and are not human wins. Physical iPhone and Xbox remain untested. Rollback 0c6969d9054010c96ae2ae7d3870187220b7ea93.

## v1.4.6 railway and kiln scenery

Rounded layered clay portals, varied cargo and a small animated smoke puff; junction rails share the common approach and sleepers are not duplicated. Two railway signals are replaced by workshop supplies, and two kiln heaters by cooling supplies. Stage plates and mission previews 16–25 were rebuilt. The preview baking script now skips zero-sized canvases. Train path, collision and gameplay geometry remain unchanged.

Validation: production build, six railway simulation tests, staged browser screenshots for Missions 16, 19 and 21, and close train/tank render checks in Performance and Quality. Screenshots were captured with local QA staging and software rendering, not physical devices. Previous production 456acd19aabda662f97c58851af83ff0927c13ef.
