# Clay Tanks | public beta audit

**Hold the public beta for device verification.** The local candidate fixes several ways to lose control of a run. This is a browser lab result. This revision has no verified real iPhone, iPad or hardware GPU result.

## Evidence and exclusions

| Check | Passed | Failed | Skipped or blocked |
|---|---:|---:|---:|
| Node tests | 32 | 0 | 0 |
| Classic browser replay, rooms | 20 | 0 | 0 |
| Chromium flow, touch, loading and window scripts | 4 | 0 | 0 |
| Touch layout profiles | 3 | 0 | 0 |
| Fault and lifecycle probes | 13 | 0 | 1 |
| Playwright WebKit flow | 0 | 0 | 1 |

The clean runtime checkout built and passed the Node suite, replay and four browser scripts. A second Node run added last-life branches to the replay test. Each of 20 saved briefings was reloaded twice, then a separate copy lost its final life and rewound to 1, 6, 11 or 16 with three lives, correct prior tally and intact unlocks. No duplicate rewards were observed. Tests also exercised single-use pickups, enemies, restarting, malformed hats, Practice isolation and 160 deterministic input streams of 720 steps across the campaign. Synthetic play demonstrates reachability only.

- **Ordinary entry.** Chromium keyboard and mouse replay used a controlled frame clock and Next stage. Victory persisted all 20 Practice unlocks. Real-time flow separately verified Garage, top hat, countdown, auto advance, cancellation and Continue at 02. Tests also covered held loading, failed sprite and Retry, sound gain and mute persistence, 1.25 DPR, 125% zoom, resizing and held fire. The stale-script recovery cleared room one without exposing the QA hook. Local state inspection requires loopback and the exact QA query.
- **Touch.** Chromium emulated 844 × 390 with 47 px side and 21 px bottom insets, 1180 × 820 and 694 × 552 with 20 px bottom, all DPR 2. Toolbar simulation removed 54 px of height. No clipping or scroll reported across seven screens per profile. Two-thumb motion/aim/release, pointer cancellation, lost capture, rotation during input, portrait guard, blur and Mine passed across the touch and layout probes.
- **Faults.** Chromium handled blocked storage and quota with a warning, legacy saves with reload during play, malformed data, denied audio, audio suspension and gesture resume, both GL loss points, stale script, reduced motion, keyboard navigation and synthetic freeze and pagehide. A real second-tab/CDP attempt delivered no lifecycle events in headless Chromium, so that case was skipped. The old-save fixture originally wrote over every reload and the first multi-tab harness used a single-page context. Corrected both harness errors. Neither is counted as a product defect.
- **Unavailable.** Playwright WebKit build 2215 could not start because seven host libraries were absent. No system packages were installed. No Safari, real background suspension, hardware rendering, full-device audio or human playtest result.

## Matched Mission 20 measurements

Chromium 156.0.8078.79 on Linux with two CPU-equivalents, Canvas Fast and SwiftShader Fine, 960 × 540 DPR 1, seed 24377, shake 70. Three separate browser launches per build. Each cell gives median (min–max). Startup includes fonts on loopback, with fresh browser cache then reload, without clearing the OS cache. Fast loads first, Fine re-enters the same scene. Compare within each row. After ten warm-up frames, sample 72 native frame intervals with held fire and fixed simulation time. CPU is summed browser-process-tree seconds per sample. Heap is post-GC JS only. No claim about native texture bytes, network latency or device FPS.

