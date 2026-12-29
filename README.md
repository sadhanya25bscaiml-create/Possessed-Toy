# The Last Lullaby

A small, self-contained 2D horror game made with HTML, CSS, and vanilla JavaScript. No build step or package installation is required.

The canvas renders a four-room haunted house with connected doorways, aged walls, plank flooring, windows, furniture, cobwebs, and an unlockable exit. A live 2×2 room tracker detects and highlights the toy's current room. Its AI cycles through four patrol patterns across connected rooms, then switches to stalking or hunting when the player gets close; it navigates around furniture and freezes in the flashlight beam. The player and toy collide with room walls, furniture, and one another. The game uses a fixed-step 60 Hz loop with interpolated motion and high-DPI canvas scaling.

## Play

Open `index.html` in a modern browser. For the best experience, turn on your sound and play in a dim room.

- **WASD** or **arrow keys** — move
- **F** — toggle the flashlight
- **Esc** — pause or resume
- **Enter** — start or play again; resume while paused
- **M** — return to the menu while paused or after a win/loss
- **Restart** — reset the game at any time

Find all three music-box pieces to unlock the exit, then escape through the connected rooms. Keep the possessed doll in your flashlight beam to stop it from moving; if it catches you, the game is over.

Enter the room currently occupied by the toy to earn 100 tracking points. Points are awarded once per toy visit, and the total appears in the HUD.

The game uses explicit `MENU`, `PLAYING`, `PAUSED`, `WIN`, and `LOSE` states. The title, pause, and end screens follow the active state.

## Project structure

- `index.html` — game page and interface
- `css/` — responsive game styling
- `js/` — game loop, controls, and synthesized sound
- `images/` — original player and possessed-toy illustrations
- `audio/` — notes on the procedural audio implementation
