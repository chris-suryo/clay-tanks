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

## v1.5 layout audit (definition review, not a playtest)

Scope/evidence: reviewed the 25 authored layouts in `src/levels.ts` and the saved `review/arenas.jpg` contact sheet (Stages 6–10 plus the practice picker). The sheet shows stage compositions and tank placement, but is not proof of reachable routes, collision clearance, balance, or human difficulty. The earlier simulated clearance/LOS notes above are script evidence only. This pass made no gameplay changes and did not regenerate images.

### Stage-by-stage pass

1. **Split Rail** — Preserve the offset lanes and two-sided approach. Check that the single 1.25-square cracked tile at the end of the right barrier creates a tank-sized mine route; otherwise it reads as decoration more than a choice.
2. **Salt Flats** — Preserve two broad pits as the first route-around lesson. Check the narrow central land bridge at x=11.4 against tank turning and enemy pathing; leave open firing lanes legible.
3. **Cut Through** — Preserve the paired long barriers and deliberate cracked seams. The 1.25-square cracked inserts are the first mine-only openings; verify each is passable and that spending a mine gives a useful route, not merely a small area increase (the earlier grid check found only +16 cells after opening).
4. **Cold Storage** — Preserve the offset bent corridor and five-sided pressure. Audit the cracked tile at the vertical barrier seam and the short inner turns for hull clearance; visual route evidence is not in the saved contact sheet.
5. **The Citadel** — Preserve the central keep and upper/lower approaches. Check both 1.25-square cracked seams and whether the left pit plus six enemy placements leave a fair first move.
6. **Crosswind** — Preserve the converging flank layout and three-piece central row with two cracked end pieces. The adjacent 1.4/1.2/1.4 geometry should be reviewed as one intended mine opening (rather than three visual fragments); verify player-width after destruction.
7. **Salt Quarry** — Preserve the sparse islands and crossing pits. The single cracked 1-by-2 block has a clearer potential shortcut than a tiny tile; verify its approach stays reachable from both sides.
8. **Switchback** — Preserve as the reference layout: four staggered vertical barriers, repeated but readable lanes, and cracked gates that turn the route into a sequence of choices. The saved contact sheet confirms a distinct multi-lane composition and tank placements. Do not simplify its identity; tune only if route testing finds a genuinely pinched turn.
9. **Pinwheel** — Preserve the central hub/corner-crossfire idea. Four 1-by-1 cracked corner pieces frame the rotating route; check whether they are meaningful openings and avoid widening all of them by default.
10. **Black Guard** — Preserve the defended right-side pocket and asymmetric escort approach. Test the two cracked keep seams and three pits together; the earlier static grid check found only +14 cells after opening cracked cover, so confirm mine value in a real route before rebalancing.
11. **Slide Rule** — Preserve the moving vertical ruler as a lane-changing obstacle. Validate that the two upper/lower channels stay traversable throughout the sweep; the small cracked endpoint block may not read as a useful shortcut.
12. **Sight Lines** — Preserve the long horizontal moving ruler and its exposed crossing. Check timing at both ends of the central pit and the boundary pit; no saved human route evidence.
13. **Offset** — Preserve the alternating block bands and two opposing rulers. Verify there is always a clear route around both moving ends; avoid simultaneous sweeps sealing the central passage.
14. **Crosshatch** — Preserve the cross-lane geometry and two moving rulers. Check intersections and boundary pits for dead ends that look open in a static preview but close during motion.
15. **Master Plan** — Preserve as the densest drafting-board finale before rail. Three moving rulers and central cracked pieces make it a strong systems test; check timed lane closures and whether the central pair should be one destructible slab only if the source/design intent confirms they touch as one object.
16. **Siding** — Preserve the first rail chapter’s open sidings and low block count. The source has one 1-by-1 cracked block at `[13, 11.25]`; test if it contributes a real route choice. Rail scenery should not obscure this open read.
17. **Trestle** — Preserve the three pit-separated crossings as a distinct bridge problem. Check safe crossing width at the 3-unit central pit strips and avoid rail cars masking the only readable route.
18. **Freight Yard** — Preserve the freight pockets and staggered barriers. Source has connected cracked segments mixed with solid pieces around x=5 and x=9–13; verify intended breakable slab boundaries in renderer and collision rather than treating every adjacent tile as independent.
19. **Junction** — Best switch-prototype candidate: it is explicitly tagged `line: 'junction'` and already implies route choice. Preserve the asymmetric split; first prove the switch is visually readable and provides a tactical option without adding a collision trap.
20. **Last Train** — Preserve as the busy terminal, with flanking threats and several cracked single tiles. Check car/tank visibility at spawn and intersections, and keep the approach lanes from becoming a prop-driven pinball corridor.
21. **First Firing** — Preserve the simple first wheel introduction and three opponents. Current wheel is centered at `[15, 8.5]`; verify its footprint leaves safe lanes around the surrounding L-shaped cover before making it larger.
22. **Soft Clay** — Preserve the mine-route lesson plus offset wheel. Source has a long wall with only its middle segment cracked; treat as an authored seam until route tests show the mine opening is too small or visually fragmented. Check the cracked horizontal shortcut similarly.
23. **The Duelists** — Preserve the deliberate 2v1-style duel, central start, and mirrored side cover. The saved scripted clear of 3.65 seconds is not a human difficulty measure; the prior 7/14 simulated wins justify checking the initial exposed opening before changing the layout or Guard behavior.
24. **Spin Cycle** — Preserve two offset wheels and the crossing lanes as the chapter’s multi-prop test. Check that their swept paths don’t overlap into a sustained blockade and that tanks are visibly carried while turrets retain readable aim.
25. **Masterpiece** — Preserve the three-wave finale and elite centerpiece. Keep the scripted winning route (23.72s) separate from human evidence. Check wheel/cover changes between waves for safe repositioning and ensure no inherited projectile or debris obscures the boss phase.

