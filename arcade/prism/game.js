/**
 * Prism — Game UI & Interaction
 * Handles rendering, input, audio, persistence, and game flow.
 */

// ============================================================================
// Audio System (Web Audio API - generated tones)
// ============================================================================

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let audioEnabled = false;
const audioCache = {};

function getAudioCtx() {
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function resumeAudio() {
  const ctx = getAudioCtx();
  if (ctx.state === "suspended") ctx.resume();
  audioEnabled = true;
}

function playTone(freq, duration, type = "sine", gain = 0.08, delay = 0) {
  if (!audioEnabled) return;
  const ctx = getAudioCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g).connect(ctx.destination);
  const t = ctx.currentTime + delay;
  osc.start(t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.stop(t + duration + 0.05);
}

function playChord(freqs, duration, type = "sine", gain = 0.05) {
  freqs.forEach((f, i) => playTone(f, duration, type, gain, i * 0.03));
}

const SFX = {
  place: () => playTone(523.25, 0.12, "square", 0.06),
  remove: () => playTone(349.23, 0.1, "square", 0.05),
  rotate: () => playTone(659.25, 0.08, "triangle", 0.04),
  select: () => playTone(783.99, 0.06, "sine", 0.04),
  success: () => playChord([523.25, 659.25, 783.99, 1046.5], 0.4, "sine", 0.06),
  error: () => playTone(220, 0.15, "sawtooth", 0.05),
  targetLit: () => playTone(880, 0.1, "sine", 0.05),
  beam: () => playTone(1046.5, 0.03, "sine", 0.02),
  win: () => {
    playChord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.6, "triangle", 0.05);
    setTimeout(() => playChord([1046.5, 1318.5, 1568], 0.4, "sine", 0.04), 200);
  }
};

// ============================================================================
// DOM References
// ============================================================================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const DOM = {
  board: $("#board"),
  beamCanvas: $("#beam-canvas"),
  elementList: $("#element-list"),
  paletteHint: $("#palette-hint"),
  legend: $("#legend"),
  levelLabel: $("#level-label"),
  levelName: $("#level-name"),
  placedCount: $("#placed-count"),
  inventoryTotal: $("#inventory-total"),
  targetsLit: $("#targets-lit"),
  targetsTotal: $("#targets-total"),
  bestCount: $("#best-count"),
  winOverlay: $("#win-overlay"),
  winUsed: $("#win-used"),
  winBest: $("#win-best"),
  nextBtn: $("#next-btn"),
  replayBtn: $("#replay-btn"),
  restartBtn: $("#restart-btn"),
  undoBtn: $("#undo-btn"),
  hintBtn: $("#hint-btn"),
  hintPanel: $("#hint-panel"),
  hintStep: $("#hint-step"),
  hintText: $("#hint-text"),
  hintClose: $("#hint-close"),
  clearBtn: $("#clear-btn"),
  soundBtn: $("#sound-btn"),
  helpBtn: $("#help-btn"),
  helpDialog: $("#help-dialog"),
  closeHelp: $("#close-help"),
  startBtn: $("#start-btn"),
  guide: $("#guide"),
  toast: $("#toast"),
  keysHint: $(".keys-hint"),
  elementLegend: $("#element-legend")
};

// ============================================================================
// Game State
// ============================================================================

let state = null;
let currentLevelIndex = 0;
let animationFrame = null;
let lastSim = null;
let prevLitCount = 0;
let hintTimeout = null;

// ============================================================================
// Initialization
// ============================================================================

function init() {
  loadLevel(0);
  bindEvents();
  renderPalette();
  renderLegend();
  renderElementLegend();
  updateStats();
  checkFirstVisit();
}

function checkFirstVisit() {
  const visited = localStorage.getItem("prism_visited");
  if (!visited) {
    localStorage.setItem("prism_visited", "true");
    DOM.helpDialog.showModal();
  }
}

// ============================================================================
// Level Management
// ============================================================================

