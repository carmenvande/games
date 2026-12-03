# Word Garden 🌱

A cozy, cheerful word-finding game where connecting letters makes flowers bloom and attracts cute garden visitors.

## Play Now

**Live demo:** https://carmenvande.github.io/games/arcade/word-garden/

Or run locally — open `index.html` directly in any modern browser, or serve with a static server:

```bash
# Python 3
python3 -m http.server 8000

# Then open http://localhost:8000
```

## How to Play

### Goal
Find words by connecting adjacent letters on the grid. Each valid word makes flowers bloom and earns nectar points. Reach the target score to complete each garden bed.

### Controls

| Action | Mouse / Touch | Keyboard |
|--------|---------------|----------|
| Select letter | Click or drag | Type the letter |
| Submit word | Click last letter again or double-click | `Enter` |
| Remove last letter | — | `Backspace` |
| Clear selection | Click empty space or `Esc` | `Esc` |
| Restart level | Restart button | `R` |
| Shuffle letters | Shuffle button | `S` |
| Hint | Hint button | `H` |
| Toggle sound | Speaker icon | `M` |
| How to play | "How to play" button | `?` (Shift+/ ) |

### Rules
- Connect **adjacent** letters (including diagonals)
- Minimum **3 letters** per word
- No proper nouns, abbreviations, or hyphenated words
- Each letter tile can only be used **once per word**
- Words can be formed in any direction

### Scoring
| Word Length | Base Points |
|-------------|-------------|
| 3–4 letters | 10 × length |
| 5 letters | 60 |
| 6 letters | 80 |
| 7+ letters | 120 |

**Bonuses:**
- Rare letters (J, Q, X, Z): +10 each
- Extra length (7+): +20 per letter beyond 6

### Game Modes
- **8 Garden Beds** — Progressive levels with increasing grid sizes (4×4 to 7×7) and letter variety
- **Endless Meadow** — Unlimited procedural rounds with rising targets

### Garden Visitors
Complete a bed to attract cute visitors: 🐝 🦋 🐞 🐛 🪱 🐌 🕷️ 🦗 🐜

## Features
- ✅ 8 hand-crafted levels + endless mode
- ✅ Mouse, touch, and keyboard support
- ✅ Responsive design (desktop & mobile)
- ✅ Sound effects (Web Audio API, toggleable)
- ✅ No dependencies — pure HTML, CSS, JS
- ✅ Works offline (open `index.html` directly)
- ✅ Accessible: ARIA labels, focus states, reduced-motion support
- ✅ Cheerful garden theme with animations

## Browser Support
Any modern browser with ES6 modules support:
- Chrome 60+, Firefox 54+, Safari 11+, Edge 79+

## Development
No build step required. Edit files directly:
- `index.html` — Structure
- `styles.css` — Styling (CSS custom properties for theming)
- `js/dictionary.js` — Word list (~15,000 words)
- `js/game.js` — Game logic

## Testing
Run the Playwright smoke test:

```bash
cd arcade/word-garden
python3 test/smoke.py
```

Screenshots saved to `/tmp/opencode/word-garden/`.

## License
MIT — Feel free to use, modify, and share!