### Prioritized follow-up

- **P1 correctness candidates:** verify mine-opened gaps are hull-passable (especially 1–1.5-unit cracks in 1, 3–6, 8–10, 16, 19–20, 23–25); verify the sweep envelopes of rulers/wheels do not create moving softlocks (11–15, 21–25); verify connected breakable slab grouping in 18 and 22. These are review targets, not confirmed defects.
- **Best bounded design experiments:** prototype one readable tactical rail switch in 19; compare one clearly useful mine shortcut in 3 or 10; test a larger wheel only in 21 with measured clear lanes, then carry the rule to later kiln stages if it improves play. Stage 8 remains the route/legibility reference.
- **Not established by this pass:** actual human completion, difficulty, tank-width navigation through every opening, moving-prop softlocks, or current on-device rendering of stages outside the saved contact sheet. No live gameplay or save data was touched.

## v1.4.9 moving-prop probe and Black Guard shortcut

`npx tsx tests/ruler-audit.ts` sampled player and enemy actors beside the mid-sweep positions of each ruler in stages 11–15 for 850 simulation steps. AI decision making was disabled to isolate push geometry. Of 72 proposed positions, 56 were initially legal; all 56 stayed clear of walls and the other actor and could move a short distance at the end. This is a bounded probe, not proof against every multi-tank jam. Existing jam/back-away tests also pass.

`npx tsx tests/wheel-audit.ts` sampled 139 initially legal stationary positions around wheels in stages 21, 22, 24 and 25 over 850 ticks; no tank/wall overlaps or failed local escape probes were observed. Three Stage 24 cases experienced a position correction greater than 0.3 units (first: start 12, 3.2 at tick 463, correction 0.467). These are simulation observations, not proof of a gameplay softlock; inspect those crowded edges visually in a future targeted pass. Stage 23 has no wheel. The wheel test uses a single generic tank point, so it does not establish all multi-actor or live AI behavior.

Stage 10's cracked seam was 1.457 units high after map scaling, less than the 1.54-unit tank diameter. A direct movement probe remained blocked after it was destroyed. The seam is now 1.70 units; the adjacent solid segments move 0.1 authored units outward, keeping the wall contiguous when intact and preserving wall ordering for saved damage. `tests/shortcut.test.ts` checks intact blocking, a mine blast and passage after destruction. The matching Stage 10 backdrop, cover and shared extras sprite atlas were rebaked. Screenshots `captures/stage10-shortcut-fast.png` and `captures/stage10-shortcut-fine.png` show the intact wall in each renderer; they do not demonstrate a human playthrough. Stage 3's two scaled cracked openings measure 1.518 units and deserve a separate traversal check; this release changes only Stage 10.

Validation: build, 66 automated tests, and the existing unchanged full 25-stage timed browser input replay through victory and reload passed. The replay is scripted, not a human balance test. The Stage 10 QA renderer captures loaded in both modes without page errors. Physical iPhone/Safari and Xbox checks remain outstanding. Rollback target: 5c86993e0c4db736e0e7eb1c049feb2d18e4b0bc.

## v1.4.10 Junction switch experiment

Stage 19 already alternated its two train routes automatically. The arrow signal near the player spawn now accepts an armed player pellet and selects the approaching train's branch while its leading collision box is on the shared straight; after that point it sets the next pass. The train never changes branch mid-fork. The sign points to the selected lane and labels the selection TRAIN or NEXT; a first-clear briefing explains the shot. Enemy shots cannot operate it, and an unused switch retains automatic alternation. Initial train timing remains unchanged: the first selection window is roughly 0.94 seconds from active play, so real human/controller and phone feedback on that window remains important. Restart/reload begins a fresh train cycle, as before.