function loadLevel(index) {
  if (index < 0 || index >= PrismEngine.LEVELS.length) return;
  currentLevelIndex = index;
  const level = PrismEngine.LEVELS[index];
  state = PrismEngine.createInitialState(level);
  state.levelIndex = index;

  // Load best score
  const progress = PrismEngine.getLevelProgress(level.id);
  state.bestScore = progress.bestScore;

  // Reset UI state
  prevLitCount = 0;
  DOM.winOverlay.hidden = true;
  DOM.undoBtn.disabled = state.history.length === 0;
  clearHint();

  renderBoard();
  renderPalette();
  updateLevelInfo();
  updateStats();
  simulateAndRender();
}

function nextLevel() {
  if (currentLevelIndex < PrismEngine.LEVELS.length - 1) {
    loadLevel(currentLevelIndex + 1);
  }
}

function replayLevel() {
  loadLevel(currentLevelIndex);
}

// ============================================================================
// Rendering — Board
// ============================================================================

function renderBoard() {
  const { board, sources, targets, elements, cursor } = state;
  const gridSize = PrismEngine.GRID_SIZE;

  DOM.board.innerHTML = "";
  DOM.board.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  DOM.board.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.x = x;
      cell.dataset.y = y;
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", `Cell ${x + 1}, ${y + 1}`);

      const key = `${x},${y}`;
      const el = elements.get(key);
      const target = targets.get(key);
      const source = sources.find(s => s.x === x && s.y === y);

      if (source) {
        cell.classList.add("source");
        cell.style.setProperty("--source-color", PrismEngine.COLOR_CSS[source.color] || "#fff");
        cell.setAttribute("aria-label", `Source: ${PrismEngine.COLOR_NAMES[source.color]} beam entering from ${dirName(source.dir)}`);
      }

      if (target) {
        cell.classList.add("target");
        cell.style.setProperty("--target-color", PrismEngine.COLOR_CSS[target.color] || "#fff");
        cell.setAttribute("aria-label", `Target: needs ${PrismEngine.COLOR_NAMES[target.color]}`);
      }

      if (el) {
        cell.classList.add("placed");
        cell.style.setProperty("--el-color", PrismEngine.COLOR_CSS[PrismEngine.ELEMENT_DEFS[el.type].color] || "#fff");
        const placedEl = renderPlacedElement(el);
        cell.appendChild(placedEl);
      }

      if (x === cursor.x && y === cursor.y) {
        cell.classList.add("cursor");
        cell.setAttribute("aria-selected", "true");
      }

      DOM.board.appendChild(cell);
    }
  }

  // Size canvas
  requestAnimationFrame(() => resizeCanvas());
}

function renderPlacedElement(el) {
  const def = PrismEngine.ELEMENT_DEFS[el.type];
  const color = PrismEngine.COLOR_CSS[def.color] || "#fff";
  const wrap = document.createElement("div");
  wrap.className = "placed-element";
  wrap.style.setProperty("--el-color", color);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");

  let pathData = "";
  switch (el.type) {
    case PrismEngine.ELEMENT_TYPE.MIRROR:
      pathData = (el.rotation % 2 === 0) ? "M4 20l16-16" : "M4 4l16 16";
      break;
    case PrismEngine.ELEMENT_TYPE.SPLITTER:
      if (el.rotation % 2 === 0) {
        pathData = "M12 4v16M4 12h16";
      } else {
        pathData = "M12 4v16M4 12h16"; // Same visual, logic differs
      }
      break;
    case PrismEngine.ELEMENT_TYPE.PRISM:
      pathData = "M12 2L2 22h20Z";
      break;
    case PrismEngine.ELEMENT_TYPE.FILTER:
      const filterColors = [PrismEngine.COLOR.RED, PrismEngine.COLOR.GREEN, PrismEngine.COLOR.BLUE];
      const filterColor = PrismEngine.COLOR_CSS[filterColors[el.rotation % 3]] || "#fff";
      pathData = "M4 12h16M12 4v16";
      // We'll add a colored indicator
      break;
    case PrismEngine.ELEMENT_TYPE.BLOCK:
      pathData = "M4 4h16v16H4Z";
      break;
  }

  if (pathData) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
  }

  // Add animated beam indicator for active elements (visual only)
  const beam = document.createElement("div");
  beam.className = "el-beam";
  beam.style.background = color;
  // Position based on element type
  if (el.type === PrismEngine.ELEMENT_TYPE.MIRROR) {
    beam.style.top = "20%"; beam.style.left = "20%";
  } else if (el.type === PrismEngine.ELEMENT_TYPE.SPLITTER) {
    beam.style.top = "50%"; beam.style.left = "50%"; beam.style.transform = "translate(-50%, -50%)";
  } else if (el.type === PrismEngine.ELEMENT_TYPE.PRISM) {
    beam.style.bottom = "15%"; beam.style.left = "50%"; beam.style.transform = "translateX(-50%)";
  } else if (el.type === PrismEngine.ELEMENT_TYPE.FILTER) {
    beam.style.top = "50%"; beam.style.left = "50%"; beam.style.transform = "translate(-50%, -50%)";
  }
  wrap.appendChild(svg);
  wrap.appendChild(beam);
  return wrap;
}

