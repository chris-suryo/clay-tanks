# Workshop release checks · 0.4

The production build passed 27 unit tests. The controlled keyboard and mouse replay cleared all 20 missions and checked the unlocked grid after reload. The real-time flow check earned the top hat, canceled a new run, and resumed Mission 2 after reloading. Unit tests cover restoring a retry, starting over and rewinding to a five-stage checkpoint.

Chromium 156 passed smoke, touch and loading checks. The touch test used 844 × 390 CSS pixels at 2× DPR, including rotation, cancellation and blur. The loading test withheld a stage, failed a tank sheet and retried successfully. The smoke test used shortcuts for later captures and a victory screen. Separate visual checks covered the front rim, Stage 5 and the Stage 15 approach in both graphics modes.

An idle Fast sample on Stage 2 at 1280 × 720 measured 53.7 fps. Fine managed 16 frames in 2.68 seconds on SwiftShader. Neither represents hardware GPU performance. Physical phones, hardware graphics and human difficulty remain untested.

---

## Archive · 0.3

# Campaign checks · 0.3

- Build and 24 unit tests passed. Six simulated controller trials per mission found a clear for each room. The controller cleared Snow Fence, Cold Snap, Crossfire, Thin Ice and Switchback twice each out of six. These are useful rooms for a human difficulty check.
- The Chromium replay entered Classic from the title, sent recorded keyboard and mouse inputs on a controlled frame clock, reached All clear and found all 20 Practice tiles unlocked after reload. It uses the Next stage button. The separate real-time flow test covers automatic advance and Garage persistence.
- Smoke testing covered mouse aim, bank shots, pause, restarting, losing three lives, Practice retry, both graphics modes and Canvas fallback. Smoke uses shortcuts for later screenshots and the victory dialog. Loading and window tests covered failed art and Retry, mute, zoom and resizing.
- Touch checks use Chromium emulation at 844 × 390 with two pointers, rotation, cancellation and focus changes. Visual inspection of Stage 5 found a thin band of exposed track below the wall mask. Extending the mask to the full top surface hid that band in the repeat capture.
- No physical phone, hardware GPU, listening session or human balance test. Reproduction commands are in [README](README.md).

---

## Archive · 0.2 only

# Clay Tanks · overnight QA

28 December 2026 · local candidate based on `23d2172f80841bea9e30308d38075f8bc30015a7`

The release stays on main. This candidate keeps the same campaign, timings, physics, sounds and artwork. Only the loader and Fast scene preparation changed in the game. Tests use local browser profiles.

## What changed

1. **A slow load could start a round over the title image.** With the first arena request held, pressing Start or Enter showed hearts, ammo and touch controls on the menu scenery. The simulation was waiting, but input could queue. The briefing now waits for the stage and tank images, leaving the menu exit available. A failed request exposes **Retry loading**. The regression held the stage, attempted Enter, returned an HTTP 503 for a tank sheet, retried and cleared the room with a tap.
2. **Fast built detailed vehicle models it never drew.** On a five-room sample repeated three times, the median synchronous setup time fell from 140.7 ms to 17.2 ms. The new code constructs these meshes on first use of Fine. Both paths still use the same turret clearance and recoil. Fast briefing screenshots of stages 1, 8 and 11 matched the release byte for byte at 1280 × 720.

The timing probe calls the local stage selector and measures the synchronous portion of setup, excluding the asynchronous image decode and download. It samples stages 1, 6, 8, 11 and 12 in order. A first switch to Fine can still incur model setup.

## What the player sees

