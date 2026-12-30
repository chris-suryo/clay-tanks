# Art, audio and design notes

Clay Tanks is a working title for an independent prototype. The campaign, code, models and art were created for this project. There is no affiliation with the makers of the games listed below or with other projects that use this title.

## Design references

For arcade pacing, independent turret control, rebounds and one-hit stakes, I consulted the [Nintendo Wii Play guide](https://www.guiasnintendo.com/2a_WII/wii_play/wii_play_sp/tanques.html), [StrategyWiki's gameplay notes](https://strategywiki.org/wiki/Wii_Play/Tanks%21) and the [description of a tool-assisted gameplay example](https://www.youtube.com/watch?v=aH-17t033K8). The reference was the feel of small, readable tactical rooms. I also checked the [Brightsoo mission index](https://brightsoo.com/tanks/missions/) for examples of how cover and distinct movement lanes shape progression. All 25 room layouts and balancing values in this project were authored for this build.

[OUI TANK by AurelienPautet](https://aurelienpautet.itch.io/ouitank) inspired the impact feedback. In this game, impacts add a short, decaying screen displacement to the scenery and vehicles while the cursor, HUD, aiming transform and collision simulation stay fixed.

## Included work

- The Kiln and Sovereign loops (kiln.mp3 and king.mp3) are original OpenAI Sound instrumentals generated for Alpha 4 and edited for in-game looping.

- All sculpture geometry, glyph paths, diorama layouts, texture fields, lighting, material variations, animation logic and the icon were built in code for this project. The lettering uses fused stroke volumes. The clay shader combines procedural grain, marbling and partial whorls. The stage plates use an orthographic camera, depth-based contact shading and cast shadows.
- The new workshop backdrop (menu.webp) is an original OpenAI image generation based on the selected concept. Stage images, wall silhouettes, accessories, pickups and turntable sheets are renders from the included art tool. The menu and fixed scenery are rendered once. Game objects use live 3D or rendered angle frames.
- Short, original Web Audio effects use envelopes, pitch sweeps and filtered noise. The short original mission-clear brass cue (clear.mp3) was generated with OpenAI Sound. Tin Parade (march.mp3) and Night Shift (pulse.mp3) are original instrumentals generated for Alpha 2.2 with OpenAI Sound, trimmed and crossfaded into local 20-bar loops.
- Three.js is distributed under the MIT license. The Fontsource Latin subsets use Apache 2.0 for Chewy and the SIL Open Font License 1.1 for Russo One and Fredoka. The notices in [public/licenses](public/licenses) are copied into the site at build time. They apply to their respective dependencies.
- TypeScript, Vite, Playwright, tsx and Prettier are development tools. See the lockfile for dependency versions.
