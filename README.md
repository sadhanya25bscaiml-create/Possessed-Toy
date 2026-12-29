# The Last Lullaby

A small, self-contained 2D horror game made with HTML, CSS, and vanilla JavaScript. No build step or package installation is required.

Level 1 is a single-screen training environment showing all four connected rooms. A three-step tutorial introduces movement, reading the 2×2 room tracker, and following the toy. The toy follows one slow, repeating room loop and will not chase or defeat the player, so there is no time pressure. Track three distinct toy visits to complete Level 1 and unlock Level 2.

## Play

Open `index.html` in a modern browser. For the best experience, turn on your sound and play in a dim room.

- **WASD** or **arrow keys** — move
- **F** — toggle the flashlight
- **Esc** — pause or resume
- **Enter** — advance the tutorial; start or replay; resume while paused
- **M** — return to the menu while paused or after a win/loss
- **Restart** — reset the game at any time

Watch the highlighted tracker cell and room name to identify the toy's location. In Level 1, enter its room for 100 points, once per distinct toy visit. Correct and incorrect room entries show animated feedback.

After completing Level 1, Continue starts Level 2. In Level 2, correctly track the toy on three distinct room visits, collect all three music-box pieces, and reach the exit within two minutes. The toy changes routes unpredictably and moves faster; moving room blockers collide with the player and toy. In either level, **F** toggles the flashlight; its beam can freeze the toy nearby. If caught or out of time in Level 2, press **Enter** to try again or **M** to return to the training menu.

The game uses explicit `MENU`, `PLAYING`, `PAUSED`, `WIN`, and `LOSE` states. The title, pause, and end screens follow the active state.

## Project structure

- `index.html` — game page and interface
- `css/` — responsive game styling
- `js/` — game loop, controls, and synthesized sound
- `images/` — original player and possessed-toy illustrations
- `audio/` — notes on the procedural audio implementation