| Measurement | bf03c42 | Candidate | Change |
|---|---:|---:|---:|
| New profile, ms | 1054 (1007–1131) | 1201 (1085–1561) | +13.9% |
| Reload, ms | 530 (514–605) | 599 (541–599) | +13.0% |
| Fast scene load, ms | 1885 (1749–1956) | 1968 (1675–2552) | +4.4% |
| Fast p50 ms | 16.6 (16.6–16.7) | 16.6 (16.6–16.7) | +0.0% |
| Fast p95 ms | 19.4 (18.1–19.9) | 19 (18.4–25.3) | -2.1% |
| Fast over 50 ms / 72 | 0 (0–0) | 0 (0–0) | — |
| Fast CPU seconds | 1.17 (1.15–1.23) | 1.25 (1.16–1.28) | +6.8% |
| Fast JS MB | 3.16 (3.16–3.17) | 3.17 (3.17–3.17) | +0.3% |
| Fine scene load, ms | 317 (315–321) | 411 (395–546) | +29.7% |
| Fine p50 ms | 195.1 (193.5–199.3) | 204.2 (200.5–209.5) | +4.7% |
| Fine p95 ms | 247.6 (238.9–252.9) | 271 (259.6–293.2) | +9.5% |
| Fine over 50 ms / 72 | 71 (71–71) | 71 (71–71) | +0.0% |
| Fine CPU seconds | 28.03 (27.98–28.35) | 30.44 (29.76–30.84) | +8.6% |
| Fine JS MB | 5.05 (5.04–5.05) | 5.06 (5.05–5.06) | +0.2% |

**Watch Fine and loading.** Fast p95 improved by 0.4 ms. Fine p95 rose 9.5%, near the 10% investigation threshold. Fine re-entry increased 94 ms, new-profile startup 147 ms and reload 69 ms. The short, sequential samples cannot establish causation. Fine consistently needed about 68 WebGL draw calls and 76,049–76,063 triangles per frame in both builds, using drawElements and drawArrays instrumentation. Fast recorded no GL draws. Neither p95 crossed the 10% trigger and neither post-GC median grew by 20%. Fine missed the frame budget on software rendering in both versions. Retain Fast by default there. Repeat with alternating build order on a hardware GPU before changing assets or shaders.

**Ten-minute resource check.** The four-fix baseline ran for 602.4 seconds at 844 × 475, cycling ten scenes across 166 visits, 72 restarts and 83 menu/Garage visits. No page errors. From visit 10 to finish, retained JS heap was 3.78 → 3.78 MB with 112 DOM nodes, 15 images and one cover sheet. One key/mouse-to-next-frame probe exceeded 500 ms (706 ms maximum) during concurrent jobs. This includes automation and scheduling delay. Repeat on hardware before treating it as game input latency. The candidate got a separate 20-scene retention check, not another ten-minute run.

**Candidate retention follow-up.** The first audit rose from 2.45 MB at scene 1 to 2.96 at scene 20 (+20.8%), crossing the investigation trigger between different scenes. A second process cycled all 20 scenes four times. The same scene 20 measured 2.97 MB on every lap, and returns to scene 1 measured 2.85–2.86 MB. One cover sheet at every sample, down from 20 at the end of the original production audit. No continuing growth observed. These extra passes overlapped and were excluded from timing comparisons. To repeat, copy retention.mjs from the evidence ZIP into captures/ and run `node captures/retention.mjs`.

**Visual audit passed with one open P2.** Forced local placements in both modes covered the front rim, behind a wall, diagonal corner and in front of cover. No exposed floor stripe or track across the wall top appeared in those eight captures. The teal tank's wheels appear pink in Fast and tan in Fine. Fast filters the whole sprite. Preserve current art pending a separate tint review. The sculpted hat stayed attached. The Mission 8 pickup showed four hearts for four lives, previously three for four. These are staged comparisons, not exhaustive camera coverage.

## Scope and reproduction