- **Public baseline.** On [the live game](https://clay-tanks.vercel.app/), the menu loaded and a real browser click cleared Stage 1. Menu and briefing captures matched the local release exactly. Both result screens showed the same clear, with a small pixel difference. Chromium rejected the certificate chain in this environment on the first attempt. A separate system-trust request verified TLS and returned HTTP 200. The anonymous browser check allowed certificate errors in an isolated context restricted to GET requests on that origin. Normal browser trust on another device remains unverified.
- **Release evidence.** The 14.23 s silent clip is a 1280 × 720 browser recording through the ordinary root page. It shows the opening, two reflected hits in Split Pea and breaking cover in Jam Sandwich. The separate release gallery uses the localhost stage selector for later rooms. The original victory and fully unlocked gallery screens use outcome shortcuts.
- **Classic replay.** A clean browser opened the ordinary local root, selected Classic, cleared all 12 missions in order without dying, reached the victory screen and found all 12 Practice choices enabled after reload. This run uses no game test hooks, preloaded progress, stage jumps or fabricated outcomes. It uses Playwright mouse and keyboard events from a recorded input sequence, with controlled animation timestamps. The final replay victory and selection images come from this run.

## Pacing evidence

The simulation controller ran six independent Practice trials per room. It has perfect state information, fixed reaction intervals and no special game actions. Total results were 54 clears and 18 deaths, with zero timeouts. The browser replay uses the fastest winning input sequence for each room, for 61.275 s of scheduled simulation input in total. The table gives that sequence length in seconds, excluding briefings and transitions. These are machine results and do not estimate human clear times.

| Stage | Clears / 6 | Deaths | Replay seconds |
| --- | ---: | ---: | ---: |
| 01 · First Press | 6 | 0 | 1.68 |
| 02 · Split Pea | 6 | 0 | 3.75 |
| 03 · Jam Sandwich | 6 | 0 | 3.57 |
| 04 · Drip Drop | 6 | 0 | 4.05 |
| 05 · Lily Steps | 6 | 0 | 4.33 |
| 06 · The Labyrinth | 4 | 2 | 6.47 |
| 07 · Sugar Drift | 6 | 0 | 4.13 |
| 08 · Snow Fence | 2 | 4 | 6.58 |
| 09 · Cold Snap | 3 | 3 | 5.80 |
| 10 · Ochre Quarry | 6 | 0 | 4.38 |
| 11 · The Kiln | 1 | 5 | 9.38 |
| 12 · Last Impression | 2 | 4 | 7.17 |

## Reproduce the checks

Use Node 22.12+ or 24 and Chromium. See the README for browser selection.

```sh
npm ci
npm run build
npm test
npm run balance
npm run replay
npm run loading
npm run window
npm run smoke
npm run touch
npm run profile
```

Keep `tests/fixtures/classic.json` fixed when comparing builds. Its rows store the 120 Hz tick, horizontal and vertical directions, mouse X and Y at 1280 × 720, fire and mine flags. Only use `npm run balance -- --record` to deliberately regenerate it after reviewing gameplay changes. The replay drives the browser with the checked-in inputs, independent of the solver. Its virtual clock is unsuitable for performance measurements. The separate profile and smoke measurements use real time.

## Browser and simulation coverage

- All 21 unit tests passed. They exercise collision and ricochet math, AI, mines, friendly and returning shots, lives, progression, saves and reset behavior. The simulation trials above are separate from the browser results.
- Real-time desktop checks include a normal opening click, two bank shots, WASD, arrows, pause, restart, three mine deaths, game over, Practice retry, persistence and reset, fullscreen, a Fast/Fine switch and fallback with WebGL 2 disabled. The existing smoke suite uses localhost state inspection and shortcuts for later screenshots and victory. The full replay independently checks actual progression. A screenshot check originally read the state after PNG encoding, by which point Stage 1 had cleared. It now checks the active stage and in-flight pellet before capture.
- A separate browser pass checked output gain before mute, at zero after reload, and after unmute. It used a 1.25 device scale, a 125% visual zoom cycle followed by reset, tall and wide resizes, mouse-wheel scroll and a held-fire clear with side margins. The zoom check used Chromium emulation. An initial single shot after the viewport checks did not clear the room in time. This test now holds fire for 660 ms so one intercepted pellet cannot halt it. The ordinary first-click test remains separate. Listening quality was not evaluated.
- Touch emulation at 844 × 390 CSS pixels, 2× density, exercised simultaneous steering and aiming, one shot on release, touch cancellation, rotation, restart, a simulated blur with both contacts down, no stray shot or scroll, and the mine button. At 568 × 320, buttons fit but the Practice Back target was only 21 CSS pixels tall. That small-screen check was visual.

## Environment and priorities

Linux headless Chromium 156.0.8078.79, Node 24.22.3, two-CPU quota, ANGLE SwiftShader software graphics. In 2.15 s samples on stage 12 at 1280 × 720 while driving and firing, Fast drew about 59 fps before and 60 fps after. The 95th-percentile frame interval measured 23.1 ms before and 18.4 ms after. A short sample cannot establish a sustained performance gain. The clear improvement is in synchronous setup.

1. Check touch target size and safe areas in landscape Safari on a real iPhone, including an interruption during aiming. Test the small Back button before changing the menu.
2. Ask first-time players to try Snow Fence and The Kiln. The scripted driver struggled more in The Kiln than in the finale. Leave difficulty unchanged pending human play.
3. Profile Fine and transitions on real graphics hardware. Listen to simultaneous impacts on speakers and headphones. No physical GPU, physical iPhone, human campaign run, gamepad or Safari result is claimed.

## Method references

The pass used [OpenAI's browser playtest guide](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md) for screenshot review, [Krafton's A2Z GameSpec-Bench](https://github.com/krafton-ai/a2z-gamespec-bench) for repeatable scenario checks, and [Anthropic's long-running agent notes](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) for isolated changes and reproducible handoff. All checks here were written for this game.
