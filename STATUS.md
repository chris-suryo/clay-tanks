# Clay Tanks 0.4

This release adds the workshop menu, sculpted unlocks, a vertical tally, mission-clear brass cue and browser-local Continue and checkpoint options. Wall overlays use silhouettes from the rendered stage models. Background music remains under review. See [QA](QA.md) for verification and [README](README.md) for play instructions.

---

## Archive · 0.3

# Clay Tanks 0.3

The 20-mission campaign and Garage run in the browser. See [README](README.md) for controls, builds and local saves. [QA](QA.md) separates automated checks from hardware testing.

---

## Archive · 0.2 only

# CLAY TANKS · prototype v0.2

Tested on December 28, 2026. The game runs entirely in the browser. The repository contains the editable source, pre-rendered art and tests. Run `npm run build` after installation to create the static site.

For the subsequent local QA candidate, including the complete automated browser playthrough, see [QA.md](QA.md). The results below describe the original release.

## Playable scope

- Classic has 12 handcrafted arenas, three starting lives, spare lives, intermissions, retries, game over and victory. Practice saves access to stages reached in Classic. Local settings and learned briefing hints persist across reloads. A reset with confirmation is available.
- The four sets are garden, rain, snow and sand. The camera keeps a fixed overhead orthographic view of the entire 20 × 12 playfield. The Labyrinth uses connected walls, Snow Fence uses offset solid and cracked rows, and Ochre Quarry has open fire lanes across pits that block tank movement. Lily Steps and The Kiln have asymmetric cover.
- Turret aim stays independent of the tracks. Tanks can reverse and slide along walls. Four player pellets and two mines can be active. Shots collide with each other, ricochet and can hit the shooter or another tank of the same team. Enemies include stationary sentries, pursuers, evasive tanks and double bouncers with a bank-shot aim routine.
- Briefings hide learned tips. Controls are in Pause and Settings. A yellow marker identifies the player. Elongated clay pellets and subtle trails use the original pellet collision size. Treads fade, cracked blocks squash into rubble, and smoke changes shape at a lower cadence. Shake moves the image only. Set it to zero to disable it.
- Original 3D models and a generated clay surface are included. The static background is rendered from the artwork in the project. Fine uses live WebGL 2 for moving objects. Fast uses Canvas 2D with 32 hull directions and 96 turret directions from the same sculptures. Aim and shot trajectories stay continuous in both. The fixed-step simulation runs at 120 Hz of game time, with a 120 ms catch-up cap to avoid giant jumps after stalls.

## What was checked

1. TypeScript and Vite built successfully. All 21 Node tests passed. They cover face and corner hits, repeated contacts, sliding, spawn clearance, hazards, returning and friendly fire, shot limits, AI behavior, first-stage clears, save validation, tip history, pause, retries, unlocks, game over and victory.
2. The scripted player used normal simulation inputs for six independent Practice trials per room. It uses exact positions and regular reaction intervals. These counts show that the rooms can be cleared individually. They cannot predict human difficulty or establish a full Classic clear in one run.

| Stage | Name | Clears out of 6 | Fastest simulated clear |
| --- | --- | ---: | ---: |
| 01 | First Press | 6 | 1.7 s |
| 02 | Split Pea | 6 | 3.7 s |
| 03 | Jam Sandwich | 6 | 3.6 s |
| 04 | Drip Drop | 6 | 4.0 s |
| 05 | Lily Steps | 6 | 4.3 s |
| 06 | The Labyrinth | 4 | 6.5 s |
| 07 | Sugar Drift | 6 | 4.1 s |
| 08 | Snow Fence | 2 | 6.6 s |
| 09 | Cold Snap | 3 | 5.8 s |
| 10 | Ochre Quarry | 6 | 4.4 s |
| 11 | The Kiln | 1 | 9.4 s |
| 12 | Last Impression | 2 | 7.2 s |

3. The production browser check starts at the ordinary root URL and clears the first stage with a click. The second pass uses a localhost-only QA query to read state and project coordinates. Real mouse and keyboard events clear stages 1 and 2, including two bank shots after resizing. Three self-triggered mines exercise game over. The checks include WASD and arrows, pause, simulated blur, restart, Practice unlock and retry, sound and shake persistence, fullscreen API entry and exit, data reset and WebGL fallback.
4. The browser shortcuts explicitly select stages for screenshots and remove opponents in the finale to inspect the victory transition. They are available only with the exact query `?qa=1` on localhost or 127.0.0.1. A fresh browser context keeps test progress separate from real saves.
5. The touch suite emulates a landscape viewport of 844 × 390 CSS pixels at 2× density. It clears the opening stage with a tap and exercises two simultaneous pointers, release to shoot, cancellation, pause, a portrait rotation and return to landscape, a mine and dismissed tutorial controls.

## Environment and limits

Headless Linux Chromium 156.0.8078.79, Playwright 1.56, Node 24.22.3 and a two-CPU quota. The GPU renderer reported ANGLE Vulkan SwiftShader. Performance numbers below sample a quiet stage 2 at 1280 × 720. They count rendered animation frames in a short interval and do not guarantee a particular frame rate during combat.

- Fast drew 180 frames in 3.000 seconds, about 60 fps.
- Fine drew 17 frames in 2.519 seconds, about 6.7 fps on this software renderer. Use Fast for software rendering. Fine targets a hardware GPU.

Browser automation covered the controls. There was no human campaign playthrough, hardware GPU measurement, physical iPhone or Safari test, cross-browser certification or listening test on speakers. No gamepad support. Keep the same local origin for saves. A browser that blocks storage keeps only temporary state. See BACKLOG.md for the next playtests.
