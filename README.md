# Aura Flow

An elemental arena game in the browser: 3v3, 2v2 or 1v1, with bots, on the same screen, or online with friends using a room code.

- `src/` is the game's source, in 12 parts. Start with `src/README.md`.
- `tools/build-pages.py` joins `src/` into the pages in `public/`. Run it after every change.
- `public/` is what players get (three.js r147, the animated character model and the built pages).
- `server.js` serves the game and relays online rooms over WebSocket at `/ws`. `ranked.js` runs ranked play.

Run locally: `npm install && npm start`, then open http://localhost:3000.
