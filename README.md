# AI Games Workspace

A collection of browser-based puzzle games built with vanilla HTML, CSS, and JavaScript.

## Structure

```
arcade/
├── lumen-link/      # Neon circuit rotation puzzle
├── prism/           # Optical laser placement puzzle
├── word-garden/     # Cute garden word search
└── neon-flow/       # Flow Free style connection game
```

## Games Overview

| Game | Mechanic | Levels | Features |
|------|----------|--------|----------|
| **Lumen Link** | Rotate circuit tiles | 6 | Par scoring, hints, undo, sound |
| **Prism** | Place optical elements | 8 | Color mixing, keyboard + touch |
| **Word Garden** | Connect letters for words | 8 + Endless | Visitors, hints, responsive |
| **Neon Flow** | Connect colored dots | 10 + Endless | No-crossing paths, drag + keyboard |

## Quick Start

```bash
# Serve locally
python3 -m http.server 8080

# Open http://localhost:8080/arcade/ to browse all games
# Or open any arcade/<name>/index.html directly in your browser
```

## Development

- **No dependencies** — pure HTML/CSS/JS
- **No build step** — runs directly
- **Works offline** — no external assets
- **Playwright tests** — `python3 test/smoke.py` in any game folder

## Workspace Config

- `AGENTS.md` — Model cost policy (prefer free models)
- `opencode.jsonc` — Free default model (Nemotron 3 Ultra)