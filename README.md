# The Last Lullaby

A small, self-contained 2D horror game made with HTML, CSS, and vanilla JavaScript. No build step or package installation is required.

Level 1 is a single-screen training environment showing all four connected rooms. The toy cycles through four patrol patterns but will not chase or defeat the player, so there is no time pressure. A live 2×2 room tracker highlights its current room. Player and toy collide with room walls, furniture, and one another.

## Play

Open `index.html` in a modern browser. For the best experience, turn on your sound and play in a dim room.

- **WASD** or **arrow keys** — move
- **F** — toggle the flashlight
- **Esc** — pause or resume
- **Enter** — start or play again; resume while paused
- **M** — return to the menu while paused or after a win/loss
- **Restart** — reset the game at any time

Watch the tracker and enter the toy's current room for 100 points. Correct and incorrect room entries show animated feedback. Press **F** to freeze the toy in the flashlight beam.

Enter the room currently occupied by the toy to earn 100 tracking points. Points are awarded once per toy visit, and the total appears in the HUD.

The game uses explicit `MENU`, `PLAYING`, `PAUSED`, `WIN`, and `LOSE` states. The title, pause, and end screens follow the active state.

## Project structure

- `index.html` — game page and interface
- `css/` — responsive game styling
- `js/` — game loop, controls, and synthesized sound
- `images/` — original player and possessed-toy illustrations
- `audio/` — notes on the procedural audio implementation
