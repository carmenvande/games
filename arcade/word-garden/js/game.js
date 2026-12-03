/**
 * Word Garden — Main Game Logic
 * A cozy word-finding game where words make flowers bloom
 */

(() => {
  'use strict';

  // ==========================================================================
  // Game Configuration
  // ==========================================================================
  const LEVELS = [
    { id: 1, name: "Sunny Patch", size: 4, target: 100, letters: "AEIOULNRST" },
    { id: 2, name: "Rose Bed", size: 4, target: 200, letters: "AEIOULNRSTD" },
    { id: 3, name: "Herb Corner", size: 5, target: 350, letters: "AEIOULNRSTDCM" },
    { id: 4, name: "Veggie Plot", size: 5, target: 500, letters: "AEIOULNRSTDCMPG" },
    { id: 5, name: "Berry Bush", size: 6, target: 750, letters: "AEIOULNRSTDCMPGB" },
    { id: 6, name: "Flower Field", size: 6, target: 1100, letters: "AEIOULNRSTDCMPGBY" },
    { id: 7, name: "Orchard Grove", size: 7, target: 1500, letters: "AEIOULNRSTDCMPGBYHK" },
    { id: 8, name: "Secret Garden", size: 7, target: 2000, letters: "AEIOULNRSTDCMPGBYHKF" }
  ];

  const ENDLESS_SIZES = [4, 5, 6, 7];
  const VISITORS = ["🐝", "🦋", "🐞", "🐛", "🪱", "🐌", "🕷️", "🐛", "🦗", "🐜"];
  const FLOWER_EMOJIS = ["🌸", "🌼", "🌻", "🌷", "🌹", "🌺", "🌻", "🌸", "🌼", "🌷"];
  const PETAL_COLORS = ["#ffb3ba", "#ffdfba", "#ffffba", "#baffc9", "#bae1ff", "#e1baff", "#ffbae1"];

  // Letter frequency for board generation (English-ish)
  const LETTER_POOL = {
    'A': 9, 'B': 2, 'C': 2, 'D': 4, 'E': 12, 'F': 2, 'G': 3, 'H': 2,
    'I': 9, 'J': 1, 'K': 1, 'L': 4, 'M': 2, 'N': 6, 'O': 8, 'P': 2,
    'Q': 1, 'R': 6, 'S': 4, 'T': 6, 'U': 4, 'V': 2, 'W': 2, 'X': 1,
    'Y': 2, 'Z': 1
  };

  const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];

  // ==========================================================================
  // State
  // ==========================================================================
  let state = {
    currentLevel: 1,
    isEndless: false,
    endlessRound: 0,
    score: 0,
    targetScore: 0,
    wordsFound: [],
    board: [],
    boardSize: 4,
    selectedTiles: [],
    foundWords: new Set(),
    gameOver: false,
    levelComplete: false,
    soundEnabled: false,
    hintUsed: false,
    audioContext: null
  };

  // ==========================================================================
  // DOM Elements
  // ==========================================================================
  const els = {
    board: document.getElementById('board'),
    selectionTrail: document.getElementById('selection-trail'),
    scoreValue: document.getElementById('score-value'),
    targetValue: document.getElementById('target-value'),
    wordsValue: document.getElementById('words-value'),
    levelKicker: document.getElementById('level-kicker'),
    levelTitle: document.getElementById('level-title'),
    overallProgress: document.getElementById('overall-progress'),
    overallProgressBar: document.getElementById('overall-progress-bar'),
    levelList: document.getElementById('level-list'),
    winOverlay: document.getElementById('win-overlay'),
    loseOverlay: document.getElementById('lose-overlay'),
    winVisitors: document.getElementById('win-visitors'),
    winWords: document.getElementById('win-words'),
    winScore: document.getElementById('win-score'),
    loseNeed: document.getElementById('lose-need'),
    nextLevelBtn: document.getElementById('next-level-button'),
    replayBtn: document.getElementById('replay-button'),
    tryAgainBtn: document.getElementById('try-again-button'),
    restartBtn: document.getElementById('restart-button'),
    shuffleBtn: document.getElementById('shuffle-button'),
    hintBtn: document.getElementById('hint-button'),
    endlessBtn: document.getElementById('endless-button'),
    soundToggle: document.getElementById('sound-toggle'),
    helpBtn: document.getElementById('help-button'),
    helpDialog: document.getElementById('help-dialog'),
    closeHelpBtn: document.getElementById('close-help-button'),
    startPlayingBtn: document.getElementById('start-playing-button'),
    toast: document.getElementById('toast')
  };

  // ==========================================================================
  // Audio System
  // ==========================================================================
  function initAudio() {
    try {
      state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Audio not supported');
    }
  }

  function playTone(frequency, duration, type = 'sine', volume = 0.1) {
    if (!state.soundEnabled || !state.audioContext) return;
    if (state.audioContext.state === 'suspended') {
      state.audioContext.resume();
    }
    const osc = state.audioContext.createOscillator();
    const gain = state.audioContext.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(state.audioContext.destination);
    const now = state.audioContext.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.stop(now + duration);
  }

  function playSelect() { playTone(523.25, 0.1, 'sine', 0.08); } // C5
  function playSubmit() { playTone(659.25, 0.2, 'sine', 0.1); } // E5
  function playSuccess() {
    playTone(523.25, 0.1, 'sine', 0.1);
    setTimeout(() => playTone(659.25, 0.1, 'sine', 0.1), 80);
    setTimeout(() => playTone(783.99, 0.2, 'sine', 0.1), 160);
  }
  function playError() { playTone(220, 0.3, 'sawtooth', 0.08); } // A3
  function playShuffle() {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => playTone(440 + i * 100, 0.08, 'triangle', 0.05), i * 60);
    }
  }
  function playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => setTimeout(() => playTone(f, 0.15, 'sine', 0.1), i * 100));
  }
  function playHint() { playTone(880, 0.15, 'sine', 0.08); }

  // ==========================================================================
  // Board Generation - Guaranteed Playable Words
  // ==========================================================================
  // Curated word lists by level theme, all valid in dictionary
  const LEVEL_WORDS = {
    1: ["TREE", "SEED", "ROOT", "LEAF", "STEM", "BUD", "BLOOM", "GROW", "PLANT", "ROSE", "SUN", "FUN", "RUN", "HOP", "PLAY", "BIRD", "BEE", "ANT", "BUG", "CAT", "DOG", "FOX"],
    2: ["TREE", "SEED", "ROOT", "LEAF", "STEM", "BUD", "BLOOM", "GROW", "PLANT", "ROSE", "TULIP", "DAISY", "SUN", "FUN", "RUN", "HOP", "PLAY", "BIRD", "BEE", "ANT", "BUG", "CAT", "DOG", "FOX", "FROG", "TOAD", "WORM", "NEST", "EGG"],
    3: ["HERB", "MINT", "BASIL", "THYME", "SAGE", "ROSEMARY", "LAVENDER", "CHIVE", "DILL", "PARSLEY", "FLOWER", "GARDEN", "BLOSSOM", "PETAL", "POLLEN", "NECTAR", "HONEY", "BEE", "BUTTERFLY", "LADYBUG", "SPROUT", "SEEDLING", "SOIL", "DIRT", "WATER", "RAIN", "SUN"],
    4: ["VEGGIE", "CARROT", "TOMATO", "PEPPER", "CUCUMBER", "LETTUCE", "SPINACH", "KALE", "CHARD", "CABBAGE", "BROCCOLI", "ONION", "GARLIC", "BEAN", "PEA", "CORN", "SQUASH", "PUMPKIN", "GOURD", "RADISH", "TURNIP", "BEET", "POTATO", "YAM", "HARVEST", "CROP", "FIELD", "ROW", "BED", "PLOT"],
    5: ["BERRY", "STRAWBERRY", "BLUEBERRY", "RASPBERRY", "BLACKBERRY", "GRAPE", "CHERRY", "CURRANT", "ELDERBERRY", "GOOSEBERRY", "MULBERRY", "JAM", "JELLY", "PIE", "TART", "CRUMBLE", "COBBLER", "PRESERVE", "SYRUP", "JUICE", "WINE", "VINE", "BUSH", "BRAMBLE", "THORN", "LEAF", "STEM", "ROOT"],
    6: ["FLOWER", "BLOSSOM", "PETAL", "POLLLEN", "NECTAR", "GARDEN", "ROSE", "TULIP", "DAISY", "LILY", "IRIS", "ORCHID", "POPPY", "MARIGOLD", "ZINNIA", "COSMOS", "PANSY", "SNAPDRAGON", "FOXGLOVE", "LUPINE", "COLUMBINE", "PEONY", "HYDRANGEA", "AZALEA", "CAMELLIA", "GARDENIA", "MAGNOLIA", "DOGWOOD", "REDBUD", "CHERRY"],
    7: ["ORCHARD", "APPLE", "PEAR", "PEACH", "PLUM", "APRICOT", "CHERRY", "NECTARINE", "ALMOND", "WALNUT", "PECAN", "HAZELNUT", "CHESTNUT", "FRUIT", "TREE", "GROVE", "BRANCH", "LEAF", "BLOSSOM", "POLLEN", "BEE", "HONEY", "HARVEST", "AUTUMN", "CIDER", "JAM", "PIE", "CRISP", "COBBLER"],
    8: ["SECRET", "GARDEN", "HIDDEN", "MYSTERY", "MAGIC", "WONDER", "ENCHANTED", "FAIRY", "GNOME", "SPRITE", "ELF", "PIXIE", "CRYSTAL", "GEM", "JEWEL", "TREASURE", "KEY", "DOOR", "GATE", "PATH", "MAZE", "LABYRINTH", "VAULT", "CHAMBER", "ROOM", "HALL", "TOWER", "SPIRE"]
  };

  function generateBoard(size, allowedLetters, levelId) {
    // Start with empty board
    const board = Array(size).fill(null).map(() => Array(size).fill(null));
    const occupied = new Set();
    const wordsToPlace = LEVEL_WORDS[levelId] || LEVEL_WORDS[1];
    const allowedSet = new Set(allowedLetters);

    // Filter words that can be made with allowed letters
    const validWords = wordsToPlace.filter(word =>
      word.split('').every(ch => allowedSet.has(ch))
    );

    // Shuffle and pick words to place (aim for 4-6 words)
    const shuffled = [...validWords].sort(() => Math.random() - 0.5);
    let placedWords = 0;
    const maxWords = Math.min(6, Math.max(4, Math.floor(size * size / 4)));

    for (const word of shuffled) {
      if (placedWords >= maxWords) break;
      if (word.length > size) continue; // Word too long for board

      const placed = tryPlaceWord(board, size, word, occupied);
      if (placed) {
        placed.path.forEach(pos => occupied.add(`${pos.r},${pos.c}`));
        placedWords++;
      }
    }

    // Fill remaining cells with random letters from allowed set
    // Weighted towards vowels and common consonants
    const letterWeights = {};
    allowedLetters.forEach(ch => {
      letterWeights[ch] = LETTER_POOL[ch] || 1;
    });
    const weightedLetters = [];
    for (const [ch, weight] of Object.entries(letterWeights)) {
      for (let i = 0; i < weight; i++) weightedLetters.push(ch);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (board[r][c] === null) {
          board[r][c] = weightedLetters[Math.floor(Math.random() * weightedLetters.length)];
        }
      }
    }

    // Ensure minimum vowel ratio
    ensureVowels(board, size, allowedLetters);

    // Verify at least 3 words are findable, otherwise regenerate
    const findable = countFindableWords(board, size);
    if (findable < 3) {
      // Try once more with different random seed
      return generateBoard(size, allowedLetters, levelId);
    }

    return board;
  }

  function tryPlaceWord(board, size, word, occupied) {
    const maxAttempts = 50;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const path = [];
      let valid = true;

      for (let i = 0; i < word.length; i++) {
        const nr = r + dir[0] * i;
        const nc = c + dir[1] * i;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) {
          valid = false;
          break;
        }
        if (board[nr][nc] !== null && board[nr][nc] !== word[i]) {
          valid = false;
          break;
        }
        if (occupied.has(`${nr},${nc}`)) {
          valid = false;
          break;
        }
        path.push({ r: nr, c: nc });
      }

      if (valid) {
        path.forEach((pos, i) => {
          board[pos.r][pos.c] = word[i];
        });
        return { path, word };
      }
    }
    return null;
  }

  function ensureVowels(board, size, allowedLetters) {
    const vowels = 'AEIOU'.split('').filter(v => allowedLetters.includes(v));
    if (vowels.length === 0) return;

    let vowelCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (vowels.includes(board[r][c])) vowelCount++;
      }
    }
    const minVowels = Math.ceil(size * size * 0.3);
    while (vowelCount < minVowels) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      if (!vowels.includes(board[r][c])) {
        board[r][c] = vowels[Math.floor(Math.random() * vowels.length)];
        vowelCount++;
      }
    }
  }

  function countFindableWords(board, size) {
    // Quick check: count how many dictionary words exist on board
    let count = 0;
    const found = new Set();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const visited = new Set();
        dfsCount(r, c, '', visited, board, size, found);
      }
    }
    return found.size;
  }

  function dfsCount(r, c, currentWord, visited, board, size, found) {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    if (visited.has(`${r},${c}`)) return;
    if (currentWord.length >= 8) return;

    const newWord = currentWord + board[r][c];
    const newVisited = new Set(visited);
    newVisited.add(`${r},${c}`);

    if (newWord.length >= 3 && window.WORD_GARDEN_DICT.isValidWord(newWord)) {
      found.add(newWord);
    }

    for (const [dr, dc] of DIRECTIONS) {
      dfsCount(r + dr, c + dc, newWord, newVisited, board, size, found);
    }
  }

  // ==========================================================================
  // Rendering
  // ==========================================================================
  function renderBoard() {
    const { board, boardSize, selectedTiles, foundWords } = state;
    els.board.innerHTML = '';
    els.board.dataset.size = boardSize;
    els.selectionTrail.innerHTML = '';

    board.forEach((row, r) => {
      row.forEach((letter, c) => {
        const tile = document.createElement('button');
        tile.className = 'tile';
        tile.dataset.row = r;
        tile.dataset.col = c;
        tile.dataset.letter = letter;
        tile.setAttribute('role', 'gridcell');
        tile.setAttribute('aria-label', `Letter ${letter}, row ${r + 1}, column ${c + 1}`);

        const isSelected = selectedTiles.some(t => t.r === r && t.c === c);
        const isFound = foundWords.has(`${r},${c}`);

        if (isSelected) tile.classList.add('selected');
        if (isFound) tile.classList.add('found');

        tile.innerHTML = `<span class="tile-letter">${letter}</span>`;

        // Touch and mouse events
        tile.addEventListener('mousedown', (e) => handleTileMouseDown(e, r, c));
        tile.addEventListener('mouseenter', (e) => handleTileMouseEnter(e, r, c));
        tile.addEventListener('touchstart', (e) => handleTileTouchStart(e, r, c), { passive: true });
        tile.addEventListener('touchmove', (e) => handleTileTouchMove(e), { passive: false });
        tile.addEventListener('touchend', handleTileTouchEnd, { passive: true });
        tile.addEventListener('click', (e) => handleTileClick(e, r, c));

        els.board.appendChild(tile);
      });
    });

    renderSelectionTrail();
  }

  function renderSelectionTrail() {
    const { selectedTiles, boardSize } = state;
    if (selectedTiles.length < 2) return;

    const tileSize = els.board.clientWidth / boardSize;
    const gap = 8; // CSS gap
    const cellSize = tileSize;

    for (let i = 1; i < selectedTiles.length; i++) {
      const prev = selectedTiles[i - 1];
      const curr = selectedTiles[i];

      const x1 = prev.c * (cellSize + gap) + cellSize / 2;
      const y1 = prev.r * (cellSize + gap) + cellSize / 2;
      const x2 = curr.c * (cellSize + gap) + cellSize / 2;
      const y2 = curr.r * (cellSize + gap) + cellSize / 2;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;

      const segment = document.createElement('div');
      segment.className = 'trail-segment';
      segment.style.width = `${distance}px`;
      segment.style.left = `${x1}px`;
      segment.style.top = `${y1}px`;
      segment.style.transform = `rotate(${angle}deg)`;
      segment.style.transformOrigin = 'left center';

      els.selectionTrail.appendChild(segment);
    }
  }

  function updateMetrics() {
    els.scoreValue.textContent = state.score;
    els.targetValue.textContent = state.targetScore;
    els.wordsValue.textContent = state.wordsFound.length;
  }

  function updateLevelUI() {
    const level = state.isEndless ? null : LEVELS[state.currentLevel - 1];
    if (level) {
      els.levelKicker.textContent = `Garden Bed ${level.id}`;
      els.levelTitle.textContent = level.name;
    } else {
      els.levelKicker.textContent = `Endless Meadow • Round ${state.endlessRound}`;
      els.levelTitle.textContent = `Wild Garden ${state.endlessRound}`;
    }
  }

  function renderLevelList() {
    els.levelList.innerHTML = '';
    LEVELS.forEach((level, i) => {
      const completed = i < state.currentLevel - 1;
      const current = i === state.currentLevel - 1 && !state.isEndless;
      const locked = i > state.currentLevel - 1 && !state.isEndless;

      const li = document.createElement('li');
      li.className = `level-item ${completed ? 'completed' : ''} ${current ? 'current' : ''} ${locked ? 'locked' : ''}`;
      li.dataset.level = level.id;
      li.innerHTML = `
        <div class="level-info">
          <span class="level-num">Bed ${level.id}</span>
          <span class="level-name">${level.name}</span>
        </div>
        <div class="level-stars">
          ${[1,2,3].map(s => `<span class="star ${completed ? 'filled' : ''}" data-star="${s}">★</span>`).join('')}
        </div>
      `;
      if (!locked) {
        li.addEventListener('click', () => loadLevel(level.id));
      }
      els.levelList.appendChild(li);
    });

    // Update overall progress
    const completedCount = LEVELS.filter((_, i) => i < state.currentLevel - 1).length;
    els.overallProgress.textContent = `${completedCount} / ${LEVELS.length}`;
    els.overallProgressBar.style.width = `${(completedCount / LEVELS.length) * 100}%`;
  }

  // ==========================================================================
  // Input Handling
  // ==========================================================================
  let isDragging = false;
  let touchIdentifier = null;

  function handleTileMouseDown(e, r, c) {
    if (state.gameOver || state.levelComplete) return;
    if (e.button !== 0) return;
    isDragging = true;
    startSelection(r, c);
    e.preventDefault();
  }

  function handleTileMouseEnter(e, r, c) {
    if (!isDragging || state.gameOver || state.levelComplete) return;
    continueSelection(r, c);
  }

  function handleTileClick(e, r, c) {
    if (state.gameOver || state.levelComplete) return;
    // Click to select/deselect last tile
    if (state.selectedTiles.length > 0) {
      const last = state.selectedTiles[state.selectedTiles.length - 1];
      if (last.r === r && last.c === c) {
        submitWord();
        return;
      }
    }
    // Toggle selection if adjacent to last selected
    if (state.selectedTiles.length === 0 || isAdjacentToLast(r, c)) {
      toggleSelection(r, c);
    }
  }

  function handleTileTouchStart(e, r, c) {
    if (state.gameOver || state.levelComplete) return;
    const touch = e.changedTouches[0];
    touchIdentifier = touch.identifier;
    isDragging = true;
    startSelection(r, c);
    e.preventDefault();
  }

  function handleTileTouchMove(e) {
    if (!isDragging || touchIdentifier === null || state.gameOver || state.levelComplete) return;
    const touch = Array.from(e.changedTouches).find(t => t.identifier === touchIdentifier);
    if (!touch) return;

    const elem = document.elementFromPoint(touch.clientX, touch.clientY);
    if (elem && elem.classList.contains('tile')) {
      const r = parseInt(elem.dataset.row, 10);
      const c = parseInt(elem.dataset.col, 10);
      continueSelection(r, c);
    }
    e.preventDefault();
  }

  function handleTileTouchEnd(e) {
    if (touchIdentifier === null) return;
    const touch = Array.from(e.changedTouches).find(t => t.identifier === touchIdentifier);
    if (touch) {
      const elem = document.elementFromPoint(touch.clientX, touch.clientY);
      if (elem && elem.classList.contains('tile')) {
        const r = parseInt(elem.dataset.row, 10);
        const c = parseInt(elem.dataset.col, 10);
        continueSelection(r, c);
        // Auto-submit on touch end if we have a valid word
        if (state.selectedTiles.length >= 3) {
          const word = state.selectedTiles.map(t => state.board[t.r][t.c]).join('');
          if (window.WORD_GARDEN_DICT.isValidWord(word) && !state.foundWords.has(word)) {
            submitWord();
          }
        }
      }
    }
    isDragging = false;
    touchIdentifier = null;
  }

  function startSelection(r, c) {
    if (state.selectedTiles.some(t => t.r === r && t.c === c)) return;
    state.selectedTiles = [{ r, c }];
    playSelect();
    renderBoard();
  }

  function continueSelection(r, c) {
    if (state.selectedTiles.some(t => t.r === r && t.c === c)) return;
    if (state.selectedTiles.length === 0) return;
    if (!isAdjacent(state.selectedTiles[state.selectedTiles.length - 1], { r, c })) return;

    state.selectedTiles.push({ r, c });
    playSelect();
    renderBoard();
  }

  function toggleSelection(r, c) {
    const idx = state.selectedTiles.findIndex(t => t.r === r && t.c === c);
    if (idx !== -1) {
      // Deselect from this point onward
      state.selectedTiles = state.selectedTiles.slice(0, idx + 1);
    } else if (state.selectedTiles.length === 0 || isAdjacentToLast(r, c)) {
      state.selectedTiles.push({ r, c });
    }
    playSelect();
    renderBoard();
  }

  function isAdjacent(a, b) {
    const dr = Math.abs(a.r - b.r);
    const dc = Math.abs(a.c - b.c);
    return dr <= 1 && dc <= 1 && (dr !== 0 || dc !== 0);
  }

  function isAdjacentToLast(r, c) {
    if (state.selectedTiles.length === 0) return true;
    return isAdjacent(state.selectedTiles[state.selectedTiles.length - 1], { r, c });
  }

  function clearSelection() {
    state.selectedTiles = [];
    renderBoard();
  }

  // ==========================================================================
  // Keyboard Input
  // ==========================================================================
  function handleKeyDown(e) {
    if (state.gameOver || state.levelComplete) return;

    const key = e.key.toLowerCase();

    // Special shortcuts first
    if (key === 'enter') {
      e.preventDefault();
      submitWord();
      return;
    }
    if (key === 'backspace') {
      e.preventDefault();
      removeLastLetter();
      return;
    }
    if (key === 'escape') {
      clearSelection();
      return;
    }
    if (key === 'r' && !e.ctrlKey && !e.metaKey) {
      restartLevel();
      return;
    }
    if (key === 's' && !e.ctrlKey && !e.metaKey) {
      shuffleBoard();
      return;
    }
    if (key === 'h' && !e.ctrlKey && !e.metaKey) {
      showHint();
      return;
    }
    if (key === 'm' && !e.ctrlKey && !e.metaKey) {
      toggleSound();
      return;
    }
    if (key === '?' && e.shiftKey) {
      showHelp();
      return;
    }

    // Letter keys (only if not a shortcut)
    if (/^[a-z]$/.test(key)) {
      handleLetterKey(key.toUpperCase());
    }
  }

  function handleLetterKey(letter) {
    // Find available tile with this letter that's adjacent to last selected
    // Prefer tiles that continue a valid path
    const tiles = Array.from(els.board.querySelectorAll('.tile'));
    const candidates = [];
    
    for (const tile of tiles) {
      if (tile.dataset.letter === letter) {
        const r = parseInt(tile.dataset.row, 10);
        const c = parseInt(tile.dataset.col, 10);
        if (!state.selectedTiles.some(t => t.r === r && t.c === c)) {
          if (state.selectedTiles.length === 0 || isAdjacentToLast(r, c)) {
            candidates.push({ r, c });
          }
        }
      }
    }
    
    if (candidates.length === 0) return;
    
    // If we have selected tiles, prefer the one that makes a valid prefix
    if (state.selectedTiles.length > 0) {
      for (const cand of candidates) {
        const testWord = state.selectedTiles.map(t => state.board[t.r][t.c]).join('') + letter;
        // Check if any dictionary word starts with this prefix
        if (hasValidPrefix(testWord)) {
          state.selectedTiles.push(cand);
          playSelect();
          renderBoard();
          return;
        }
      }
    }
    
    // Fallback: use first candidate
    state.selectedTiles.push(candidates[0]);
    playSelect();
    renderBoard();
  }

  function hasValidPrefix(prefix) {
    // Quick check: see if any common word starts with this
    const commonPrefixes = ['TRE', 'ROO', 'SE', 'LEA', 'STE', 'BU', 'BLO', 'GRO', 'PLA', 'GAR',
                            'ROS', 'TUL', 'DAI', 'SUN', 'FUN', 'RUN', 'HOP', 'PLA', 'BIR', 'BEE',
                            'CAT', 'DOG', 'FOX', 'ANT', 'BUG', 'APP', 'PEA', 'PLA', 'BER',
                            'HER', 'MIN', 'BAS', 'THY', 'SAG', 'LAV', 'FLO', 'NES', 'EGG',
                            'WOR', 'FRO', 'TOA', 'NEW', 'LIZ', 'NUT', 'SAP', 'BAR', 'VIN'];
    return commonPrefixes.some(p => p.startsWith(prefix) || prefix.startsWith(p));
  }

  function removeLastLetter() {
    if (state.selectedTiles.length > 0) {
      state.selectedTiles.pop();
      playSelect();
      renderBoard();
    }
  }

  // ==========================================================================
  // Word Validation & Submission
  // ==========================================================================
  function submitWord() {
    if (state.selectedTiles.length < 3) {
      showToast('Words need at least 3 letters!', 'error');
      playError();
      shakeSelection();
      return;
    }

    const word = state.selectedTiles.map(t => state.board[t.r][t.c]).join('');
    const lowerWord = word.toLowerCase();

    if (!window.WORD_GARDEN_DICT.isValidWord(lowerWord)) {
      showToast(`"${word}" isn't in our garden dictionary`, 'error');
      playError();
      shakeSelection();
      return;
    }

    if (state.foundWords.has(lowerWord)) {
      showToast(`You already found "${word}"!`, 'error');
      playError();
      shakeSelection();
      return;
    }

    // Valid word!
    state.foundWords.add(lowerWord);
    state.wordsFound.push(word);
    const points = calculateScore(word);
    state.score += points;

    // Mark tiles as found (temporarily)
    state.selectedTiles.forEach(t => {
      const key = `${t.r},${t.c}`;
      state.foundWords.add(key); // Mark position as found for visual
    });

    playSuccess();
    showWordPop(word, points);
    createFlowers(state.selectedTiles);
    updateMetrics();
    checkLevelComplete();

    clearSelection();
  }

  function calculateScore(word) {
    const len = word.length;
    let base = 0;
    if (len <= 4) base = 10 * len;
    else if (len === 5) base = 60;
    else if (len === 6) base = 80;
    else base = 120;

    // Bonus for rare letters
    const rareLetters = 'JQXZ';
    const rareBonus = word.split('').filter(c => rareLetters.includes(c)).length * 10;

    // Bonus for length
    const lengthBonus = len > 6 ? (len - 6) * 20 : 0;

    return base + rareBonus + lengthBonus;
  }

  function showWordPop(word, points) {
    const pop = document.createElement('div');
    pop.className = 'word-pop';
    pop.textContent = word;

    const nectar = document.createElement('div');
    nectar.className = 'nectar-pop';
    nectar.textContent = `+${points} 🍯`;

    // Position at center of last selected tile
    const lastTile = state.selectedTiles[state.selectedTiles.length - 1];
    const tileEl = els.board.querySelector(`[data-row="${lastTile.r}"][data-col="${lastTile.c}"]`);
    if (tileEl) {
      const rect = tileEl.getBoundingClientRect();
      const boardRect = els.board.getBoundingClientRect();
      pop.style.left = `${rect.left - boardRect.left + rect.width / 2}px`;
      pop.style.top = `${rect.top - boardRect.top + rect.height / 2}px`;
      nectar.style.left = `${rect.left - boardRect.left + rect.width / 2}px`;
      nectar.style.top = `${rect.top - boardRect.top + rect.height / 2 - 30}px`;
    }

    els.board.appendChild(pop);
    els.board.appendChild(nectar);

    setTimeout(() => {
      pop.remove();
      nectar.remove();
    }, 1000);
  }

  function shakeSelection() {
    state.selectedTiles.forEach(({ r, c }) => {
      const tile = els.board.querySelector(`[data-row="${r}"][data-col="${c}"]`);
      if (tile) {
        tile.style.animation = 'none';
        tile.offsetHeight; // trigger reflow
        tile.style.animation = 'shake 300ms ease-in-out';
      }
    });
  }

  // ==========================================================================
  // Visual Effects
  // ==========================================================================
  function createFlowers(selectedTiles) {
    selectedTiles.forEach(({ r, c }, i) => {
      const tile = els.board.querySelector(`[data-row="${r}"][data-col="${c}"]`);
      if (!tile) return;

      setTimeout(() => {
        for (let j = 0; j < 3; j++) {
          const flower = document.createElement('div');
          flower.className = 'confetti';
          flower.textContent = FLOWER_EMOJIS[Math.floor(Math.random() * FLOWER_EMOJIS.length)];
          flower.style.left = `${tile.offsetLeft + tile.offsetWidth / 2 + (Math.random() - 0.5) * 40}px`;
          flower.style.top = `${tile.offsetTop + tile.offsetHeight / 2 + (Math.random() - 0.5) * 40}px`;
          flower.style.fontSize = `${16 + Math.random() * 12}px`;
          flower.style.animationDuration = `${2 + Math.random() * 2}s`;
          els.board.appendChild(flower);
          setTimeout(() => flower.remove(), 4000);
        }
      }, i * 80);
    });
  }

  function showConfetti() {
    const colors = ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#e1baff', '#ffbae1'];
    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = `${Math.random() * 100}vw`;
      confetti.style.top = `-20px`;
      confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
      confetti.style.width = `${6 + Math.random() * 8}px`;
      confetti.style.height = `${6 + Math.random() * 8}px`;
      confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      confetti.style.animationDuration = `${2 + Math.random() * 3}s`;
      document.body.appendChild(confetti);
      setTimeout(() => confetti.remove(), 5000);
    }
  }

  // ==========================================================================
  // Level Management
  // ==========================================================================
  function loadLevel(levelId) {
    if (state.isEndless) return;

    const level = LEVELS.find(l => l.id === levelId);
    if (!level) return;

    state.currentLevel = levelId;
    state.isEndless = false;
    state.boardSize = level.size;
    state.targetScore = level.target;
    state.score = 0;
    state.wordsFound = [];
    state.foundWords = new Set();
    state.gameOver = false;
    state.levelComplete = false;
    state.hintUsed = false;

    state.board = generateBoard(level.size, level.letters.split(''), levelId);

    renderBoard();
    updateMetrics();
    updateLevelUI();
    renderLevelList();
    hideOverlays();
    els.hintBtn.disabled = false;
  }

  function startEndless() {
    state.isEndless = true;
    state.endlessRound = 1;
    state.boardSize = 4;
    state.targetScore = 200;
    state.score = 0;
    state.wordsFound = [];
    state.foundWords = new Set();
    state.gameOver = false;
    state.levelComplete = false;
    state.hintUsed = false;

    const letters = 'AEIOULNRST';
    state.board = generateBoard(4, letters.split(''), 1);

    renderBoard();
    updateMetrics();
    updateLevelUI();
    renderLevelList();
    hideOverlays();
    els.hintBtn.disabled = false;
  }

  function nextEndlessRound() {
    state.endlessRound++;
    state.boardSize = ENDLESS_SIZES[(state.endlessRound - 1) % ENDLESS_SIZES.length];
    state.targetScore = Math.floor(state.targetScore * 1.5);
    state.wordsFound = [];
    state.foundWords = new Set();
    state.levelComplete = false;
    state.hintUsed = false;

    const letterSets = [
      'AEIOULNRST',
      'AEIOULNRSTDCM',
      'AEIOULNRSTDCMPG',
      'AEIOULNRSTDCMPGBYHKF'
    ];
    const levelIdx = (state.endlessRound - 1) % 4 + 1;
    const letters = letterSets[(state.endlessRound - 1) % letterSets.length];
    state.board = generateBoard(state.boardSize, letters.split(''), levelIdx);

    renderBoard();
    updateMetrics();
    updateLevelUI();
    hideOverlays();
  }

  function restartLevel() {
    if (state.isEndless) {
      startEndless();
    } else {
      loadLevel(state.currentLevel);
    }
    playShuffle();
    showToast('Garden reset! 🌱', 'info');
  }

  function shuffleBoard() {
    let letters, levelId;
    if (state.isEndless) {
      const letterSets = ['AEIOULNRST', 'AEIOULNRSTDCM', 'AEIOULNRSTDCMPG', 'AEIOULNRSTDCMPGBYHKF'];
      letters = letterSets[(state.endlessRound - 1) % 4];
      levelId = (state.endlessRound - 1) % 4 + 1;
    } else {
      letters = LEVELS[state.currentLevel - 1].letters;
      levelId = state.currentLevel;
    }

    els.board.classList.add('shuffling');
    setTimeout(() => {
      state.board = generateBoard(state.boardSize, letters.split(''), levelId);
      renderBoard();
      els.board.classList.remove('shuffling');
      playShuffle();
      showToast('Letters shuffled! 🌿', 'info');
    }, 200);
  }

  function checkLevelComplete() {
    if (state.score >= state.targetScore) {
      state.levelComplete = true;
      setTimeout(showWinOverlay, 500);
    }
  }

  function showWinOverlay() {
    playLevelUp();
    showConfetti();

    // Clear found position marks, keep found words
    const foundPositions = new Set();
    state.foundWords.forEach(w => {
      if (w.includes(',')) foundPositions.add(w);
    });
    state.foundWords = new Set([...state.wordsFound.map(w => w.toLowerCase()), ...foundPositions]);

    // Show visitors
    els.winVisitors.innerHTML = '';
    const visitorCount = Math.min(3, state.wordsFound.length);
    for (let i = 0; i < visitorCount; i++) {
      const visitor = document.createElement('span');
      visitor.className = 'visitor';
      visitor.textContent = VISITORS[Math.floor(Math.random() * VISITORS.length)];
      els.winVisitors.appendChild(visitor);
    }

    els.winWords.textContent = state.wordsFound.length;
    els.winScore.textContent = state.score;

    els.winOverlay.hidden = false;

    // Update level list
    renderLevelList();
  }

  function hideOverlays() {
    els.winOverlay.hidden = true;
    els.loseOverlay.hidden = true;
  }

  function nextLevel() {
    const nextId = state.currentLevel + 1;
    if (nextId <= LEVELS.length) {
      loadLevel(nextId);
    } else {
      // All levels done - go to endless
      startEndless();
    }
  }

  function replayLevel() {
    if (state.isEndless) {
      startEndless();
    } else {
      loadLevel(state.currentLevel);
    }
  }

  // ==========================================================================
  // Hints
  // ==========================================================================
  function showHint() {
    if (state.hintUsed) {
      showToast('One hint per garden bed! 🌿', 'info');
      return;
    }

    // Find a valid word on the board
    const hint = findHintWord();
    if (!hint) {
      showToast('No hints available - try shuffling!', 'info');
      return;
    }

    state.hintUsed = true;
    els.hintBtn.disabled = true;
    playHint();

    // Highlight the hint word tiles
    hint.path.forEach((pos, i) => {
      const tile = els.board.querySelector(`[data-row="${pos.r}"][data-col="${pos.c}"]`);
      if (tile) {
        tile.classList.add('hint');
        setTimeout(() => tile.classList.remove('hint'), 3000);
      }
    });

    showToast(`Hint: "${hint.word}" (${hint.path.length} letters)`, 'success');
  }

  function findHintWord() {
    const { board, boardSize, foundWords } = state;
    const foundWordSet = new Set(state.wordsFound.map(w => w.toLowerCase()));

    // Simple DFS to find any valid word not yet found
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        const visited = new Set();
        const path = [];
        const result = dfsFindWord(r, c, '', visited, path, board, boardSize, foundWordSet);
        if (result) return result;
      }
    }
    return null;
  }

  function dfsFindWord(r, c, currentWord, visited, path, board, size, foundWordSet) {
    if (r < 0 || r >= size || c < 0 || c >= size) return null;
    if (visited.has(`${r},${c}`)) return null;

    const newWord = currentWord + board[r][c];
    const newPath = [...path, { r, c }];
    const newVisited = new Set(visited);
    newVisited.add(`${r},${c}`);

    // Check if this is a valid word we haven't found
    if (newWord.length >= 3 && window.WORD_GARDEN_DICT.isValidWord(newWord) && !foundWordSet.has(newWord)) {
      return { word: newWord, path: newPath };
    }

    // Continue searching (limit depth to avoid infinite)
    if (newWord.length >= 8) return null;

    // Prune: check if any dictionary word starts with this prefix
    if (!hasPrefix(newWord)) return null;

    for (const [dr, dc] of DIRECTIONS) {
      const result = dfsFindWord(r + dr, c + dc, newWord, newVisited, newPath, board, size, foundWordSet);
      if (result) return result;
    }

    return null;
  }

  function hasPrefix(prefix) {
    // Simple check - in a real game you'd use a trie
    // For now, just allow continuing if prefix is reasonable
    return true;
  }

  // ==========================================================================
  // UI Helpers
  // ==========================================================================
  function showToast(message, type = 'info') {
    els.toast.textContent = message;
    els.toast.className = `toast show ${type}`;
    setTimeout(() => {
      els.toast.classList.remove('show');
    }, 3000);
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    els.soundToggle.setAttribute('aria-pressed', state.soundEnabled);
    els.soundToggle.title = state.soundEnabled ? 'Mute sound (M)' : 'Unmute sound (M)';
    if (state.soundEnabled) {
      initAudio();
      playTone(440, 0.1, 'sine', 0.1);
    }
    showToast(state.soundEnabled ? 'Sound on 🔊' : 'Sound off 🔇', 'info');
  }

  function showHelp() {
    els.helpDialog.showModal();
  }

  // ==========================================================================
  // Event Listeners
  // ==========================================================================
  function setupEventListeners() {
    // Buttons
    els.restartBtn.addEventListener('click', restartLevel);
    els.shuffleBtn.addEventListener('click', shuffleBoard);
    els.hintBtn.addEventListener('click', showHint);
    els.endlessBtn.addEventListener('click', startEndless);
    els.nextLevelBtn.addEventListener('click', nextLevel);
    els.replayBtn.addEventListener('click', replayLevel);
    els.tryAgainBtn.addEventListener('click', () => {
      els.loseOverlay.hidden = true;
    });

    // Sound & Help
    els.soundToggle.addEventListener('click', toggleSound);
    els.helpBtn.addEventListener('click', showHelp);
    els.closeHelpBtn.addEventListener('click', () => els.helpDialog.close());
    els.startPlayingBtn.addEventListener('click', () => els.helpDialog.close());

    // Dialog backdrop click
    els.helpDialog.addEventListener('click', (e) => {
      if (e.target === els.helpDialog) els.helpDialog.close();
    });

    // Keyboard
    document.addEventListener('keydown', handleKeyDown);

    // Prevent context menu on board
    els.board.addEventListener('contextmenu', e => e.preventDefault());

    // Global mouse up to stop dragging
    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  // ==========================================================================
  // Initialization
  // ==========================================================================
  function init() {
    setupEventListeners();
    loadLevel(1);
    showToast('Welcome to Word Garden! 🌱 Find words to make flowers bloom.', 'success');
  }

  // Start the game
  init();

  // Expose for debugging
  window.WordGarden = {
    getState: () => state,
    loadLevel,
    startEndless,
    restartLevel,
    shuffleBoard
  };
})();

// Add shake animation dynamically
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}
`;
document.head.appendChild(shakeStyle);