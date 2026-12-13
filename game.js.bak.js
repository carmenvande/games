/**
 * NEON FLOW — Game Logic
 * Flow Free style puzzle game with cyberpunk aesthetic
 */

(function() {
  'use strict';

  // ==========================================================================
  // LEVEL DATA
  // ==========================================================================

  const LEVELS = [
    // 5x5 - Tutorial (3 pairs, 25 cells, perfect = 22 moves)
    {
      id: 1,
      name: 'Boot Sequence',
      size: 5,
      nodes: [
        { r: 0, c: 0, color: 1 }, { r: 4, c: 4, color: 1 },
        { r: 0, c: 4, color: 2 }, { r: 4, c: 0, color: 2 },
        { r: 1, c: 1, color: 3 }, { r: 1, c: 3, color: 3 }
      ],
      par: 22
    },
    
    // 5x5 - Cross (4 pairs, 25 cells, perfect = 21 moves)
    {
      id: 2,
      name: 'Cross Link',
      size: 5,
      nodes: [
        { r: 0, c: 2, color: 1 }, { r: 4, c: 2, color: 1 },
        { r: 2, c: 0, color: 2 }, { r: 2, c: 4, color: 2 },
        { r: 1, c: 1, color: 3 }, { r: 3, c: 3, color: 3 },
        { r: 1, c: 3, color: 4 }, { r: 3, c: 1, color: 4 }
      ],
      par: 21
    },
    // 6x6 - Spiral (4 pairs, 36 cells, perfect = 32 moves)
    {
      id: 3,
      name: 'Spiral Core',
      size: 6,
      nodes: [
        { r: 0, c: 0, color: 1 }, { r: 5, c: 5, color: 1 },
        { r: 0, c: 5, color: 2 }, { r: 5, c: 0, color: 2 },
        { r: 2, c: 2, color: 3 }, { r: 3, c: 3, color: 3 },
        { r: 2, c: 3, color: 4 }, { r: 3, c: 2, color: 4 }
      ],
      par: 32
    },
    // 6x6 - Zigzag (5 pairs, 36 cells, perfect = 31 moves)
    {
      id: 4,
      name: 'Zigzag Protocol',
      size: 6,
      nodes: [
        { r: 0, c: 1, color: 1 }, { r: 5, c: 4, color: 1 },
        { r: 0, c: 4, color: 2 }, { r: 5, c: 1, color: 2 },
        { r: 1, c: 0, color: 3 }, { r: 4, c: 5, color: 3 },
        { r: 2, c: 2, color: 4 }, { r: 3, c: 3, color: 4 },
        { r: 2, c: 3, color: 5 }, { r: 3, c: 2, color: 5 }
      ],
      par: 31
    },
    // 7x7 - Quad (6 pairs, 49 cells, perfect = 43 moves)
    {
      id: 5,
      name: 'Quad Junction',
      size: 7,
      nodes: [
        { r: 0, c: 0, color: 1 }, { r: 6, c: 6, color: 1 },
        { r: 0, c: 6, color: 2 }, { r: 6, c: 0, color: 2 },
        { r: 0, c: 3, color: 3 }, { r: 6, c: 3, color: 3 },
        { r: 3, c: 0, color: 4 }, { r: 3, c: 6, color: 4 },
        { r: 2, c: 2, color: 5 }, { r: 4, c: 4, color: 5 },
        { r: 2, c: 4, color: 6 }, { r: 4, c: 2, color: 6 }
      ],
      par: 43
    },
    // 7x7 - Snake (6 pairs, 49 cells, perfect = 43 moves)
    {
      id: 6,
      name: 'Serpent Path',
      size: 7,
      nodes: [
        { r: 0, c: 2, color: 1 }, { r: 6, c: 4, color: 1 },
        { r: 0, c: 4, color: 2 }, { r: 6, c: 2, color: 2 },
        { r: 2, c: 0, color: 3 }, { r: 4, c: 6, color: 3 },
        { r: 1, c: 3, color: 4 }, { r: 5, c: 3, color: 4 },
        { r: 3, c: 1, color: 5 }, { r: 3, c: 5, color: 5 },
        { r: 2, c: 3, color: 6 }, { r: 4, c: 3, color: 6 }
      ],
      par: 43
    },
    // 8x8 - Complex (7 pairs, 64 cells, perfect = 57 moves)
    {
      id: 7,
      name: 'Neural Net',
      size: 8,
      nodes: [
        { r: 0, c: 1, color: 1 }, { r: 7, c: 6, color: 1 },
        { r: 0, c: 6, color: 2 }, { r: 7, c: 1, color: 2 },
        { r: 1, c: 0, color: 3 }, { r: 6, c: 7, color: 3 },
        { r: 1, c: 7, color: 4 }, { r: 6, c: 0, color: 4 },
        { r: 3, c: 2, color: 5 }, { r: 4, c: 5, color: 5 },
        { r: 3, c: 5, color: 6 }, { r: 4, c: 2, color: 6 },
        { r: 2, c: 3, color: 7 }, { r: 5, c: 4, color: 7 }
      ],
      par: 57
    },
    // 8x8 - Mirror (8 pairs, 64 cells, perfect = 56 moves)
    {
      id: 8,
      name: 'Mirror Circuit',
      size: 8,
      nodes: [
        { r: 0, c: 2, color: 1 }, { r: 7, c: 5, color: 1 },
        { r: 0, c: 5, color: 2 }, { r: 7, c: 2, color: 2 },
        { r: 2, c: 0, color: 3 }, { r: 5, c: 7, color: 3 },
        { r: 2, c: 7, color: 4 }, { r: 5, c: 0, color: 4 },
        { r: 1, c: 3, color: 5 }, { r: 6, c: 4, color: 5 },
        { r: 1, c: 4, color: 6 }, { r: 6, c: 3, color: 6 },
        { r: 3, c: 1, color: 7 }, { r: 4, c: 6, color: 7 },
        { r: 3, c: 6, color: 8 }, { r: 4, c: 1, color: 8 }
      ],
      par: 56
    },
    // 9x9 - Master (8 pairs, 81 cells, perfect = 73 moves)
    {
      id: 9,
      name: 'Core Reactor',
      size: 9,
      nodes: [
        { r: 0, c: 0, color: 1 }, { r: 8, c: 8, color: 1 },
        { r: 0, c: 8, color: 2 }, { r: 8, c: 0, color: 2 },
        { r: 0, c: 4, color: 3 }, { r: 8, c: 4, color: 3 },
        { r: 4, c: 0, color: 4 }, { r: 4, c: 8, color: 4 },
        { r: 2, c: 2, color: 5 }, { r: 6, c: 6, color: 5 },
        { r: 2, c: 6, color: 6 }, { r: 6, c: 2, color: 6 },
        { r: 1, c: 4, color: 7 }, { r: 7, c: 4, color: 7 },
        { r: 4, c: 1, color: 8 }, { r: 4, c: 7, color: 8 }
      ],
      par: 73
    },
    // 9x9 - Final (8 pairs, 81 cells, perfect = 73 moves)
    {
      id: 10,
      name: 'Singularity',
      size: 9,
      nodes: [
        { r: 0, c: 3, color: 1 }, { r: 8, c: 5, color: 1 },
        { r: 0, c: 5, color: 2 }, { r: 8, c: 3, color: 2 },
        { r: 3, c: 0, color: 3 }, { r: 5, c: 8, color: 3 },
        { r: 3, c: 8, color: 4 }, { r: 5, c: 0, color: 4 },
        { r: 1, c: 1, color: 5 }, { r: 7, c: 7, color: 5 },
        { r: 1, c: 7, color: 6 }, { r: 7, c: 1, color: 6 },
        { r: 2, c: 4, color: 7 }, { r: 6, c: 4, color: 7 },
        { r: 4, c: 2, color: 8 }, { r: 4, c: 6, color: 8 }
      ],
      par: 73
    }
  ];

  const NODE_COLORS = [
    null,
    '#00ffc8', // 1 Cyan
    '#ff4d94', // 2 Hot pink
    '#ff9f1c', // 3 Orange
    '#00b4ff', // 4 Electric blue
    '#b873ff', // 5 Purple
    '#2ecc71', // 6 Green
    '#ff3860', // 7 Red
    '#fff038'  // 8 Yellow
  ];

  const NODE_GLOWS = [
    null,
    'rgba(0, 255, 200, 0.7)',
    'rgba(255, 77, 148, 0.7)',
    'rgba(255, 159, 28, 0.7)',
    'rgba(0, 180, 255, 0.7)',
    'rgba(184, 115, 255, 0.7)',
    'rgba(46, 204, 113, 0.7)',
    'rgba(255, 56, 96, 0.7)',
    'rgba(255, 240, 56, 0.7)'
  ];

  // ==========================================================================
  // GAME STATE
  // ==========================================================================

  const state = {
    currentLevel: 1,
    gridSize: 5,
    nodes: [],
    board: [], // 2D array: 0 = empty, -1 = node, >0 = path color
    paths: {}, // color -> [{r, c}, ...]
    activePath: null, // {color, cells: [{r,c}], head: {r,c}}
    moveCount: 0,
    startTime: 0,
    timerId: null,
    completed: false,
    perfect: false,
    bestMoves: {},
    completedLevels: new Set(),
    endlessMode: false,
    endlessSeed: 0,
    soundEnabled: true,
    audioCtx: null,
    hintActive: false,
    hintTimeout: null,
    keyboardCursor: { r: 0, c: 0 },
    keyboardActive: false,
    reducedMotion: false,
    tutorialStep: 0,
    tutorialCompleted: false
  };

  // ==========================================================================
  // DOM ELEMENTS
  // ==========================================================================

  const els = {};

  function cacheElements() {
    els.board = document.getElementById('board');
    els.pathLayer = document.getElementById('path-layer');
    els.levelList = document.getElementById('level-list');
    els.levelKicker = document.getElementById('level-kicker');
    els.levelTitle = document.getElementById('level-title');
    els.movesValue = document.getElementById('moves-value');
    els.bestValue = document.getElementById('best-value');
    els.timeValue = document.getElementById('time-value');
    els.overallProgress = document.getElementById('overall-progress');
    els.overallProgressBar = document.getElementById('overall-progress-bar');
    els.winOverlay = document.getElementById('win-overlay');
    els.perfectOverlay = document.getElementById('perfect-overlay');
    els.winStats = document.getElementById('win-stats');
    els.nextLevelBtn = document.getElementById('next-level-button');
    els.perfectNextBtn = document.getElementById('perfect-next-button');
    els.replayBtn = document.getElementById('replay-button');
    els.restartBtn = document.getElementById('restart-button');
    els.undoBtn = document.getElementById('undo-button');
    els.hintBtn = document.getElementById('hint-button');
    els.endlessBtn = document.getElementById('endless-button');
    els.soundToggle = document.getElementById('sound-toggle');
    els.motionToggle = document.getElementById('motion-toggle');
    els.helpBtn = document.getElementById('help-button');
    els.closeHelpBtn = document.getElementById('close-help-button');
    els.startPlayingBtn = document.getElementById('start-playing-button');
    els.helpDialog = document.getElementById('help-dialog');
    els.toast = document.getElementById('toast');
    els.tutorialOverlay = document.getElementById('tutorial-overlay');
    els.tutorialContent = document.getElementById('tutorial-content');
    els.tutorialClose = document.getElementById('tutorial-close');
    els.tutorialPrev = document.getElementById('tutorial-prev');
    els.tutorialNext = document.getElementById('tutorial-next');
    els.tutorialStepIndicator = document.getElementById('tutorial-step-indicator');
    els.tutorialProgressFill = document.getElementById('tutorial-progress-fill');
  }

  // ==========================================================================
  // UTILITIES
  // ==========================================================================

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function formatTime(ms) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }

  function showToast(message, type = 'info') {
    els.toast.textContent = message;
    els.toast.className = `toast show ${type}`;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 2500);
  }

  function saveProgress() {
    const data = {
      bestMoves: state.bestMoves,
      completedLevels: Array.from(state.completedLevels),
      soundEnabled: state.soundEnabled,
      reducedMotion: state.reducedMotion,
      tutorialCompleted: state.tutorialCompleted
    };
    try {
      localStorage.setItem('neon-flow-progress', JSON.stringify(data));
    } catch (e) { /* ignore */ }
  }

  function loadProgress() {
    try {
      const data = JSON.parse(localStorage.getItem('neon-flow-progress') || '{}');
      state.bestMoves = data.bestMoves || {};
      state.completedLevels = new Set(data.completedLevels || []);
      state.soundEnabled = data.soundEnabled !== false;
      state.reducedMotion = data.reducedMotion === true;
      state.tutorialCompleted = data.tutorialCompleted === true;
      els.soundToggle.setAttribute('aria-pressed', state.soundEnabled ? 'false' : 'true');
      els.motionToggle.setAttribute('aria-pressed', state.reducedMotion ? 'true' : 'false');
      if (state.reducedMotion) document.body.classList.add('reduced-motion');
    } catch (e) { /* ignore */ }
  }

  // ==========================================================================
  // TUTORIAL SYSTEM
  // ==========================================================================

  const TUTORIAL_STEPS = [
    {
      icon: '①',
      title: 'Welcome to Neon Flow',
      text: 'Connect matching colored energy nodes to complete each circuit. Every cell must be filled. Paths cannot cross.'
    },
    {
      icon: '②',
      title: 'Start a Connection',
      text: 'Click or tap any colored node to begin drawing a path. The node will highlight, showing you\'ve started.'
    },
    {
      icon: '③',
      title: 'Draw the Path',
      text: 'Drag across adjacent cells (up/down/left/right) to trace your path. Release on the matching colored node to complete the connection.'
    },
    {
      icon: '④',
      title: 'Complete the Circuit',
      text: 'Connect all node pairs and fill every cell. Use <kbd>U</kbd> to undo, <kbd>R</kbd> to restart, <kbd>H</kbd> for a hint. Press <kbd>M</kbd> to toggle sound, or use the motion button to reduce animations.'
    }
  ];

  function initTutorial() {
    if (state.tutorialCompleted) return;

    // Build tutorial content
    TUTORIAL_STEPS.forEach((step, i) => {
      const div = document.createElement('div');
      div.className = `tutorial-step${i === 0 ? ' active' : ''}`;
      div.dataset.step = i;
      div.innerHTML = `
        <div class="tutorial-step-icon">${step.icon}</div>
        <h3>${step.title}</h3>
        <p>${step.text}</p>
      `;
      els.tutorialContent.appendChild(div);
    });

    // Show tutorial
    els.tutorialOverlay.hidden = false;
    els.tutorialOverlay.setAttribute('aria-hidden', 'false');
    state.tutorialStep = 0;
    updateTutorialUI();
  }

  function updateTutorialUI() {
    const steps = els.tutorialContent.querySelectorAll('.tutorial-step');
    steps.forEach((step, i) => {
      step.classList.toggle('active', i === state.tutorialStep);
    });
    els.tutorialStepIndicator.textContent = `Step ${state.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
    els.tutorialProgressFill.style.width = `${((state.tutorialStep + 1) / TUTORIAL_STEPS.length) * 100}%`;
    els.tutorialPrev.disabled = state.tutorialStep === 0;
    els.tutorialNext.textContent = state.tutorialStep === TUTORIAL_STEPS.length - 1 ? 'Start Playing' : 'Next';
  }

  function nextTutorialStep() {
    if (state.tutorialStep < TUTORIAL_STEPS.length - 1) {
      state.tutorialStep++;
      updateTutorialUI();
    } else {
      completeTutorial();
    }
  }

  function prevTutorialStep() {
    if (state.tutorialStep > 0) {
      state.tutorialStep--;
      updateTutorialUI();
    }
  }

  function completeTutorial() {
    state.tutorialCompleted = true;
    saveProgress();
    els.tutorialOverlay.hidden = true;
    els.tutorialOverlay.setAttribute('aria-hidden', 'true');
  }

  function skipTutorial() {
    completeTutorial();
  }

  // ==========================================================================
  // AUDIO
  // ==========================================================================

  function initAudio() {
    if (!state.soundEnabled) return;
    try {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { state.audioCtx = null; }
  }

  function playTone(freq, duration, type = 'sine', volume = 0.1) {
    if (!state.soundEnabled || !state.audioCtx) return;
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();

    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    const now = state.audioCtx.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.stop(now + duration);
  }

  function sfxClick() { playTone(880, 0.08, 'square', 0.08); }
  function sfxPath() { playTone(440, 0.06, 'sine', 0.06); }
  function sfxComplete() { playTone(660, 0.15, 'sine', 0.1); setTimeout(() => playTone(880, 0.15, 'sine', 0.1), 100); setTimeout(() => playTone(1320, 0.2, 'sine', 0.1), 200); }
  function sfxPerfect() { playTone(880, 0.1, 'sine', 0.12); setTimeout(() => playTone(1320, 0.1, 'sine', 0.12), 80); setTimeout(() => playTone(1760, 0.2, 'sine', 0.12), 160); }
  function sfxUndo() { playTone(220, 0.1, 'sawtooth', 0.08); }
  function sfxError() { playTone(150, 0.15, 'square', 0.1); }
  function sfxHint() { playTone(550, 0.1, 'triangle', 0.08); }

  // ==========================================================================
  // LEVEL GENERATION (ENDLESS)
  // ==========================================================================

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generateEndlessLevel(seed) {
    const rand = seededRandom(seed);
    const size = 5 + Math.floor(rand() * 3) * 2; // 5, 7, or 9
    const maxPairs = Math.min(8, Math.floor((size * size) / 6));
    const numPairs = 3 + Math.floor(rand() * (maxPairs - 2));

    // Generate all cell positions
    const cells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        cells.push({ r, c });
      }
    }

    // Shuffle
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    const nodes = [];
    for (let i = 0; i < numPairs; i++) {
      const color = i + 1;
      nodes.push({ r: cells[i * 2].r, c: cells[i * 2].c, color });
      nodes.push({ r: cells[i * 2 + 1].r, c: cells[i * 2 + 1].c, color });
    }

    // Calculate par (minimum moves = total cells)
    const par = size * size;

    return { size, nodes, par, seed };
  }

  // ==========================================================================
  // BOARD INITIALIZATION
  // ==========================================================================

  function initLevel(levelNum, isEndless = false) {
    state.completed = false;
    state.perfect = false;
    state.moveCount = 0;
    state.paths = {};
    state.activePath = null;
    state.hintActive = false;
    clearTimeout(state.hintTimeout);
    stopTimer();

    let level;
    if (isEndless) {
      state.endlessMode = true;
      state.endlessSeed = levelNum; // use levelNum as seed for endless
      level = generateEndlessLevel(levelNum);
      state.gridSize = level.size;
    } else {
      state.endlessMode = false;
      const def = LEVELS.find(l => l.id === levelNum) || LEVELS[0];
      level = { ...def };
      state.gridSize = level.size;
    }

    state.currentLevel = levelNum;
    state.nodes = level.nodes.map(n => ({ ...n }));

    // Initialize board
    state.board = Array(state.gridSize).fill(null).map(() =>
      Array(state.gridSize).fill(0)
    );

    // Place nodes
    state.nodes.forEach(node => {
      state.board[node.r][node.c] = -node.color;
    });

    // Initialize paths object
    const colors = new Set(state.nodes.map(n => n.color));
    colors.forEach(c => state.paths[c] = []);

    renderBoard();
    updateUI();
    startTimer();

    // Focus first node for keyboard
    if (state.nodes.length > 0) {
      state.keyboardCursor = { r: state.nodes[0].r, c: state.nodes[0].c };
      state.keyboardActive = true;
      updateKeyboardCursor();
    }
  }

  // ==========================================================================
  // RENDERING
  // ==========================================================================

  function renderBoard() {
    const { board, gridSize } = state;
    els.board.style.setProperty('--grid-size', gridSize);
    els.board.innerHTML = '';

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', `Cell ${r + 1}, ${c + 1}`);

        const val = board[r][c];
        if (val < 0) {
          // Node
          const colorIdx = -val;
          cell.classList.add('node');
          cell.style.setProperty('--node-color', NODE_COLORS[colorIdx]);
          cell.style.setProperty('--node-glow', NODE_GLOWS[colorIdx]);
          cell.setAttribute('aria-label', `Energy node ${colorIdx}, row ${r + 1}, column ${c + 1}`);
          cell.setAttribute('tabindex', '0');

          const marker = document.createElement('div');
          marker.className = 'node-marker';
          marker.style.background = NODE_COLORS[colorIdx];
          marker.style.boxShadow = `0 0 12px ${NODE_COLORS[colorIdx]}, 0 0 24px ${NODE_COLORS[colorIdx]}, inset 0 -2px 4px rgba(0,0,0,0.3)`;
          cell.appendChild(marker);
        } else if (val > 0) {
          // Path segment
          cell.classList.add('path-segment');
          cell.style.setProperty('--path-color', NODE_COLORS[val]);
          cell.style.background = NODE_COLORS[val];
          cell.style.boxShadow = `inset 0 0 8px rgba(0,0,0,0.4), 0 0 8px ${NODE_COLORS[val]}`;
        }

        els.board.appendChild(cell);
      }
    }

    renderPathLayer();
  }

  function renderPathLayer() {
    const { paths, gridSize, activePath } = state;
    const cellSize = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell-size')) || 48;
    const gap = 2;
    const offset = gap + cellSize / 2;

    let svgContent = '';

    // Render completed paths
    for (const [color, cells] of Object.entries(paths)) {
      if (cells.length < 2) continue;
      const colorHex = NODE_COLORS[parseInt(color)];
      svgContent += `<path d="${buildPathD(cells, offset, cellSize, gap)}" stroke="${colorHex}" stroke-width="${cellSize * 0.55}" fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#path-glow-${color})"/>`;
    }

    // Render active path being drawn
    if (activePath && activePath.cells.length > 1) {
      const colorHex = NODE_COLORS[activePath.color];
      svgContent += `<path d="${buildPathD(activePath.cells, offset, cellSize, gap)}" stroke="${colorHex}" stroke-width="${cellSize * 0.55}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="8,4" opacity="0.8" filter="url(#path-glow-${activePath.color})"/>`;
    }

    // Add glow filters
    let filters = '';
    const colors = new Set([...Object.keys(paths), activePath?.color].filter(Boolean));
    colors.forEach(c => {
      const hex = NODE_COLORS[c];
      filters += `<filter id="path-glow-${c}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    });

    els.pathLayer.innerHTML = `<svg class="path-svg" viewBox="0 0 ${gridSize * (cellSize + gap)} ${gridSize * (cellSize + gap)}" style="width:100%;height:100%"><defs>${filters}</defs>${svgContent}</svg>`;
  }
  function renderPathLayer() {
  return;
}

  function buildPathD(cells, offset, cellSize, gap) {
    if (cells.length < 2) return '';
    let d = `M${cells[0].c * (cellSize + gap) + offset} ${cells[0].r * (cellSize + gap) + offset}`;
    for (let i = 1; i < cells.length; i++) {
      d += ` L${cells[i].c * (cellSize + gap) + offset} ${cells[i].r * (cellSize + gap) + offset}`;
    }
    return d;
  }

  function updateCell(r, c, val) {
    state.board[r][c] = val;
    const cell = els.board.querySelector(`[data-r="${r}"][data-c="${c}"]`);
    if (!cell) return;

    cell.className = 'cell';
    cell.dataset.r = r;
    cell.dataset.c = c;

    if (val < 0) {
      const colorIdx = -val;
      cell.classList.add('node');
      cell.style.setProperty('--node-color', NODE_COLORS[colorIdx]);
      cell.style.setProperty('--node-glow', NODE_GLOWS[colorIdx]);
      const marker = document.createElement('div');
      marker.className = 'node-marker';
      marker.style.background = NODE_COLORS[colorIdx];
      marker.style.boxShadow = `0 0 12px ${NODE_COLORS[colorIdx]}, 0 0 24px ${NODE_COLORS[colorIdx]}, inset 0 -2px 4px rgba(0,0,0,0.3)`;
      cell.appendChild(marker);
    } else if (val > 0) {
      cell.classList.add('path-segment');
      cell.style.setProperty('--path-color', NODE_COLORS[val]);
      cell.style.background = NODE_COLORS[val];
      cell.style.boxShadow = `inset 0 0 8px rgba(0,0,0,0.4), 0 0 8px ${NODE_COLORS[val]}`;
    }
  }

  function updateKeyboardCursor() {
    // Remove old highlight
    document.querySelectorAll('.cell.keyboard-focus').forEach(el => el.classList.remove('keyboard-focus'));
    const cell = els.board.querySelector(`[data-r="${state.keyboardCursor.r}"][data-c="${state.keyboardCursor.c}"]`);
    if (cell) cell.classList.add('keyboard-focus');
  }

  // ==========================================================================
  // PATH LOGIC
  // ==========================================================================

  function getNodeAt(r, c) {
    const val = state.board[r][c];
    return val < 0 ? -val : null;
  }

  function isValidMove(fromR, fromC, toR, toC, color) {
    // Check bounds
    if (toR < 0 || toR >= state.gridSize || toC < 0 || toC >= state.gridSize) return false;

    // Can't stay in place
    if (fromR === toR && fromC === toC) return false;

    // Must be adjacent (orthogonal only)
    const dr = Math.abs(toR - fromR);
    const dc = Math.abs(toC - fromC);
    if (!((dr === 1 && dc === 0) || (dr === 0 && dc === 1))) return false;

    const targetVal = state.board[toR][toC];

    // Empty cell - always valid
    if (targetVal === 0) return true;

    // Node - only valid if it's the matching color and we're completing the path
    if (targetVal < 0) {
      const nodeColor = -targetVal;
      return nodeColor === color && isPathCompleteable(color, toR, toC);
    }

    // Another path - invalid
    return false;
  }

  function isPathCompleteable(color, targetR, targetC) {
    // Check if connecting to this node would complete the path validly
    // The path must connect the two nodes of this color
    const nodesOfColor = state.nodes.filter(n => n.color === color);
    if (nodesOfColor.length !== 2) return false;

    // Find the other node (not the target)
    const otherNode = nodesOfColor.find(n => !(n.r === targetR && n.c === targetC));
    if (!otherNode) return false;

    // The active path must have started from the other node
    return state.activePath && state.activePath.cells.length > 0 &&
           state.activePath.cells[0].r === otherNode.r && state.activePath.cells[0].c === otherNode.c;
  }

  function startPath(color, r, c) {
    if (state.completed) return false;

    // Check if this cell is a node of this color
    const nodeColor = getNodeAt(r, c);
    if (nodeColor !== color) return false;

    // Check if path already completed for this color
    if (state.paths[color].length > 0) return false;

    state.activePath = { color, cells: [{ r, c }], head: { r, c } };
    sfxClick();
    renderPathLayer();
    updatePathHeadHighlight();
    return true;
  }

  function extendPath(r, c) {
    if (!state.activePath || state.completed) return false;

    const { head, color, cells } = state.activePath;
    if (!isValidMove(head.r, head.c, r, c, color)) {
      sfxError();
      return false;
    }

    // Add to path
    cells.push({ r, c });
    state.activePath.head = { r, c };
    state.moveCount++;
    sfxPath();
    updateMoveCount();

    // Check if completed
    const targetVal = state.board[r][c];
    if (targetVal < 0 && -targetVal === color) {
      completePath(color);
    } else {
      // Mark as temporary path on board
      state.board[r][c] = color;
      updateCell(r, c, color);
    }

    renderPathLayer();
    updatePathHeadHighlight();
    checkWin();
    return true;
  }

  function updatePathHeadHighlight() {
    // Remove old highlights
    document.querySelectorAll('.cell.current-head').forEach(el => el.classList.remove('current-head'));
    document.querySelectorAll('.cell.valid-next').forEach(el => el.classList.remove('valid-next'));

    if (!state.activePath) return;

    const { head, color } = state.activePath;

    // Highlight current head
    const headCell = els.board.querySelector(`[data-r="${head.r}"][data-c="${head.c}"]`);
    if (headCell) headCell.classList.add('current-head');

    // Highlight valid next moves (orthogonal adjacent cells that are empty or the matching target node)
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of directions) {
      const r = head.r + dr;
      const c = head.c + dc;
      if (r < 0 || r >= state.gridSize || c < 0 || c >= state.gridSize) continue;

      const targetVal = state.board[r][c];
      // Valid if empty, or matching node that completes the path
      if (targetVal === 0 || (targetVal < 0 && -targetVal === color && isPathCompleteable(color, r, c))) {
        const cell = els.board.querySelector(`[data-r="${r}"][data-c="${c}"]`);
        if (cell) cell.classList.add('valid-next');
      }
    }
  }

  function completePath(color) {
    const path = state.activePath;
    if (!path) return;

    // Finalize path on board
    path.cells.forEach(({ r, c }) => {
      state.board[r][c] = color;
    });

    state.paths[color] = path.cells.map(({ r, c }) => ({ r, c }));
    state.activePath = null;
    sfxComplete();
    renderPathLayer();
    renderBoard(); // Re-render to show completed paths properly
    updatePathHeadHighlight(); // Clear valid-next highlights
  }

  function undoLastMove() {
    if (state.completed || !state.activePath || state.activePath.cells.length <= 1) {
      sfxError();
      return false;
    }

    // Remove last cell
    const removed = state.activePath.cells.pop();
    if (state.board[removed.r][removed.c] > 0) {
      state.board[removed.r][removed.c] = 0;
      updateCell(removed.r, removed.c, 0);
    }
    state.activePath.head = state.activePath.cells[state.activePath.cells.length - 1];
    state.moveCount = Math.max(0, state.moveCount - 1);
    updateMoveCount();
    sfxUndo();
    renderPathLayer();
    updatePathHeadHighlight();
    els.undoBtn.disabled = state.activePath.cells.length <= 1;
    return true;
  }

  function cancelActivePath() {
    if (!state.activePath) return;
    state.activePath.cells.forEach(({ r, c }) => {
      if (state.board[r][c] > 0) {
        state.board[r][c] = 0;
        updateCell(r, c, 0);
      }
    });
    state.activePath = null;
    renderPathLayer();
    els.undoBtn.disabled = true;
    updatePathHeadHighlight(); // Clear valid-next highlights
  }

  function restartLevel() {
    if (state.endlessMode) {
      initLevel(state.endlessSeed, true);
    } else {
      initLevel(state.currentLevel, false);
    }
    sfxClick();
  }

  // ==========================================================================
  // WIN CHECK
  // ==========================================================================

  function checkWin() {
    // All nodes must be connected
    const colors = new Set(state.nodes.map(n => n.color));
    for (const color of colors) {
      if (state.paths[color].length === 0) return false;
    }

    // All cells must be filled
    for (let r = 0; r < state.gridSize; r++) {
      for (let c = 0; c < state.gridSize; c++) {
        if (state.board[r][c] === 0) return false;
      }
    }

    // Win!
    state.completed = true;
    stopTimer();
    const elapsed = Date.now() - state.startTime;
    const numPairs = new Set(state.nodes.map(n => n.color)).size;
    const isPerfect = state.moveCount === state.gridSize * state.gridSize - numPairs;

    if (isPerfect) {
      state.perfect = true;
      sfxPerfect();
      showPerfectOverlay(elapsed);
    } else {
      sfxComplete();
      showWinOverlay(elapsed);
    }

    // Update best moves
    const key = state.endlessMode ? `endless-${state.endlessSeed}` : state.currentLevel;
    if (!state.bestMoves[key] || state.moveCount < state.bestMoves[key]) {
      state.bestMoves[key] = state.moveCount;
      saveProgress();
    }

    // Mark level completed
    if (!state.endlessMode) {
      state.completedLevels.add(state.currentLevel);
      saveProgress();
      updateLevelList();
      updateOverallProgress();
    }

    return true;
  }

  function showWinOverlay(elapsed) {
    const par = state.gridSize * state.gridSize;
    const rating = state.moveCount === par ? 'Perfect' :
                   state.moveCount <= par * 1.1 ? 'Efficient' : 'Complete';

    els.winStats.innerHTML = `
      <div class="stat-item">
        <span class="stat-label">Moves</span>
        <span class="stat-value">${state.moveCount}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Par</span>
        <span class="stat-value">${par}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Rating</span>
        <span class="stat-value" style="color: var(--accent-${rating === 'Perfect' ? 'green' : rating === 'Efficient' ? 'orange' : 'cyan'})">${rating}</span>
      </div>
      <div class="stat-item" style="grid-column: span 3;">
        <span class="stat-label">Time</span>
        <span class="stat-value">${formatTime(elapsed)}</span>
      </div>
      <div class="stat-item" style="grid-column: span 3;">
        <span class="stat-label">Best</span>
        <span class="stat-value">${state.bestMoves[state.currentLevel] || '—'}</span>
      </div>
    `;

    els.winOverlay.hidden = false;
    els.nextLevelBtn.disabled = state.currentLevel >= LEVELS.length && !state.endlessMode;
  }

  function showPerfectOverlay(elapsed) {
    els.perfectOverlay.hidden = false;
  }

  function hideOverlays() {
    els.winOverlay.hidden = true;
    els.perfectOverlay.hidden = true;
  }

  // ==========================================================================
  // TIMER
  // ==========================================================================

  function startTimer() {
    state.startTime = Date.now();
    state.timerId = setInterval(() => {
      els.timeValue.textContent = formatTime(Date.now() - state.startTime);
    }, 500);
  }

  function stopTimer() {
    clearInterval(state.timerId);
    state.timerId = null;
  }

  // ==========================================================================
  // HINT SYSTEM
  // ==========================================================================

  function showHint() {
    if (state.completed) return;

    // Find first incomplete color
    const colors = new Set(state.nodes.map(n => n.color));
    let targetColor = null;
    for (const color of colors) {
      if (state.paths[color].length === 0) {
        targetColor = color;
        break;
      }
    }

    if (!targetColor) return; // All complete

    // Find the two nodes for this color
    const nodes = state.nodes.filter(n => n.color === targetColor);
    if (nodes.length !== 2) return;

    // Simple hint: highlight the first node and a direction toward the second
    const [node1, node2] = nodes;
    const dr = Math.sign(node2.r - node1.r);
    const dc = Math.sign(node2.c - node1.c);

    let hintR = node1.r, hintC = node1.c;
    // Step one cell toward target
    if (dr !== 0) hintR += dr;
    else if (dc !== 0) hintC += dc;

    // Highlight the starting node and the next cell
    const cell1 = els.board.querySelector(`[data-r="${node1.r}"][data-c="${node1.c}"]`);
    const cell2 = els.board.querySelector(`[data-r="${hintR}"][data-c="${hintC}"]`);

    if (cell1) cell1.classList.add('hint-highlight');
    if (cell2) cell2.classList.add('hint-highlight');

    state.hintActive = true;
    sfxHint();
    showToast('Hint: Start here →', 'info');

    state.hintTimeout = setTimeout(() => {
      document.querySelectorAll('.hint-highlight').forEach(el => el.classList.remove('hint-highlight'));
      state.hintActive = false;
    }, 3000);
  }

  // ==========================================================================
  // UI UPDATES
  // ==========================================================================

  function updateUI() {
    const levelDef = state.endlessMode ? null : LEVELS.find(l => l.id === state.currentLevel);
    els.levelKicker.textContent = state.endlessMode ? `Endless Grid ${state.endlessSeed}` : `Circuit ${state.currentLevel}`;
    els.levelTitle.textContent = levelDef?.name || `Procedural Grid ${state.endlessSeed}`;
    updateMoveCount();
    updateBestDisplay();
    els.timeValue.textContent = '0:00';
    els.undoBtn.disabled = true;
    renderLevelList();
    updateOverallProgress();
  }

  function updateMoveCount() {
    els.movesValue.textContent = state.moveCount;
  }

  function updateBestDisplay() {
    const key = state.endlessMode ? `endless-${state.endlessSeed}` : state.currentLevel;
    els.bestValue.textContent = state.bestMoves[key] || '—';
  }

  function renderLevelList() {
    els.levelList.innerHTML = '';

    if (state.endlessMode) {
      // Show endless info
      const item = document.createElement('li');
      item.className = 'level-item active';
      item.innerHTML = `
        <span class="level-num">∞</span>
        <div class="level-info">
          <div class="level-name">Endless Grid ${state.endlessSeed}</div>
          <div class="level-meta">${state.gridSize}×${state.gridSize} • ${state.nodes.length / 2} pairs</div>
        </div>
      `;
      els.levelList.appendChild(item);
      return;
    }

    LEVELS.forEach(level => {
      const item = document.createElement('li');
      item.className = 'level-item';
      item.dataset.level = level.id;
      const completed = state.completedLevels.has(level.id);
      const active = level.id === state.currentLevel;
      if (completed) item.classList.add('completed');
      if (active) item.classList.add('active');

      item.innerHTML = `
        <span class="level-num">${String(level.id).padStart(2, '0')}</span>
        <div class="level-info">
          <div class="level-name">${level.name}</div>
          <div class="level-meta">${level.size}×${level.size} • ${level.nodes.length / 2} pairs</div>
        </div>
      `;

      item.addEventListener('click', () => {
        if (level.id !== state.currentLevel) {
          initLevel(level.id, false);
          sfxClick();
        }
      });

      els.levelList.appendChild(item);
    });
  }

  function updateLevelList() {
    document.querySelectorAll('.level-item[data-level]').forEach(item => {
      const levelId = parseInt(item.dataset.level);
      if (state.completedLevels.has(levelId)) {
        item.classList.add('completed');
      }
      if (levelId === state.currentLevel) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  }

  function updateOverallProgress() {
    const completed = state.completedLevels.size;
    const total = LEVELS.length;
    els.overallProgress.textContent = `${completed} / ${total}`;
    els.overallProgressBar.style.width = `${(completed / total) * 100}%`;
  }

  // ==========================================================================
  // INPUT HANDLING
  // ==========================================================================

  let dragActive = false;
  let dragColor = null;

  function handleCellDown(r, c) {
    if (state.completed) return;

    const nodeColor = getNodeAt(r, c);
    if (nodeColor) {
      // Clicked on a node
      if (state.paths[nodeColor].length === 0) {
        // Start new path
        startPath(nodeColor, r, c);
        dragActive = true;
        dragColor = nodeColor;

        // Update keyboard cursor
        state.keyboardCursor = { r, c };
        state.keyboardActive = true;
        updateKeyboardCursor();
      } else if (state.activePath && state.activePath.color === nodeColor) {
        // Clicked on the starting node of active path - cancel
        cancelActivePath();
      }
    } else if (state.activePath && state.board[r][c] === 0) {
      // Clicked on empty cell while drawing - try to extend
      // Only allow if adjacent to head
      const { head } = state.activePath;
      const dr = Math.abs(r - head.r);
      const dc = Math.abs(c - head.c);
      if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
        extendPath(r, c);
        dragActive = true;
        dragColor = state.activePath.color;
        state.keyboardCursor = { r, c };
        updateKeyboardCursor();
      }
    }
  }

  function handleCellMove(r, c) {
    if (!dragActive || !state.activePath || state.completed) return;

    const { head, color } = state.activePath;
    // Check if adjacent to current head
    const dr = Math.abs(r - head.r);
    const dc = Math.abs(c - head.c);
    if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
      // Check if it's the next cell in path (not going back)
      if (state.activePath.cells.length >= 2) {
        const prev = state.activePath.cells[state.activePath.cells.length - 2];
        if (prev.r === r && prev.c === c) return; // Going back
      }
      extendPath(r, c);
      state.keyboardCursor = { r, c };
      updateKeyboardCursor();
    }
  }

  function handleCellUp() {
    dragActive = false;
    dragColor = null;
  }

  function handleKeyboard(e) {
    if (state.completed) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!els.winOverlay.hidden) {
          nextLevel();
        } else if (!els.perfectOverlay.hidden) {
          nextLevel();
        }
      }
      return;
    }

    // Global shortcuts
    if (e.key === 'u' || e.key === 'U') { e.preventDefault(); undoLastMove(); return; }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); restartLevel(); return; }
    if (e.key === 'h' || e.key === 'H') { e.preventDefault(); showHint(); return; }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleSound(); return; }
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); toggleMotion(); return; }
    if (e.key === '?' || (e.key === '/' && e.shiftKey)) { e.preventDefault(); openHelp(); return; }
    if (e.key === 'Escape') {
      if (state.activePath) { cancelActivePath(); }
      if (state.keyboardActive) { state.keyboardActive = false; updateKeyboardCursor(); }
      closeHelp();
      return;
    }

    if (!state.keyboardActive) return;

    // Movement
    let moved = false;
    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W':
        e.preventDefault(); state.keyboardCursor.r = clamp(state.keyboardCursor.r - 1, 0, state.gridSize - 1); moved = true; break;
      case 'ArrowDown': case 's': case 'S':
        e.preventDefault(); state.keyboardCursor.r = clamp(state.keyboardCursor.r + 1, 0, state.gridSize - 1); moved = true; break;
      case 'ArrowLeft': case 'a': case 'A':
        e.preventDefault(); state.keyboardCursor.c = clamp(state.keyboardCursor.c - 1, 0, state.gridSize - 1); moved = true; break;
      case 'ArrowRight': case 'd': case 'D':
        e.preventDefault(); state.keyboardCursor.c = clamp(state.keyboardCursor.c + 1, 0, state.gridSize - 1); moved = true; break;
      case 'Enter': case ' ':
        e.preventDefault();
        handleKeyboardAction();
        return;
    }

    if (moved) {
      updateKeyboardCursor();
      // Auto-extend if we're drawing and moved to adjacent cell
      if (state.activePath) {
        const { head } = state.activePath;
        const dr = Math.abs(state.keyboardCursor.r - head.r);
        const dc = Math.abs(state.keyboardCursor.c - head.c);
        if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
          // Check not going back
          if (state.activePath.cells.length < 2 ||
              !(state.activePath.cells[state.activePath.cells.length - 2].r === state.keyboardCursor.r &&
                state.activePath.cells[state.activePath.cells.length - 2].c === state.keyboardCursor.c)) {
            extendPath(state.keyboardCursor.r, state.keyboardCursor.c);
          }
        }
      }
    }
  }

  function handleKeyboardAction() {
    const { r, c } = state.keyboardCursor;
    const nodeColor = getNodeAt(r, c);

    if (nodeColor && state.paths[nodeColor].length === 0) {
      // Start path from this node
      startPath(nodeColor, r, c);
      state.keyboardActive = true;
    } else if (state.activePath && state.board[r][c] === 0) {
      // Try to extend
      const { head } = state.activePath;
      const dr = Math.abs(r - head.r);
      const dc = Math.abs(c - head.c);
      if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
        extendPath(r, c);
      }
    } else if (state.activePath && nodeColor === state.activePath.color) {
      // Clicked on same color node - could be completing or cancelling
      if (isPathCompleteable(state.activePath.color, r, c)) {
        extendPath(r, c);
      } else {
        cancelActivePath();
      }
    }
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    els.soundToggle.setAttribute('aria-pressed', state.soundEnabled ? 'false' : 'true');
    if (state.soundEnabled) {
      initAudio();
      sfxClick();
    }
    saveProgress();
    showToast(state.soundEnabled ? 'Sound enabled' : 'Sound muted', 'info');
  }

  function toggleMotion() {
    state.reducedMotion = !state.reducedMotion;
    els.motionToggle.setAttribute('aria-pressed', state.reducedMotion ? 'true' : 'false');
    document.body.classList.toggle('reduced-motion', state.reducedMotion);
    saveProgress();
    showToast(state.reducedMotion ? 'Animations reduced' : 'Animations enabled', 'info');
  }

  function openHelp() {
    els.helpDialog.showModal();
  }

  function closeHelp() {
    els.helpDialog.close();
  }

  function nextLevel() {
    hideOverlays();
    if (state.endlessMode) {
      initLevel(state.endlessSeed + 1, true);
    } else if (state.currentLevel < LEVELS.length) {
      initLevel(state.currentLevel + 1, false);
    }
    sfxClick();
  }

  // ==========================================================================
  // EVENT LISTENERS
  // ==========================================================================

  function bindEvents() {
    // Board interaction - mouse
    els.board.addEventListener('mousedown', e => {
      const cell = e.target.closest('.cell');
      if (cell) {
        e.preventDefault();
        handleCellDown(parseInt(cell.dataset.r), parseInt(cell.dataset.c));
      }
    });

    els.board.addEventListener('mouseover', e => {
      const cell = e.target.closest('.cell');
      if (cell) {
        handleCellMove(parseInt(cell.dataset.r), parseInt(cell.dataset.c));
      }
    });

    window.addEventListener('mouseup', handleCellUp);

    // Board interaction - touch
    els.board.addEventListener('touchstart', e => {
      const touch = e.touches[0];
      const elem = document.elementFromPoint(touch.clientX, touch.clientY);
      const cell = elem?.closest('.cell');
      if (cell) {
        e.preventDefault();
        handleCellDown(parseInt(cell.dataset.r), parseInt(cell.dataset.c));
      }
    }, { passive: false });

    els.board.addEventListener('touchmove', e => {
      if (!dragActive) return;
      const touch = e.touches[0];
      const elem = document.elementFromPoint(touch.clientX, touch.clientY);
      const cell = elem?.closest('.cell');
      if (cell) {
        e.preventDefault();
        handleCellMove(parseInt(cell.dataset.r), parseInt(cell.dataset.c));
      }
    }, { passive: false });

    window.addEventListener('touchend', handleCellUp);

    // Keyboard
    window.addEventListener('keydown', handleKeyboard);

    // Buttons
    els.restartBtn.addEventListener('click', restartLevel);
    els.undoBtn.addEventListener('click', undoLastMove);
    els.hintBtn.addEventListener('click', showHint);
    els.nextLevelBtn.addEventListener('click', nextLevel);
    els.perfectNextBtn.addEventListener('click', nextLevel);
    els.replayBtn.addEventListener('click', restartLevel);
    els.endlessBtn.addEventListener('click', () => {
      initLevel(1, true);
      sfxClick();
    });
    els.soundToggle.addEventListener('click', toggleSound);
    els.motionToggle.addEventListener('click', toggleMotion);
    els.helpBtn.addEventListener('click', openHelp);
    els.closeHelpBtn.addEventListener('click', closeHelp);
    els.startPlayingBtn.addEventListener('click', closeHelp);

    // Tutorial
    els.tutorialClose.addEventListener('click', skipTutorial);
    els.tutorialPrev.addEventListener('click', prevTutorialStep);
    els.tutorialNext.addEventListener('click', nextTutorialStep);

    // Click outside dialog to close
    els.helpDialog.addEventListener('click', e => {
      if (e.target === els.helpDialog) closeHelp();
    });

    // Level list keyboard navigation
    els.levelList.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const item = e.target.closest('.level-item[data-level]');
        if (item) {
          e.preventDefault();
          const levelId = parseInt(item.dataset.level);
          if (levelId !== state.currentLevel) {
            initLevel(levelId, false);
            sfxClick();
          }
        }
      }
    });
  }

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================

  function init() {
    cacheElements();
    loadProgress();
    initAudio();
    bindEvents();
    renderLevelList();
    updateOverallProgress();
    initLevel(1, false);
    initTutorial();

    // Focus management
    els.board.addEventListener('click', () => {
      els.board.focus();
    });

    console.log('Neon Flow initialized ⚡');
  }

  // Start when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();