function dirName(dir) {
  return ["top", "right", "bottom", "left"][dir];
}

// ============================================================================
// Rendering — Beams (Canvas)
// ============================================================================

function resizeCanvas() {
  const rect = DOM.board.getBoundingClientRect();
  DOM.beamCanvas.width = rect.width * devicePixelRatio;
  DOM.beamCanvas.height = rect.height * devicePixelRatio;
  DOM.beamCanvas.style.width = rect.width + "px";
  DOM.beamCanvas.style.height = rect.height + "px";
  simulateAndRender();
}

function simulateAndRender() {
  if (!state) return;
  lastSim = PrismEngine.getSimulation(state);
  renderBeams(lastSim);
  updateTargetsVisual(lastSim);
  updateStats();
}

function renderBeams(sim) {
  const ctx = DOM.beamCanvas.getContext("2d");
  const rect = DOM.board.getBoundingClientRect();
  const w = DOM.beamCanvas.width;
  const h = DOM.beamCanvas.height;
  const gridSize = PrismEngine.GRID_SIZE;
  const cellW = rect.width / gridSize;
  const cellH = rect.height / gridSize;

  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = Math.max(2, 3 * devicePixelRatio);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const beam of sim.beams) {
    if (beam.path.length < 2) continue;

    // Group path segments by color for gradient rendering
    let currentColor = beam.path[0].color;
    let segmentStart = beam.path[0];

    for (let i = 1; i < beam.path.length; i++) {
      const pt = beam.path[i];
      if (pt.color !== currentColor || i === beam.path.length - 1) {
        // Render segment from segmentStart to previous point
        renderBeamSegment(ctx, beam.path.slice(0, i), currentColor, cellW, cellH, w, h);
        currentColor = pt.color;
        segmentStart = pt;
      }
    }
    // Render final segment
    renderBeamSegment(ctx, beam.path, currentColor, cellW, cellH, w, h);
  }
}