The first attempted prototype delayed the initial train to widen the decision window; it caused the existing Stage 19 campaign tape to fail, so that timing change was removed. The unchanged 25-stage timed browser replay then passed through victory and unlocked reload. The four focused switch tests cover player/enemy shots, path continuity, later queueing, both routes and separation from two stationary actors; they are not a full human or adaptive AI evaluation. Browser shots from spawn worked in Performance, Quality and an emulated phone with capped animation time for software rendering. Captures: `captures/junction-switch-fast.png`, `captures/junction-switch-fine.png`, `captures/junction-switch-phone.png`; mission preview `public/plates/spawn18.webp` was refreshed. Build and 70 automated tests passed. Physical iPhone and Xbox/Safari remain untested. Previous production rollback: 18c43cdf571f09716a1c42b4b241e1aee2295aaf.

## v1.4.11 kiln wheel clearance

Stage 21's 3.96-unit visual wheel radius is already close to the solid cover at x=10–11; it was not enlarged. Controlled local browser staging placed a tank on the wheel in both Performance and Quality. Over the quarter-turn it moved 1.414 units, tracked an independently selected aim point, and responded to a movement input afterward. The existing wheel physics and turn timing are unchanged.

In Stage 24, three previously sampled legal positions were recreated in the Performance renderer. As the rim pressed the stationary tank against adjacent cover, the collision fallback moved it 0.467, 0.796 and 0.869 units in a single simulation step; it remained able to move afterward. Moving the upper vertical cover 0.5 units right and the cracked block 0.5 units down preserves their geometry and ordering while providing room around the rim. The 53-position Stage 24 probe then observed no corrections over 0.3 units, no overlaps and no failed local escape probes. `tests/pottery.test.ts` checks the three original starts, separation, unchanged aim and local escape. Local browser staging repeated all three starts in Performance and Quality, verified aim and subsequent keyboard movement, and saved `captures/kiln-candidate-*-*.png`. Enemies were held passive and repositioned for these controlled captures; this is not a human or full-AI balance test. `captures/kiln-jump-fast-2.png` shows one baseline contact. Stage 24 backdrop, cover and mission preview were rebaked to match.

Build, eight focused pottery tests and the unchanged 25-stage timed browser replay through victory and unlocked reload passed. Physical iPhone, Safari and Xbox controller testing remains outstanding. Rollback target: 86ea43c69be77b170383bed9dc88b0fad14ce15c.

## v1.4.12 simpler home menu and individual firing

Records moved from the home menu to Settings → Advanced. Home keeps Continue or Classic, Missions, Settings and Field Guide, with Customize below. Back, Escape and controller B return from Records to that tab. Records, saves and storage keys are unchanged.

Every distinct click, tap, F press and RT pull now fires immediately while fewer than five player shots are in flight. The 205 ms player cooldown remains only for the optional Twin stick mode, which still repeats while deflected. Holding any other input does not repeat. A press at the cap is dropped, not queued. Presses that land in one frame are counted separately and a tap keeps its own target. RT must be nearly released before it can fire again, so an analog wobble is not a second shot. Enemy timing and difficulty values are unchanged, but players can now burst five shots, so human balance needs feedback.

Without the cooldown, two player shells fired under about 42 ms apart (75 ms while driving forward) would have destroyed each other at the muzzle. Outbound player shells fired within 205 ms of each other now pass until one rebounds. Older shells keep the previous rule, including those a kiln wheel drags back to the muzzle.

`tests/fixtures/classic.json` is unchanged. 820 of its 1,243 presses fall within 25 ticks of the previous one and relied on being ignored. Played raw, 19 of 25 stages diverge under the new rules. The replay now clicks only when 25 ticks have passed since its last shot and an ammunition lamp is lit, and the checkpoint reload test uses the sustained cadence. In a headless comparison this gave the same final tank positions, aim and shot counts in all 25 stages on v1.4.11 and this version. Replay assertions are unchanged. The mobile test's expected count changed because a quick second tap now fires. Results from `tests/balance.ts`, `profiles.ts` and `trials.ts` are not comparable with earlier samples because those bots also relied on the cooldown.

Validation, all simulated: build, 73 automated tests, private API mock, full 25-stage browser replay, and the inputs, touch, mobile, drafting, layout, guide, records and new firing browser checks in software-rendered Chromium. Not tested on a physical iPhone, iPad, Safari, hardware GPU or Xbox controller. Rollback target: 581f4792ced94e69be9c17ce7a3a8d61b8039695.

## v1.4.13 menus, guidance and misleading walls

