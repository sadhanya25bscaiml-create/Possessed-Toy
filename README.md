# The Last Lullaby

A small, self-contained 2D horror game made with HTML, CSS, and vanilla JavaScript. No build step or package installation is required.

The canvas renders a haunted nursery with aged walls, plank flooring, windows, furniture, cobwebs, and an unlockable exit door. It uses a fixed-step 60 Hz game loop with interpolated motion and high-DPI canvas scaling.

## Play

Open `index.html` in a modern browser. For the best experience, turn on your sound and play in a dim room.

- **WASD** or **arrow keys** — move
- **F** — toggle the flashlight
- **Esc** — pause or resume
- **Enter** — start or play again; resume while paused
- **M** — return to the menu while paused or after a win/loss
- **Restart** — reset the game at any time

Find all three music-box pieces to unlock the nursery door, then reach the exit. Keep the possessed doll in your flashlight beam to stop it from moving; if it catches you, the game is over.

The game uses explicit `MENU`, `PLAYING`, `PAUSED`, `WIN`, and `LOSE` states. The title, pause, and end screens follow the active state.

## Project structure

- `index.html` — game page and interface
- `css/` — responsive game styling
- `js/` — game loop, controls, and synthesized sound
- `images/` — original possessed-toy illustration
- `audio/` — notes on the procedural audio implementation
