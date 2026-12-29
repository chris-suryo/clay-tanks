# Alpha 2.1 mobile interruption check

Local branch `qa/mobile21` from `9ccf755df46cdf7b3c577fe73f1d02d691905b12`. No deployment.

The results panel used to restart auto-advance after an interruption during the 780 ms impact. This could cost a life while the arena was obscured. The game now arms the timer once when the mission ends and starts counting only after impact. Losing focus cancels it.

| Matched Chromium 156 case | Original after 10.6 simulated seconds | Candidate |
|---|---|---|
| 874×402, side insets 62, bottom 21, rotate to portrait during impact | Mission 2 playing for 0.9 s | Mission 1 clear, waiting |
| 1194×834, bottom inset 20, dispatch window blur during impact | Mission 2 playing for 0.9 s | Mission 1 clear, waiting |

Both sizes passed manual Next, uninterrupted advancement, Continue after reload, two-touch cancellation and reload in The Citadel, then last-life checkpoint recovery to Split Rail with three lives. The manifest requests standalone launch. No performance change was attempted.

Reproduce with Node 24, Chromium and `npm ci && npm run build && node tests/interruption.mjs`. Set CHROME_PATH if needed. To compare, supply QA_DIST pointing at an absolute baseline dist directory. The test uses local Vite preview, a controlled frame clock, localhost outcome hooks and a seeded Mission 5 save. Continue and touch cancellation run through the normal game page. These are software-rendered browser checks. No physical Safari, Home Screen installation or GPU timing was verified.

For device review, serve the candidate privately. From the Home Screen, rotate during the final explosion or switch apps and return. Wait 11 seconds. Check that Mission Clear still waits for Next Stage, then confirm the next uninterrupted win advances automatically. In The Citadel, interrupt simultaneous steering and aiming and check for a paused game with no stuck controls.