function renderBeamSegment(ctx, path, color, cellW, cellH, canvasW, canvasH) {
  if (path.length < 2) return;

  const colorCss = PrismEngine.COLOR_CSS[color] || "#fff";
  const glowCss = PrismEngine.COLOR_GLOW[color] || "rgba(255,255,255,0.3)";

  ctx.strokeStyle = colorCss;
  ctx.shadowColor = glowCss;
  ctx.shadowBlur = 12 * devicePixelRatio;

  ctx.beginPath();
  let first = true;
  for (const pt of path) {
    const cx = (pt.x + 0.5) * cellW * devicePixelRatio;
    const cy = (pt.y + 0.5) * cellH * devicePixelRatio;
    if (first) {
      ctx.moveTo(cx, cy);
      first = false;
    } else {
      ctx.lineTo(cx, cy);
    }
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function updateTargetsVisual(sim) {
  for (const [key, target] of state.targets) {
    const hitColor = sim.targetHits.get(key);
    const cell = DOM.board.querySelector(`[data-x="${target.x}"][data-y="${target.y}"]`);
    if (cell) {
      const wasLit = cell.classList.contains("lit");
      const isLit = hitColor && PrismEngine.colorEqual(hitColor, target.color);
      if (isLit !== wasLit) {
        cell.classList.toggle("lit", isLit);
        if (isLit && !wasLit) {
          SFX.targetLit();
          showToast(`Target lit: ${PrismEngine.COLOR_NAMES[target.color]}`);
        }
      }
    }
  }
}

// ============================================================================
// Rendering — Palette & UI
// ============================================================================

function renderPalette() {
  const { inventory, selectedElement } = state;
  DOM.elementList.innerHTML = "";

  let totalItems = 0;
  for (const type of PrismEngine.ELEMENT_ORDER) {
    const def = PrismEngine.ELEMENT_DEFS[type];
    const count = inventory[type] || 0;
    totalItems += count;

    const li = document.createElement("li");
    li.className = "element-item" + (type === selectedElement ? " selected" : "") + (count === 0 ? " empty" : "");
    li.dataset.type = type;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", type === selectedElement ? "true" : "false");
    li.setAttribute("tabindex", "0");

    // Preview
    const preview = document.createElement("div");
    preview.className = "element-preview";
    preview.style.setProperty("--el-color", PrismEngine.COLOR_CSS[def.color] || "#fff");
    const svg = createElementIcon(type, def.color);
    preview.appendChild(svg);
    li.appendChild(preview);

    // Info
    const info = document.createElement("div");
    info.className = "element-info";
    const name = document.createElement("div");
    name.className = "element-name";
    name.textContent = def.name;
    const desc = document.createElement("div");
    desc.className = "element-desc";
    desc.textContent = def.desc;
    info.appendChild(name);
    info.appendChild(desc);
    li.appendChild(info);

    // Count
    const countEl = document.createElement("div");
    countEl.className = "element-count";
    countEl.textContent = count > 0 ? `×${count}` : "—";
    li.appendChild(countEl);

    DOM.elementList.appendChild(li);
  }
  DOM.inventoryTotal.textContent = totalItems;
}

function createElementIcon(type, color) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "28");
  svg.setAttribute("height", "28");
  svg.style.stroke = PrismEngine.COLOR_CSS[color] || "#fff";

  let pathData = "";
  switch (type) {
    case PrismEngine.ELEMENT_TYPE.MIRROR: pathData = "M4 20l16-16"; break;
    case PrismEngine.ELEMENT_TYPE.SPLITTER: pathData = "M12 4v16M4 12h16"; break;
    case PrismEngine.ELEMENT_TYPE.PRISM: pathData = "M12 2L2 22h20Z"; break;
    case PrismEngine.ELEMENT_TYPE.FILTER: pathData = "M4 12h16M12 4v16"; break;
    case PrismEngine.ELEMENT_TYPE.BLOCK: pathData = "M4 4h16v16H4Z"; break;
  }

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathData);
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2.5");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

function renderLegend() {
  DOM.legend.innerHTML = "";
  const colorsSeen = new Set();
  for (const src of state.sources) {
    if (!colorsSeen.has(src.color)) {
      colorsSeen.add(src.color);
      addLegendItem(src.color, "Source");
    }
  }
  for (const target of state.targets.values()) {
    if (!colorsSeen.has(target.color)) {
      colorsSeen.add(target.color);
      addLegendItem(target.color, "Target");
    }
  }
}

function addLegendItem(color, label) {
  const item = document.createElement("div");
  item.className = "legend-item";
  const swatch = document.createElement("span");
  swatch.className = "legend-swatch";
  swatch.style.background = PrismEngine.COLOR_CSS[color] || "#fff";
  swatch.style.boxShadow = `0 0 8px ${PrismEngine.COLOR_CSS[color] || "#fff"}`;
  const text = document.createElement("span");
  text.textContent = `${PrismEngine.COLOR_NAMES[color]} ${label}`;
  item.appendChild(swatch);
  item.appendChild(text);
  DOM.legend.appendChild(item);
}

