# Clay Tanks · After hours
This preview branches from Alpha 2.2. Use landscape Safari or a desktop browser.
Classic begins a run. Continue restores an attempt or checkpoint on this origin.
Missions selects a practice room and offers New run during a saved campaign.
The move across the bench occurs after Classic 05 with normal motion enabled.

## Run and verify
Use Node 22.12+ and npm ci, then npm run dev. Production uses npm run build.
With local Chromium available, run npm test, npm run balance, npm run replay,
node tests/phone.mjs, node tests/interruption.mjs, node tests/mix.mjs and node tests/workbench.mjs.
The recorded replay uses input events and controlled frame time. The interruption,
workbench and audio probes use localhost-only QA hooks to force specific outcomes.
Regenerate input fixtures after intentional physics changes with npm run balance -- --record.
The balance bot sweeps 48 reaction patterns. Results do not predict human win rates.

## Art
The mat is procedurally drawn with node tests/mat.mjs. Regenerate model layers
and arena plates with node tests/bake.mjs hero sheets 0 1 2 3 4 5 6 7 8 9.
Bungee and Outfit are locally served under their included OFL licenses.
The intro layers rendered parts from the game over a static bench.
The rooms retain Alpha 2.2 layouts expanded to 30 by 17 units.
Chapters 3 and 4, interactive props and native iOS packaging are future work.
