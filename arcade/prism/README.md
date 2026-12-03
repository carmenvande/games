# Prism

A tiny browser puzzle about placing optical elements to guide colored laser beams from sources to matching targets.

## Play Now

**Live demo:** https://carmenvande.github.io/games/arcade/prism/

Or run locally — open `index.html` directly in a modern browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

No install step, build step, account, or external assets required.

## Controls

### Mouse / Touch
- **Click / tap** an element in the palette to select it
- **Click / tap** an empty cell to place the selected element
- **Click / tap** a placed element to remove it
- **Right-click / Shift-click** a placed element to rotate it (mirrors, splitters, filters)
- **Drag** not required — just click to select, click to place

### Keyboard
- `1`–`5` — Select element (Mirror, Splitter, Prism, Filter, Block)
- `↑` `↓` `←` `→` — Move cursor on the board
- `Enter` / `Space` — Place element at cursor (or rotate if occupied)
- `Delete` / `Backspace` — Remove element at cursor
- `R` — Restart level
- `Z` — Undo last placement
- `C` — Clear all placed elements
- `H` — Get a contextual hint
- `M` — Toggle sound
- `?` / `Shift+/` — Show help

## Goal

Guide every laser beam from its source to a target of the **exact same color**.

- Sources on the grid edges emit beams (Red, Green, Blue, or White)
- Targets inside the grid need a specific color to light up
- Place optical elements from your limited inventory to direct, split, combine, or filter beams
- A level is complete when **all targets are lit** with their required color

## Optical Elements

| Element | Inventory | Function |
|---------|-----------|----------|
| **Mirror** | 3 | Reflects beams 90°. Rotate to change angle (`\` or `/`). |
| **Splitter** | 2 | Splits one beam into two perpendicular beams. Rotate to switch vertical/horizontal split. |
| **Prism** | 1 | Splits White into Red+Green+Blue. Combines Red+Green+Blue into White. Passes other colors through. |
| **Filter** | 2 | Passes only one primary color (Red, Green, or Blue). Rotate to cycle. Blocks everything else. |
| **Block** | 2 | Stops any beam completely. |

## Color Logic (Additive Mixing)

- **Red + Green = Yellow**
- **Green + Blue = Cyan**
- **Blue + Red = Magenta**
- **Red + Green + Blue = White**

Targets only light up when they receive their **exact** required color. A Yellow target will not accept White, and a Red target will not accept Yellow.

## Levels

8 hand-crafted levels introducing mechanics progressively:
1. **First Light** — Single beam, single target
2. **Corner Turn** — Mirrors bend light
3. **Split Decision** — Splitters duplicate beams
4. **Prism Break** — White splits into RGB
5. **Color Theory** — Mix red and green into yellow
6. **Filter Feed** — Split white light and route each primary
7. **Recombination** — Bring RGB together at a prism
8. **Full Spectrum** — Split one white beam and mix all three primaries

## Scoring

- **Par** — Suggested element count (shown in help)
- **Best** — Fewest elements used (saved locally)
- Finish at or under par for bragging rights

Progress and best scores persist in `localStorage`.

## Features

- 8 deterministic, guaranteed-solvable levels
- Real-time beam simulation with color mixing
- Move counter, par tracking, and best-score persistence
- Undo, restart, clear board, and contextual hints
- Hint button highlights the next cell and explains the exact placement or rotation
- Full keyboard and touch support
- Procedural audio (Web Audio API — no audio files)
- Responsive layout (desktop, tablet, mobile)
- Reduced-motion and high-contrast support
- Zero dependencies — pure HTML, CSS, JS

## Files

- `index.html` — Page structure, accessibility, dialogs
- `styles.css` — Visual design, animations, responsive grid
- `engine.js` — Pure puzzle logic: grid, beams, color math, levels
- `game.js` — UI, input, rendering, audio, persistence
- `test/smoke.py` — Playwright smoke test

## Tests

Run the browser smoke test (requires Python, Playwright, Chromium):

```bash
cd arcade/prism
python3 test/smoke.py
```

The test verifies:
- Page loads without errors
- Level 1 completes (place mirror, hit target)
- Level 4 completes (prism splits white into RGB)
- Every canonical level solution completes its board
- Contextual hint button and keyboard shortcut
- Keyboard navigation and placement
- Win overlay appears with correct stats
- Mobile viewport layout
- Screenshots captured to `/tmp/opencode/prism-*.png`