function renderElementLegend() {
  DOM.elementLegend.innerHTML = "";
  for (const type of PrismEngine.ELEMENT_ORDER) {
    const def = PrismEngine.ELEMENT_DEFS[type];
    const row = document.createElement("div");
    row.className = "legend-row";
    const preview = document.createElement("div");
    preview.className = "el-preview";
    preview.style.setProperty("--el-color", PrismEngine.COLOR_CSS[def.color] || "#fff");
    preview.appendChild(createElementIcon(type, def.color));
    const info = document.createElement("span");
    info.innerHTML = `<strong>${def.name}</strong><small>${def.desc}</small>`;
    row.appendChild(preview);
    row.appendChild(info);
    DOM.elementLegend.appendChild(row);
  }
}

function updateLevelInfo() {
  const level = state.level;
  DOM.levelLabel.textContent = `Level ${level.id}`;
  DOM.levelName.textContent = level.name;
}

function updateStats() {
  const { placedCount, inventory } = state;
  let totalInv = 0;
  for (const v of Object.values(inventory)) totalInv += v;
  DOM.placedCount.textContent = placedCount;
  DOM.inventoryTotal.textContent = totalInv;

  const litCount = PrismEngine.getLitCount(state);
  const totalTargets = state.targets.size;
  DOM.targetsLit.textContent = litCount;
  DOM.targetsTotal.textContent = totalTargets;

  DOM.bestCount.textContent = state.bestScore !== null ? state.bestScore : "—";
  DOM.undoBtn.disabled = state.history.length === 0;

  // Update win stats if showing
  if (!DOM.winOverlay.hidden) {
    DOM.winUsed.textContent = placedCount;
    DOM.winBest.textContent = state.bestScore !== null ? state.bestScore : "—";
  }
}

// ============================================================================
// Input Handling
// ============================================================================

function bindEvents() {
  // Board clicks
  DOM.board.addEventListener("click", onBoardClick);
  DOM.board.addEventListener("contextmenu", e => e.preventDefault());

  // Palette clicks
  DOM.elementList.addEventListener("click", onPaletteClick);
  DOM.elementList.addEventListener("keydown", onPaletteKeydown);

  // Buttons
  DOM.restartBtn.addEventListener("click", replayLevel);
  DOM.undoBtn.addEventListener("click", onUndo);
  DOM.hintBtn.addEventListener("click", showHint);
  DOM.hintClose.addEventListener("click", clearHint);
  DOM.clearBtn.addEventListener("click", onClear);
  DOM.nextBtn.addEventListener("click", nextLevel);
  DOM.replayBtn.addEventListener("click", replayLevel);

  // Sound & Help
  DOM.soundBtn.addEventListener("click", toggleSound);
  DOM.helpBtn.addEventListener("click", () => DOM.helpDialog.showModal());
  DOM.closeHelp.addEventListener("click", () => DOM.helpDialog.close());
  DOM.startBtn.addEventListener("click", () => DOM.helpDialog.close());
  DOM.helpDialog.addEventListener("click", e => { if (e.target === DOM.helpDialog) DOM.helpDialog.close(); });

  // Keyboard
  window.addEventListener("keydown", onKeydown);

  // Resize
  window.addEventListener("resize", () => requestAnimationFrame(resizeCanvas));

  // Touch support for board
  DOM.board.addEventListener("touchstart", e => { e.preventDefault(); }, { passive: false });
}

