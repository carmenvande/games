# Neon Flow ⚡

A polished, cyberpunk-themed Flow Free style puzzle game. Connect matching energy nodes to complete circuits. Every cell must be filled. Paths cannot cross.

## Play Now

**Live demo:** https://carmenvande.github.io/games/arcade/neon-flow/

Or run locally — open `index.html` directly in any modern browser, or serve with a static server:

```bash
# Python 3
python3 -m http.server 8000

# Then open http://localhost:8000
```

## How to Play

### Goal
Connect all pairs of matching colored energy nodes by drawing paths between them. Fill **every cell** on the grid. Paths cannot cross or overlap. Complete the circuit in as few moves as possible for a **Perfect** rating.

### Controls

| Action | Mouse / Touch | Keyboard |
|--------|---------------|----------|
| Start path | Click/tap a node | Navigate with `↑↓←→`, press `Enter`/`Space` on a node |
| Extend path | Drag from node across cells | `↑↓←→` to move cursor, `Enter`/`Space` to extend |
| Complete path | Release on matching node | `Enter`/`Space` on matching node |
| Cancel path | Click elsewhere / `Esc` | `Esc` |
| Undo last segment | — | `U` |
| Restart circuit | Restart button | `R` |
| Hint | Hint button | `H` |
| Toggle sound | Speaker icon | `M` |
| How to play | "How to Play" button | `?` (Shift+/) |

### Rules
- Connect **matching colored nodes** (each color appears exactly twice)
- Draw paths **orthogonally** (up/down/left/right — no diagonals)
- Paths **cannot cross** or overlap other paths
- Paths **cannot pass through** other nodes
- **Every cell** must be filled to complete the circuit
- Fewer moves = better rating

### Scoring & Ratings
| Rating | Criteria |
|--------|----------|
| **Perfect** | Minimum moves (exactly grid size × grid size) |
| **Efficient** | ≤ Best + 10% |
| **Complete** | Circuit closed |

Your **best move count** for each circuit is saved locally.

### Game Modes
- **10 Circuits** — Hand-crafted puzzles from 5×5 to 9×9 grids, 3–8 color pairs
- **Endless Grid** — Procedural puzzles with increasing difficulty (5×5, 7×7, 9×9)

### Keyboard Navigation
The game supports full keyboard play:
1. Arrow keys move the cyan focus cursor
2. Press `Enter` or `Space` on a node to start a path
3. Arrow keys extend the path; `Enter`/`Space` confirms each step
4. Press `Esc` to cancel the current path
5. Press `U` to undo the last segment

## Features
- ✅ 10 hand-crafted levels + infinite procedural mode
- ✅ Mouse, touch, and full keyboard support
- ✅ Responsive design (desktop & mobile)
- ✅ Sound effects (Web Audio API, toggleable)
- ✅ No dependencies — pure HTML, CSS, JS
- ✅ Works offline (open `index.html` directly)
- ✅ Accessible: ARIA labels, focus states, reduced-motion support
- ✅ Progress persistence (localStorage)
- ✅ Cyberpunk/neon visual theme with glow effects

## Browser Support
Any modern browser with ES6 support:
- Chrome 60+, Firefox 54+, Safari 11+, Edge 79+

## Development
No build step required. Edit files directly:
- `index.html` — Structure
- `styles.css` — Styling (CSS custom properties for theming)
- `js/game.js` — Game logic, levels, input handling

## Testing
Run the Playwright smoke test:

```bash
cd arcade/neon-flow
python3 test/smoke.py
```

Screenshots saved to `/tmp/opencode/neon-flow/`.

## Level Design Notes
Levels progress from simple 5×5 grids (3 pairs) to complex 9×9 grids (8 pairs). Each level has a "par" equal to the total cell count — achieving this yields a **Perfect** rating. The endless mode generates solvable puzzles using a seeded random algorithm.

## License
MIT — Feel free to use, modify, and share!