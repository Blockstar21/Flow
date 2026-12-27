# Fire on a realistic body (trial)

Fire rebuilt on a real human body with motion-captured movement, as a trial for the other fighters.
Only the trial page uses it: `/fire/` (built by `tools/build-pages.py`, own online room prefix `fire-`), or any page with `?realfire` in the address (for example `/vr/?realfire` on a Quest). The live game keeps the old Fire.

## Where things come from
- **Body:** `human/` is a reduced copy of the MakeHuman base mesh, macro targets and default skeleton weights, CC0 1.0 (see `human/LICENSE.txt`), taken from the Faultborn repository, which made the same copy.
- **Moves:** CMU Graphics Lab Motion Capture Database, http://mocap.cs.cmu.edu, via Bruce Hahne's BVH conversion (cgspeed), read from the GitHub mirror una-dinosauria/cmu-mocap. Terms, from its READMEFIRST.txt: "This data is free for use in research and commercial projects worldwide." CMU asks for this acknowledgement, shown on the trial page: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Clips used: 139_02 (shifting weight, calm idle), 16_15 (walk), 143_01 (run), 16_01 (jump and landing). The raw .bvh files are not kept in the repo; `public/fire/moves.json` holds only the retargeted cuts.

## How it is built
- `skel.mjs`: Fire's own rest skeleton. Joints sit at the body's joints; bone axes are the game skeleton's (Mixamo), so the game's pose code works unchanged. Each bone carries its T-pose offset (`p`) and its turn in the body's rest pose (`qb`).
- `bake.mjs` + `cloth.mjs`: the body (welded, weights mapped onto the game's bones, the spine split three ways, collarbones and toes added), the face painted into the skin colour, the eyes, and the outfit cut from the body's own skin or measured round it (hood, tunic, split skirt, belt, sash, bracers, boots with a smoothed last, bronze shoulder guard). Skin under clothes is dropped. Writes `public/fire/fire.bin` and a lighter `fire-lite.bin` (phones, low graphics, the Quest page).
- `bvh.mjs` + `clips.mjs`: reads BVH, retargets by world turns measured from each file's frame-one T-pose, finds loop points, faces each clip forward, keeps it on the spot, writes `public/fire/moves.json` (30 frames a second).
- `anal.mjs` prints per-frame numbers for picking cuts; `dump.mjs` writes every file in full to `public/fire/dbg.json` for `public/fire/view.html` (local tools, not shipped).
- Rebuild: `npm i three@0.147.0 meshoptimizer@0.20.0` somewhere above this folder (or link node_modules here), then `node bake.mjs` and `node clips.mjs <folder of .bvh files>`.

## In the game
- `public/fire/fire.js` loads the body and moves, makes the material (skin, cloth, lining, leather, wool, bronze, eyes, boots, sash, with fine surface detail and the same back-light fill as the other fighters) and binds the body to Fire's clone of the game skeleton. Skins and mastery colours tint the cloth, trim, sash and glow; Team colors puts the team colour on the sash.
- In `index.html`: `REALFIRE`, `loadFire()`, `STYLE_REAL` (no bob, no forced guard), and in `makeBody`/`animate` the real body's Idle, Walk, Run and Jump clips. Everything else (casts, block, hits, knockdown, getting up, win poses, strafing twist, breathing) is still the game's own pose code, now acting on the real body. `gearUp` skips the old kit for it.
