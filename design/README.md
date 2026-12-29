# Clay Tanks design lab

Preview branch only. Vercel builds the lab from this branch. The game build stays separate.
Run `npm ci && node design/build.mjs && python3 -m http.server 5738 --directory dist-design --bind 127.0.0.1`.
In another terminal run `node design/check.mjs` for Chromium interaction checks and
`node design/review.mjs` for five JPEG boards and individual PNGs in captures/.
Override CHROME to select a Chromium executable.

Press A–D to change direction, Esc for home or resume. Start with #C/Home/6 for the dark dock.
All ten maps are stills from the Alpha 2.2 QA build (tests/lab-stills.mjs).
The HUD and pause menu are simulations. Settings reset on reload.
Menu art uses the existing workshop and two new renders of the game models (tests/bake.mjs lab).
Latin webfonts are local Fontsource releases, with SIL Open Font Licenses in public/licenses.
