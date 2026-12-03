# Lumen Link

A small, self-contained browser puzzle about rotating circuit tiles until light reaches every node.

## Play Now

**Live demo:** https://carmenvande.github.io/games/arcade/lumen-link/

Or run locally — open `index.html` directly in a modern browser, or serve the folder:

```bash
npm start
```

Then visit `http://localhost:8080`.

No install step, build step, account, or external assets are required.

## Controls

- **Click / tap** a tile: rotate clockwise
- **Shift-click / right-click**: rotate counterclockwise
- **Arrow keys**: move between tiles
- **Space / Enter**: rotate the focused tile
- **R**: restart the current level

Finish at or under **par** to earn three stars. Progress and best scores are saved locally in the browser.

## Features

- Six deterministic, guaranteed-solvable boards
- Move counter, par scoring, and star ratings
- Undo, restart, and contextual hints
- Keyboard and touch support
- Optional generated sound effects
- Responsive layout and reduced-motion support
- No dependencies

## Tests

Engine tests require Node:

```bash
npm test
```

An optional real-browser smoke test requires Python, Playwright, and Chromium:

```bash
npm run test:browser
```

The tests check rotation logic, deterministic level generation, that every board can be solved, browser rendering, controls, level completion, saved progress, and the mobile layout.

## Files

- `index.html` — page structure
- `styles.css` — visual design and responsive layout
- `js/engine.js` — pure puzzle generation and connection logic
- `js/game.js` — interface, input, audio, and saved progress
- `test/engine.test.js` — engine tests