function onBoardClick(e) {
  resumeAudio();
  // Guard: ignore clicks that originated from palette (Playwright quirk)
  if (e.target.closest(".palette")) return;
  const cell = e.target.closest(".cell");
  if (!cell) return;
  clearHint();
  const x = parseInt(cell.dataset.x, 10);
  const y = parseInt(cell.dataset.y, 10);
  const key = `${x},${y}`;

  // Can't place on sources or targets
  if (state.sources.some(s => s.x === x && s.y === y)) return;
  if (state.targets.has(key)) return;

  const existing = state.elements.get(key);
  if (existing) {
    // Right click or Shift click -> rotate
    if (e.button === 2 || e.shiftKey) {
      if (PrismEngine.rotateElement(state, x, y)) {
        SFX.rotate();
        renderBoard();
        simulateAndRender();
        updatePaletteSelection();
      }
    } else {
      // Left click on occupied -> remove
      if (PrismEngine.removeElement(state, x, y)) {
        SFX.remove();
        renderBoard();
        simulateAndRender();
        updatePaletteSelection();
      }
    }
  } else {
    // Empty cell -> place selected element
    if (PrismEngine.placeElement(state, x, y, state.selectedElement, state.selectedRotation)) {
      SFX.place();
      renderBoard();
      simulateAndRender();
      updatePaletteSelection();
      checkWinCondition();
    } else {
      SFX.error();
      showToast("No more of that element!");
    }
  }
}

function onPaletteClick(e) {
  const item = e.target.closest(".element-item");
  if (!item || item.classList.contains("empty")) return;
  const type = item.dataset.type;
  if (PrismEngine.setSelectedElement(state, type)) {
    SFX.select();
    updatePaletteSelection();
  }
}

function onPaletteKeydown(e) {
  if (e.key >= "1" && e.key <= "5") {
    const idx = parseInt(e.key, 10) - 1;
    const type = PrismEngine.ELEMENT_ORDER[idx];
    if (type && PrismEngine.setSelectedElement(state, type)) {
      SFX.select();
      updatePaletteSelection();
    }
  } else if (e.key === "Enter" || e.key === " ") {
    const item = e.target.closest(".element-item");
    if (item && !item.classList.contains("empty")) {
      const type = item.dataset.type;
      if (PrismEngine.setSelectedElement(state, type)) {
        SFX.select();
        updatePaletteSelection();
      }
    }
  }
}

function updatePaletteSelection() {
  $$(".element-item", DOM.elementList).forEach(item => {
    const selected = item.dataset.type === state.selectedElement;
    item.classList.toggle("selected", selected);
    item.setAttribute("aria-selected", selected);
  });
}

function onUndo() {
  resumeAudio();
  clearHint();
  if (PrismEngine.undo(state)) {
    SFX.remove();
    renderBoard();
    simulateAndRender();
    updatePaletteSelection();
    updateStats();
  }
}

function onClear() {
  resumeAudio();
  clearHint();
  // Save current elements for history
  const previousElements = new Map(state.elements);
  for (const [key, el] of state.elements) {
    state.inventory[el.type]++;
  }
  state.elements.clear();
  state.placedCount = 0;
  state.history.push({ type: "clear", previousElements });
  SFX.remove();
  renderBoard();
  simulateAndRender();
  updatePaletteSelection();
  updateStats();
  showToast("Board cleared");
}