- Dangerous questions highlight the safe answer. Escape and B leave every result screen. Instructions follow the input last used. Mission 01 explains the rules and briefings with a tip wait for Start.
- The Citadel's front seam is wide enough to drive. Two cracked blocks in Freight Yard that led nowhere are solid. The Junction sign ignores a repeat hit for 0.3 seconds. Plates, covers and previews 5 and 18 were rebuilt, and the mission 25 preview now shows its cracked walls.
- The recorded campaign inputs still clear the same missions at the same ticks.

## v1.4.14 speed and sound

- The clay texture is built only for Quality. Performance loads the same picture as a lossless file. On a throttled Chromium the title was usable in 0.3 s instead of 2.1 s.
- Play rounds to the nearest simulation step. With timestamps rounded to 1 ms, a 60 Hz display alternated between 1, 2 and 3 steps per frame. It now always runs 2.
- The next mission downloads while the current one is open. Performance no longer builds 3D debris, and Quality builds earlier splats and bricks when it is switched on.
- Paint is applied once per color to the tank sheet, without the canvas filter that Safari lacks. Check a painted tank on a real iPhone.
- In Tap to fire, a second finger fires while the first is still down. Twin stick still keeps one aiming finger.
- Sound restarts after the system stops it, without a backlog. A failed music download is tried again on resume. Blocked storage is reported once.

## v1.4.15 controller menus and wording

- A stick held across a screen change waits until it is released. Diagonals no longer race. Left and right follow the picture in Missions and Settings. Menu starts a mission. Long lists scroll. A second controller takes over when pressed. Losing the controller stops the countdown.
- Leave Classic highlights Back. Erasing the Playtest log asks first.
- Wording uses one term for each thing: New run, Erase, Playtest log, bounce, fast, stays put, roams. Records, Customize and Leave Classic now describe what the game really does.
- `tests/faults.mjs`, `tests/audit.mjs` and `tests/loading.mjs` used an old save key or a one-shot first mission. Faults and loading now run against this build.

## v1.4.16 lost progress and clearer warnings

- The second half of a double tap no longer confirms a new run or an erase. A held Enter presses one button. A tab left on the menu takes over progress saved by another tab. Two tabs playing at once can still overwrite each other.
- Enter, Space or Escape finish the chapter slide before anything else. A on a mission that is still loading waits. `?practice=15` and `?practice=16` keep later progress. Dying with the last enemy no longer counts its tanks twice.
- A mine about to go off shows its reach on the table. The blast still passes through walls, as before.
- A clear names a new topper. Mission 01 warns that your own shots can hit you. A plain clear waits 3 seconds, or 4.5 with a reward.
- Mission 21 still opens with a shell after 1.2 seconds. Holding enemy fire for 1.5 seconds or more changes the recorded runs of missions 21 to 25, so it waits for a decision.

## v1.4.17 touch buttons, paint and layers

- Touch buttons no longer wait for a browser click. Mine and Pop act on touch and the rest on lift, so they work while a thumb steers. The browser sometimes sent no click at all, which lost taps in older builds too.
- The steering base follows a long drag. The strip left of the arena always steers, and a tap just outside the ring fires. A thumb can settle on the stick during the countdown. A zoomed page can be pinched back out during play.
- Player paints are rendered from the same model in both display modes and in the menus. They replace the color filters, which turned Gold olive and tinted the wheels. Bake them with `node tests/bake.mjs paint`.
- In Quality, rulers and kiln wheels are drawn below the tanks. A mine on the rails is hidden while a car stands over it. The Junction label sits above its sign. Cracked bricks no longer leave square shadow edges or a notch in the wall below.
- Squashed says when the hit came from your own shot or mine.
- A second controller left resting on its trigger no longer takes over. The countdown beep returns after switching windows, and a missing music file is reported once.
- Not changed: enemies treat a ruler's first position as a wall in mission 13. Fixing it changes how missions 11 to 15 play.

Controller, touch, Safari and display results above are simulated in Chromium. No physical device was used. Production stays at v1.4.11, `581f4792`, which is also the rollback.

## v1.5.0 multiplayer and the flight between areas

- Co-op campaign and battles on one screen or online. Rules are in README. Solo play was compared with v1.4.17 over 150 scripted runs and is identical at every step.
- The slide between tables is replaced by a clay helicopter that carries the tanks through five distinct parts of the workshop, seen from above and from the side. A tank that fell is flown in fresh. Click, Enter, Space, Esc or A skips it.
- Online uses a host with the real game and guests that predict. Only plain checked values from another computer reach the page or the game. A guest's saves and records never change.
- Not yet tested: two real homes, real controllers, phones, Safari. Room codes on Vercel itself still need one check: `/api/room?check=1` should answer `{"store":true}`.
- Wii Remotes are wanted later. A seat already owns its input source (`src/seats.ts`), so one more source beside `Pad` and `Post` is the place for it. WebHID is in Chrome and Edge only.
- Rollback: v1.4.17 on `claude/friendly-knuth-8mqqhr`.