- Live rollback point is `63a8faff33c92441022008da90ae0c3ffcf1121e`. The comparison baseline is the four-fix local branch at `bf03c42f8e3bf687204948e5baa64eabb2312652`.
- Local branch `qa/beta`. Runtime commit `4dc906c3f2f5774e2d733fc937be53f6838e10f8`. Subsequent QA-only changes document the run and distinguish a missing browser event from a failed pause. No push or deployment. Dependencies, maps, artwork, soundtrack, enemies and balance are unchanged.
- For a quick local trial, serve the included dist folder with `python3 -m http.server 4194 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:4194/ in a fresh profile. The local origin has separate progress. Classic → Start, clear the first room, reload and Continue. Use Garage to check the first unlock.
- To reproduce from source, use Node 22.12+ or 24, the project's locked packages and a Chromium installation. The runner used the same already-installed node_modules for both trees. In a fresh checkout run `npm ci` and `mkdir -p captures`. The Playwright scripts use CHROME_PATH or /usr/bin/chromium. Run the following separately, with no other jobs during comparisons.

```sh
npm run build
npm test
npm run replay
npm run flow
npm run touch
npm run loading
npm run window
node tests/faults.mjs
node tests/layout.mjs
node tests/audit.mjs
node tests/bench.mjs dist
ENGINE=webkit npm run flow
```

For the baseline, build bf03c42 in a separate worktree. Copy its dist to captures/base in the candidate. Use `node tests/bench.mjs captures/base`. The ten-minute baseline session used `node tests/soak.mjs 600` with bf03c42's dist and the new harness. This runs on loopback with fresh profiles. Never point these fault or stress probes at player data.

## Triage

| Priority | Reproduction and observed risk | Local response |
|---|---|---|
| P0 | Force WebGL context loss between context creation and the first frame. Three.js accessed null attributes, leaving only Graphics unavailable. | Start on Canvas when the context is already lost or renderer setup fails. |
| P0 | Deny AudioContext construction, then click Classic. The menu remained onscreen and navigation threw. | Isolate audio setup failure. Continue silently. Resume attempts that reject no longer create unhandled promises. |
| P0 | Serve an index referencing a retired JS chunk that returns 404. The loading screen stayed indefinitely. | A delayed Reload game link requests a fresh index only on user action. Successful recovery requires a reachable current deployment. Previously cached old HTML cannot gain the link retroactively. |
| P1 | Lose the WebGL context in active Fine play. The arena went blank but the player lost a heart. | Pause, drop pending inputs, switch to Fast, then require explicit resume. Recovery probe also restores the context and clears the mission. |
| P1 | At 1180 × 820 touch the Mine button two pixels below its upper edge. Pointer down/up landed on Mine, but click landed on the canvas. | Keep coarse-pointer buttons still during press. The same coordinate now delivers all three events to Mine and lays exactly one mine without firing. |
| P1 | Load malformed JSON on software graphics or an old profile lacking a valid quality flag. This silently selected Fine on a Fast-default device. | Pick the device default before save parsing. Respect valid explicit choices. |
| P2 | A fresh reduced-motion profile kept 70% impact shake. | Start at zero shake for that preference. Retain manually saved strength. Decorative movement still exists. |
| Lifecycle | Browsers can send pagehide or freeze independently of blur. | Cancel input and pause on either. Browser lifecycle delivery is distinguished from directly dispatched tests below. |

### Skeptical review

The strongest evidence is preservation of the simulation and its replay. Runtime changes sit around browser startup, rendering failure and UI events. A lost context inside an active game should never allow an invisible enemy to keep playing. Fast fallback depends on existing decoded sprites. A failed image still uses the briefing Retry path. An unavailable audio context leaves the game playable but silent for the session. A generic initialization catch can conceal an unexpected graphics fault. Inspect the browser console if Fine disappears on otherwise capable hardware. The local save is per origin, has no cross-tab concurrency protection and cannot survive unavailable storage.

For a first-time player the keyboard can start Classic and pause, but independent aiming and firing still require a pointer. There is no keyboard-only completion claim. Portrait intentionally shows a rotation guard, including on tablets. In split view users may need to widen the app. Small targets deserve human checks, especially the 16 CSS px range control, compact Practice labels and the steering stick near the bottom edge. Safe areas were simulated by substituting CSS inset values in the test response and resizing the viewport. This does not recreate Safari chrome.

## Actual-device gate

1. On an iPhone and iPad use two thumbs, tap Mine near the edge, resize or rotate, interrupt audio and background the app. Confirm pause, no stray shot, audio recovery, legible HUD and checkpoint reload.
2. On a hardware GPU compare Fast and Fine on Mission 20 and inspect foreground walls, especially an oblique approach with a hat. Check for flicker, input delay and long frames.
3. Have a new player find Continue, unlock a hat and try 8–9 and 17 before discussing difficulty. No boss-specific behavior exists in this build. The finale is a mixed wave.