function onKeydown(e) {
  // Don't handle keys if dialog open
  if (DOM.helpDialog.open) return;

  // H for a contextual hint
  if (e.key === "h" || e.key === "H") {
    showHint();
    e.preventDefault();
    return;
  }

  // Number keys for element selection
  if (e.key >= "1" && e.key <= "5" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const idx = parseInt(e.key, 10) - 1;
    const type = PrismEngine.ELEMENT_ORDER[idx];
    if (type && PrismEngine.setSelectedElement(state, type)) {
      SFX.select();
      updatePaletteSelection();
      e.preventDefault();
    }
    return;
  }

  // Arrow keys for cursor movement
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    resumeAudio();
    moveCursor(e.key);
    e.preventDefault();
    return;
  }

  // Enter/Space to place/rotate
  if (e.key === "Enter" || e.key === " ") {
    resumeAudio();
    clearHint();
    const x = state.cursor.x;
    const y = state.cursor.y;
    const key = `${x},${y}`;
    const existing = state.elements.get(key);

    // Can't place on sources/targets
    if (state.sources.some(s => s.x === x && s.y === y)) return;
    if (state.targets.has(key)) return;

    if (existing) {
      if (PrismEngine.rotateElement(state, x, y)) {
        SFX.rotate();
        renderBoard();
        simulateAndRender();
        updatePaletteSelection();
      }
    } else {
      if (PrismEngine.placeElement(state, x, y, state.selectedElement, state.selectedRotation)) {
        SFX.place();
        renderBoard();
        simulateAndRender();
        updatePaletteSelection();
        checkWinCondition();
      } else {
        SFX.error();
        showToast("No more of that element!");
      }
    }
    e.preventDefault();
    return;
  }

  // Delete/Backspace to remove
  if (e.key === "Delete" || e.key === "Backspace") {
    resumeAudio();
    clearHint();
    const x = state.cursor.x;
    const y = state.cursor.y;
    if (PrismEngine.removeElement(state, x, y)) {
      SFX.remove();
      renderBoard();
      simulateAndRender();
      updatePaletteSelection();
    }
    e.preventDefault();
    return;
  }

  // R to restart
  if (e.key === "r" || e.key === "R") {
    resumeAudio();
    clearHint();
    replayLevel();
    e.preventDefault();
    return;
  }

  // Z to undo
  if ((e.key === "z" || e.key === "Z") && !e.ctrlKey && !e.metaKey) {
    resumeAudio();
    clearHint();
    onUndo();
    e.preventDefault();
    return;
  }

  // C to clear
  if ((e.key === "c" || e.key === "C") && !e.ctrlKey && !e.metaKey) {
    resumeAudio();
    clearHint();
    onClear();
    e.preventDefault();
    return;
  }

  // M to mute
  if (e.key === "m" || e.key === "M") {
    toggleSound();
    e.preventDefault();
    return;
  }

  // ? for help
  if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
    DOM.helpDialog.showModal();
    e.preventDefault();
    return;
  }
}

function moveCursor(key) {
  let { x, y } = state.cursor;
  switch (key) {
    case "ArrowUp": y = Math.max(0, y - 1); break;
    case "ArrowDown": y = Math.min(PrismEngine.GRID_SIZE - 1, y + 1); break;
    case "ArrowLeft": x = Math.max(0, x - 1); break;
    case "ArrowRight": x = Math.min(PrismEngine.GRID_SIZE - 1, x + 1); break;
  }
  if (x !== state.cursor.x || y !== state.cursor.y) {
    state.cursor = { x, y };
    renderBoard(); // Re-render to move cursor highlight
  }
}

function toggleSound() {
  audioEnabled = !audioEnabled;
  DOM.soundBtn.setAttribute("aria-pressed", audioEnabled);
  if (audioEnabled) resumeAudio();
  showToast(audioEnabled ? "Sound on" : "Sound off");
}

// ============================================================================
// Win Condition
// ============================================================================

function checkWinCondition() {
  if (PrismEngine.checkWin(state)) {
    clearHint();
    state.completed = true;
    const used = state.placedCount;
    const progress = PrismEngine.markLevelComplete(state.level.id, used);
    state.bestScore = progress.bestScores[state.level.id];

    SFX.win();
    DOM.winUsed.textContent = used;
    DOM.winBest.textContent = state.bestScore;
    DOM.winOverlay.hidden = false;
    updateStats();
    showToast("Level complete!");
  }
}

// ============================================================================
// Hints
// ============================================================================

