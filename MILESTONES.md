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
