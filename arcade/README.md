# Games Collection

A collection of browser-based puzzle games built with pure HTML, CSS, and JavaScript. No dependencies, no build step, no external assets — just open `index.html` in any modern browser.

## Games

| Game | Description | Core Mechanic |
|------|-------------|---------------|
| **[Lumen Link](lumen-link/)** | A tiny neon circuit puzzle | Rotate tiles to carry light from source to every node |
| **[Prism](prism/)** | Optical laser placement puzzle | Place mirrors, prisms, splitters, and filters to guide colored beams |
| **[Word Garden](word-garden/)** | Cute garden word search | Connect adjacent letters to form words and make flowers bloom |
| **[Neon Flow](neon-flow/)** | Flow Free style connection game | Connect matching colored dots without crossing paths |

## Quick Start

```bash
# Serve all games
python3 -m http.server 8080

# Then visit http://localhost:8080/arcade/
# Or open any game's index.html directly
```

## Requirements

- Modern browser (Chrome, Firefox, Safari, Edge)
- No installation, no build tools, no network required
- Works offline once loaded

## Development

Each game is self-contained in its own folder with:
- `index.html` — Main entry point
- `styles.css` — All styling
- `js/` — Game logic (engine + UI)
- `test/` — Playwright smoke tests
- `README.md` — Game-specific documentation

Run tests for any game:
```bash
cd arcade/<game-name>
python3 test/smoke.py
```