function getContextualHint() {
  const solution = PrismEngine.SOLUTIONS[currentLevelIndex] || [];
  const solutionKeys = new Set(solution.map(step => `${step.x},${step.y}`));

  if (state.completed || !DOM.winOverlay.hidden) {
    return { kind: "done", step: "Circuit complete", message: "This circuit is already solved. Nice work!" };
  }

  // Remove distractions first so the player has the inventory the solution needs.
  for (const [key, element] of state.elements) {
    if (!solutionKeys.has(key)) {
      const [x, y] = key.split(",").map(Number);
      const def = PrismEngine.ELEMENT_DEFS[element.type];
      return {
        kind: "remove",
        x,
        y,
        step: "Cleanup hint",
        message: `Remove the extra ${def.name} at column ${x + 1}, row ${y + 1}. It is not needed for this circuit.`
      };
    }
  }

  for (let index = 0; index < solution.length; index += 1) {
    const step = solution[index];
    const key = `${step.x},${step.y}`;
    const existing = state.elements.get(key);
    const def = PrismEngine.ELEMENT_DEFS[step.type];
    const stepLabel = `Hint ${index + 1} of ${solution.length}`;

    if (!existing) {
      return {
        kind: "place",
        type: step.type,
        rotation: step.rotation,
        x: step.x,
        y: step.y,
        step: stepLabel,
        message: `Place the ${def.name} at column ${step.x + 1}, row ${step.y + 1}.`
      };
    }

    if (existing.type !== step.type) {
      const existingDef = PrismEngine.ELEMENT_DEFS[existing.type];
      return {
        kind: "replace",
        type: step.type,
        rotation: step.rotation,
        x: step.x,
        y: step.y,
        step: stepLabel,
        message: `Column ${step.x + 1}, row ${step.y + 1} needs a ${def.name}. Remove the current ${existingDef.name} first.`
      };
    }

    if (existing.rotation !== step.rotation) {
      const turns = (step.rotation - existing.rotation + def.rotations) % def.rotations;
      let detail = "";
      if (step.type === PrismEngine.ELEMENT_TYPE.MIRROR) {
        detail = step.rotation % 2 === 0 ? " so it looks like \\" : " so it looks like /";
      } else if (step.type === PrismEngine.ELEMENT_TYPE.FILTER) {
        detail = ` to ${["Red", "Green", "Blue"][step.rotation % 3]}`;
      }
      return {
        kind: "rotate",
        x: step.x,
        y: step.y,
        step: stepLabel,
        message: `Rotate the ${def.name} at column ${step.x + 1}, row ${step.y + 1} ${turns} ${turns === 1 ? "time" : "times"} clockwise${detail}.`
      };
    }
  }

  return {
    kind: "done",
    step: "All set",
    message: "The layout matches the solution. Check that every target is glowing."
  };
}

function showHint() {
  resumeAudio();
  const hint = getContextualHint();
  DOM.hintStep.textContent = hint.step;
  DOM.hintText.textContent = hint.message;
  DOM.hintPanel.hidden = false;

  if (Number.isInteger(hint.x) && Number.isInteger(hint.y)) {
    state.cursor = { x: hint.x, y: hint.y };
    $$(".cell.cursor", DOM.board).forEach(cell => {
      cell.classList.remove("cursor");
      cell.removeAttribute("aria-selected");
    });

    const cell = DOM.board.querySelector(`[data-x="${hint.x}"][data-y="${hint.y}"]`);
    if (cell) {
      cell.classList.add("cursor");
      cell.setAttribute("aria-selected", "true");
      cell.classList.remove("hint");
      void cell.offsetWidth;
      cell.classList.add("hint");
      window.clearTimeout(hintTimeout);
      hintTimeout = window.setTimeout(() => cell.classList.remove("hint"), 4200);
    }

    if (hint.kind === "place" || hint.kind === "replace") {
      PrismEngine.setSelectedElement(state, hint.type);
      state.selectedRotation = hint.rotation;
      updatePaletteSelection();
    }
  }

  SFX.select();
}

function clearHint() {
  window.clearTimeout(hintTimeout);
  hintTimeout = null;
  DOM.hintPanel.hidden = true;
  $$(".cell.hint", DOM.board).forEach(cell => cell.classList.remove("hint"));
}

// ============================================================================
// Toast Notifications
// ============================================================================

let toastTimeout = null;
function showToast(message) {
  DOM.toast.textContent = message;
  DOM.toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    DOM.toast.classList.remove("show");
  }, 2000);
}

// ============================================================================
// Start
// ============================================================================

document.addEventListener("DOMContentLoaded", init);