# Aura Flow source

All of the game's code is here, sorted into 12 parts. `python3 tools/build-pages.py` joins it into the pages in `public/`.
**Edit the files here, never `public/index.html` or the pages made from it.** They are built files.

| Part | What lives there |
| --- | --- |
| `core/` | Shared helpers, device and graphics level, renderer, match state, rounds, practice and tutorial, main loop, start-up |
| `characters/` | The fighters: body, outfits, armor, the new realistic bodies, movement, lock-on |
| `combat/` | Projectile hits, hit-stop, counters, grabs, clashes, combo meter, team combos |
| `abilities/` | Casting, specials, walls, towers, shields, strikes, travel forms, press buffering |
| `elements/` | The 12 elements and their numbers, matchups, and how elements react with each other and the arena |
| `animation/` | Poses and motion, wins and entrances, hands and cloth, cameras |
| `vfx/` | Particles, lights, impacts, footprints, trails, ultimates, screen effects, sound and music |
| `arena/` | Sky, realms, floors, ruins, rooms, plants, weather, power-up orbs |
| `ai/` | What bots notice and what they decide |
| `online/` | Rooms, keeping players in sync, ranked, quick match |
| `ui/` | HUD, menus, settings, help, keyboard, touch, controller and headset controls, styles |
| `progression/` | Saves, accounts, levels, mastery, unlocks, rewards, story campaign |

Plus `page.html` (the page itself: head, menus and HUD markup) and `load-order.txt`.
The first line of every file says what it is for: `head -qn1 src/*/*.js`. To find a function: `grep -rn "function updateProjs" src`.

Three things in the list didn't have a part of their own, so: sound is in `vfx/`, controls are in `ui/`, and story progress is in `progression/`.

## Changing something

1. Edit the file in `src/`.
2. Run `python3 tools/build-pages.py`. It writes the main, `/vr/`, `/demo/`, `/fire/` and `/next/` pages.
3. Test, then commit `src/` and `public/` together. The site serves `public/` as committed; nothing is built on the server.

`public/fire/fire.js`, `public/post.js`, `server.js` and `ranked.js` are separate files as before.

## Adding a file

Create it in the right part, start it with a one-line comment that says what it is for, and add it to `src/load-order.txt`.
The build stops if a file is missing from that list.

## How the files fit together

The build joins the files in the order of `load-order.txt` into one script inside one `{ ... }` block. So:

- Every file sees every other file's names. There is no import or export.
- Functions written as `function name() {}` work from anywhere, whatever the order.
- A `const`, `let` or `class` exists only after its own file. Code that runs while the game loads (not inside a function) must come after what it uses.
- A `const`, `let` or `class` name can be used once in the whole game. The build stops if two files use the same one. It does **not** notice two `function`s with the same name: the later one wins, so search before naming one. (`slabGeo` in `arena/dressing.js` is already written twice; the later one is what runs.)

It is one script on purpose: the page loads the same way as before on phones and on the older Quest browser, and no file can be missing or out of date on a player's device.

## When the build stops

- *"public/index.html was edited by hand"*: someone changed the built page. Copy the change into `src/`, then build with `--force`.
- After a merge conflict in `public/*.html`, take either side and build with `--force`. Conflicts in `src/` are the real ones.
- `python3 tools/build-pages.py --check` changes nothing and says whether the pages match `src/`.

A browser error gives a line number in the built page. Scroll up from it to the nearest `// ==== src/... ====` line to see which file it came from.
