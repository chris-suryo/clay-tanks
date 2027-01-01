# Workshop release audit

Local review of production commit `63a8faff33c92441022008da90ae0c3ffcf1121e`. The entry HTML on clay-tanks.vercel.app loaded index-JrKk4A8D.js. That file matched the baseline build byte for byte. All changes and test saves are local.

## Priority findings

1. **Fix before the next release.** Collecting the Stage 8 heart raised lives to four but left three hearts on screen until pause. Refreshing the HUD on that event shows four immediately. A tank in front of the Stage 15 wall also lost its barrel and part of the hull to the wall overlay. Restricting the opaque strip to nearby tanks behind the wall restored the foreground in Fast and Fine. Checked the rim, a rear approach and the Stage 5 corner too. Separate clipping still applies to breakable blocks.
2. **Save consistency.** A malformed string unlock count could show a late hat and offer Continue at Mission 20 while Practice had only Mission 1. The loader now validates both against the same integer. A damaged save can lose an inconsistent run. Valid retries retain broken walls and defeated tanks. Browser storage still has no cross-tab coordination.
3. **Bound the image cache.** After loading every briefing, a forced collection found 20 wall image objects before and one after. The shared tank sheets remain reusable. This counts references, not resident texture bytes. No claim of a speedup.
4. **Investigate before retuning.** Six deterministic Practice trials per room gave 82 clears and 38 deaths. Missions 8, 9, 12, 15 and 17 each cleared twice. Switchback took 9.3 and 10.4 seconds on its wins. Last Impression cleared four times. It is a mixed encounter with no dedicated boss. Ask first-time players about the 8–9 sequence before moving the 6/11 checkpoints. Perfect-information bots and the fastest successful tapes cannot measure human difficulty.

## Matched probes

Chromium 156.0.8078.79, Linux, two CPU quota cores, 1280 × 720, SwiftShader. One ordered local sweep per revision, then roughly two seconds of idle Mission 2 per graphics mode. Stage times include waiting for readiness, decoding and prefetch effects. CDP task time is a renderer work proxy over the outer measurement window including test dispatch. It does not measure whole-process CPU or GPU use.

| Measure | Live source | Local candidate |
|---|---:|---:|
| Median briefing load across 20 rooms | 235 ms | 214 ms |
| First briefing | 938 ms | 938 ms |
| JS heap after 20 briefings, forced GC | 2.96 MB | 2.96 MB |
| Fast frames / seconds, p95 interval | 114 / 2.01, 20 ms | 120 / 2.01, 22 ms |
| Fine frames / seconds, p95 interval | 15 / 2.13, 177 ms | 13 / 2.13, 266 ms |
| Fast / Fine renderer task time | 1506 / 2473 ms | 1568 / 2505 ms |

Fine needs repeated hardware profiling. A single noisy run cannot attribute the slower tail to the patch. Fast remains the sensible software path. No physical iPhone, Safari, hardware GPU, or human playtest.

## Architecture and reproduction

The fixed 120 Hz simulation owns hits, checkpoints and progression. Input and timers live in main.ts. The HUD had separate update paths for screen changes and active play. The renderer combines baked scenery, live or turntable tanks and a foreground mask. This is why correct collision tests alone missed both visual failures.

Apply the supplied patch to a clean checkout of the baseline. Use Node 22.12+ or 24 and the locked dependencies. Run `npm ci`, `npm run build` and `npm run preview`. Load the printed URL and use Classic. The separate origin keeps production progress untouched.

Run `npm test`, `npm run balance`, `npm run replay`, `npm run flow`, `npm run touch`, `npm run loading` and `npm run window`. For the matched probe run `node tests/audit.mjs` alone. To reproduce the older measurements copy just that test to the original checkout, build it and run `node tests/audit.mjs --baseline`. The probe selects stages and places the tank via localhost QA hooks. The full replay uses the ordinary entry point, recorded keyboard/mouse inputs and a controlled frame clock. The real-time flow test covers automatic advance separately.

## Recorded results and artifacts

Local code commit `bf03c42f8e3bf687204948e5baa64eabb2312652` on qa/workshop. No production action. Start from the supplied source ZIP or apply `git am /path/to/workshop.patch` on an isolated branch at the baseline.

- 27/27 baseline and 29/29 candidate unit tests. Includes malformed storage, reload after the last life in each five-stage segment, full restart, simultaneous outcomes, one-use pickups and persistence.
- Both Classic replays reached victory with identical per-stage tick counts and all 20 unlocks after reload. The real-time candidate flow passed paint persistence, countdown, automatic advance, earned top hat, canceled restart and Continue. Only a subset of paint/hat combinations was visually inspected. Fast recolors the wheels along with the body, unlike Fine. Leave that cosmetic difference for art review.
- Candidate Chromium passed delayed and failed loading with Retry, two-thumb play, canceled touches, rotation and blur recovery at 844 × 390 and DPR 2. Zoom at 125%, DPR 1.25, tall/wide layouts, held fire after resize, mute persistence and master gain passed.
- See hearts.jpg (before over after) and the before/after wall grids (Fast above Fine, rim, rear, corner, front). The silent Stage 5 clip uses a stage shortcut and keyboard and mouse controls. Sampled frames are presented at 18 fps for visual inspection only. The live save, other projects and production deployment were left alone.
