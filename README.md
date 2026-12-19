# Aura Flow

A 2v2 elemental arena game in the browser. Pick earth, fire, air or water and fight with bots, split-screen with a controller, or online with friends using a room code.

- `public/` is the game (three.js r147, animated character model).
- `server.js` serves the game and relays online rooms over WebSocket at `/ws`.

Run locally: `npm install && npm start`, then open http://localhost:3000.
