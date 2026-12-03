(function () {
  "use strict";

  const Engine = window.LumenEngine;
  const STORAGE_KEY = "lumen-link-progress-v1";
  const STAR_PATH =
    "m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5-4.7-4.6 6.5-.9L12 2.6Z";

  const elements = {
    board: document.getElementById("board"),
    levelList: document.getElementById("level-list"),
    levelCount: document.getElementById("level-count"),
    levelKicker: document.getElementById("level-kicker"),
    levelTitle: document.getElementById("level-title"),
    moves: document.getElementById("moves-value"),
    par: document.getElementById("par-value"),
    lit: document.getElementById("lit-value"),
    overallProgress: document.getElementById("overall-progress"),
    overallProgressBar: document.getElementById("overall-progress-bar"),
    restart: document.getElementById("restart-button"),
    undo: document.getElementById("undo-button"),
    hint: document.getElementById("hint-button"),
    soundToggle: document.getElementById("sound-toggle"),
    helpButton: document.getElementById("help-button"),
    helpDialog: document.getElementById("help-dialog"),
    closeHelp: document.getElementById("close-help-button"),
    startPlaying: document.getElementById("start-playing-button"),
    winOverlay: document.getElementById("win-overlay"),
    winStars: document.getElementById("win-stars"),
    winSummary: document.getElementById("win-summary"),
    nextLevel: document.getElementById("next-level-button"),
    replay: document.getElementById("replay-button"),
    toast: document.getElementById("toast"),
  };

  let progress = loadProgress();
  let currentLevelIndex = 0;
  let level = Engine.createLevel(currentLevelIndex);
  let moves = 0;
  let history = [];
  let tileElements = [];
  let poweredCount = 1;
  let levelComplete = false;
  let audioContext = null;
  let userInteracted = false;
  let toastTimer = null;
  let hintTimer = null;
  let winTimer = null;

  function loadProgress() {
    const fallback = { completed: {}, sound: true };
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        return fallback;
      }
      const parsed = JSON.parse(stored);
      return {
        completed:
          parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        sound: parsed.sound !== false,
      };
    } catch (error) {
      return fallback;
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      // The game still works when storage is unavailable.
    }
  }

  function padNumber(value) {
    return String(value).padStart(2, "0");
  }

  function renderLevelList() {
    elements.levelList.innerHTML = "";
    elements.levelCount.textContent = padNumber(Engine.LEVEL_CONFIGS.length);

    Engine.LEVEL_CONFIGS.forEach((config, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const best = progress.completed[index];
      const isCompleted = Number.isFinite(best);
      const isActive = index === currentLevelIndex;

      button.type = "button";
      button.className = "level-button";
      button.classList.toggle("active", isActive);
      button.classList.toggle("completed", isCompleted);
      button.setAttribute("aria-label", `Level ${index + 1}: ${config.title}${isCompleted ? `, best ${best} moves` : ""}`);
      if (isActive) {
        button.setAttribute("aria-current", "step");
      }

      const number = document.createElement("span");
      number.className = "level-number";
      number.textContent = padNumber(index + 1);

      const name = document.createElement("span");
      name.className = "level-name";
      name.textContent = config.title;

      const state = document.createElement("span");
      state.className = "level-state";
      state.textContent = isCompleted ? `${best} mv` : isActive ? "PLAY" : "—";

      button.append(number, name, state);
      button.addEventListener("click", () => startLevel(index));
      item.appendChild(button);
      elements.levelList.appendChild(item);
    });

    updateOverallProgress();
  }

  function updateOverallProgress() {
    const completedCount = Engine.LEVEL_CONFIGS.reduce((count, _, index) => {
      return count + (Number.isFinite(progress.completed[index]) ? 1 : 0);
    }, 0);
    const total = Engine.LEVEL_CONFIGS.length;
    elements.overallProgress.textContent = `${completedCount} / ${total}`;
    elements.overallProgressBar.style.width = `${(completedCount / total) * 100}%`;
  }

  function buildTileContent(mask, isGoal, isSource) {
    const lines = Engine.maskDirections(mask)
      .map((direction) => {
        const x2 = 50 + direction.dc * 50;
        const y2 = 50 + direction.dr * 50;
        return `<line class="pipe" x1="50" y1="50" x2="${x2}" y2="${y2}" />`;
      })
      .join("");
    const goalRing = isGoal
      ? '<circle class="goal-ring" cx="50" cy="50" r="17" />'
      : "";
    const sourceBadge = isSource
      ? '<span class="source-badge" aria-hidden="true">S</span>'
      : "";

    return `<svg class="tile-pipes" viewBox="0 0 100 100" aria-hidden="true">${lines}<circle class="node" cx="50" cy="50" r="9" />${goalRing}</svg>${sourceBadge}`;
  }

  function updateTileLabel(index) {
    const tile = tileElements[index];
    if (!tile) {
      return;
    }
    const row = Math.floor(index / level.cols) + 1;
    const col = (index % level.cols) + 1;
    const powered = tile.classList.contains("powered");
    const isSource = index === level.source;
    const isGoal = level.goals.includes(index);
    const connections = Engine.maskDirections(level.currentMasks[index])
      .map((direction) => direction.name)
      .join(", ");
    const role = isSource ? "source" : isGoal ? "goal node" : "relay node";
    const action = isSource ? "fixed" : "activate to rotate clockwise";
    tile.setAttribute(
      "aria-label",
      `Row ${row}, column ${col}: ${role}, ${powered ? "powered" : "unpowered"}, connections ${connections}. ${action}.`
    );
  }

  function renderBoard() {
    elements.board.innerHTML = "";
    elements.board.style.setProperty("--cols", level.cols);
    elements.board.style.setProperty("--rows", level.rows);
    elements.board.setAttribute("aria-label", `${level.title} circuit puzzle, ${level.rows} by ${level.cols} tiles`);
    tileElements = [];

    for (let index = 0; index < level.currentMasks.length; index += 1) {
      const tile = document.createElement("button");
      const isSource = index === level.source;
      const isGoal = level.goals.includes(index);

      tile.type = "button";
      tile.className = "tile";
      tile.classList.toggle("source", isSource);
      tile.dataset.index = String(index);
      tile.style.setProperty("--rotation", `${level.rotations[index] * 90}deg`);
      tile.innerHTML = buildTileContent(level.solutionMasks[index], isGoal, isSource);
      tile.addEventListener("click", (event) => {
        rotateTile(index, event.shiftKey ? -1 : 1);
      });
      tile.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        rotateTile(index, -1);
      });
      tile.addEventListener("keydown", (event) => handleTileKeydown(event, index));

      elements.board.appendChild(tile);
      tileElements.push(tile);
    }

    updatePower();
    tileElements.forEach((_, index) => updateTileLabel(index));
  }

  function updateHUD() {
    elements.levelKicker.textContent = `Level ${padNumber(currentLevelIndex + 1)}`;
    elements.levelTitle.textContent = level.title;
    elements.moves.textContent = String(moves);
    elements.par.textContent = String(level.par);
  }

  function updateUndoState() {
    elements.undo.disabled = history.length === 0 || levelComplete;
  }

  function updatePower() {
    const powered = Engine.getPoweredCells(level);
    const nextPoweredCount = powered.filter(Boolean).length;

    tileElements.forEach((tile, index) => {
      tile.classList.toggle("powered", powered[index]);
      tile.setAttribute("aria-pressed", String(powered[index]));
      updateTileLabel(index);
    });

    if (nextPoweredCount > poweredCount) {
      playSound("connect", nextPoweredCount - poweredCount);
    }
    poweredCount = nextPoweredCount;
    elements.lit.textContent = `${poweredCount} / ${level.currentMasks.length}`;

    if (poweredCount === level.currentMasks.length && !levelComplete) {
      levelComplete = true;
      updateUndoState();
      window.clearTimeout(winTimer);
      winTimer = window.setTimeout(showWin, 340);
    }
  }

  function rotateTile(index, direction) {
    if (levelComplete || index === level.source) {
      return;
    }

    history.push({ index, rotation: level.rotations[index] });
    level.rotations[index] = Engine.normalizeRotation(level.rotations[index] + direction);
    level.currentMasks[index] = Engine.rotateMask(
      level.solutionMasks[index],
      level.rotations[index]
    );
    moves += 1;

    tileElements[index].style.setProperty(
      "--rotation",
      `${level.rotations[index] * 90}deg`
    );
    updateHUD();
    updateUndoState();
    updatePower();
    playSound("rotate");
  }

  function undoMove() {
    if (history.length === 0 || levelComplete) {
      return;
    }

    const previous = history.pop();
    level.rotations[previous.index] = previous.rotation;
    level.currentMasks[previous.index] = Engine.rotateMask(
      level.solutionMasks[previous.index],
      previous.rotation
    );
    moves = Math.max(0, moves - 1);

    tileElements[previous.index].style.setProperty(
      "--rotation",
      `${previous.rotation * 90}deg`
    );
    updateHUD();
    updateUndoState();
    updatePower();
    playSound("undo");
  }

  function restartLevel() {
    startLevel(currentLevelIndex);
    playSound("restart");
  }

  function startLevel(index) {
    window.clearTimeout(winTimer);
    window.clearTimeout(hintTimer);
    currentLevelIndex = Math.max(0, Math.min(Engine.LEVEL_CONFIGS.length - 1, index));
    level = Engine.createLevel(currentLevelIndex);
    moves = 0;
    history = [];
    poweredCount = 1;
    levelComplete = false;
    elements.winOverlay.hidden = true;
    window.clearTimeout(toastTimer);
    elements.toast.textContent = "";
    elements.toast.classList.remove("show");

    renderLevelList();
    updateHUD();
    renderBoard();
    updateUndoState();
  }

  function showHint() {
    if (levelComplete) {
      return;
    }

    const candidates = [];
    level.currentMasks.forEach((mask, index) => {
      if (index !== level.source && mask !== level.solutionMasks[index]) {
        candidates.push(index);
      }
    });

    if (candidates.length === 0) {
      showToast("Every tile is aligned. Follow the glowing connections!");
      return;
    }

    const index = candidates[0];
    const tile = tileElements[index];
    tile.classList.remove("hint");
    void tile.offsetWidth;
    tile.classList.add("hint");
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => tile.classList.remove("hint"), 2600);
    showToast("This tile needs a turn. Try rotating it.");
    playSound("hint");
  }

  function calculateStars() {
    const grace = Math.max(4, Math.ceil(level.par * 0.35));
    if (moves <= level.par) {
      return 3;
    }
    if (moves <= level.par + grace) {
      return 2;
    }
    return 1;
  }

  function showWin() {
    const stars = calculateStars();
    const previousBest = progress.completed[currentLevelIndex];
    if (!Number.isFinite(previousBest) || moves < previousBest) {
      progress.completed[currentLevelIndex] = moves;
      saveProgress();
    }

    elements.winStars.innerHTML = [1, 2, 3]
      .map((star) => {
        const earned = star <= stars ? " earned" : "";
        return `<svg class="star${earned}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" /></svg>`;
      })
      .join("");
    elements.winStars.setAttribute(
      "aria-label",
      `${stars} out of 3 stars earned`
    );

    if (moves <= level.par) {
      elements.winSummary.textContent = `${moves} moves — par is ${level.par}. A perfect flow.`;
    } else {
      elements.winSummary.textContent = `${moves} moves — par is ${level.par}. Every node is glowing.`;
    }

    const isLastLevel = currentLevelIndex === Engine.LEVEL_CONFIGS.length - 1;
    elements.nextLevel.textContent = isLastLevel ? "Play again" : "Next circuit";
    elements.winOverlay.hidden = false;
    renderLevelList();
    updateUndoState();
    playSound("win");
    window.setTimeout(() => elements.nextLevel.focus(), 60);
  }

  function goToNextLevel() {
    if (currentLevelIndex === Engine.LEVEL_CONFIGS.length - 1) {
      startLevel(0);
      showToast("All circuits restored. Ready for another lap?");
    } else {
      startLevel(currentLevelIndex + 1);
    }
  }

  function handleTileKeydown(event, index) {
    const key = event.key;
    const row = Math.floor(index / level.cols);
    const col = index % level.cols;
    let nextIndex = index;

    if (key === "ArrowUp" && row > 0) {
      nextIndex = index - level.cols;
    } else if (key === "ArrowDown" && row < level.rows - 1) {
      nextIndex = index + level.cols;
    } else if (key === "ArrowLeft" && col > 0) {
      nextIndex = index - 1;
    } else if (key === "ArrowRight" && col < level.cols - 1) {
      nextIndex = index + 1;
    } else if (key === " " || key === "Enter") {
      event.preventDefault();
      rotateTile(index, event.shiftKey ? -1 : 1);
      return;
    } else {
      return;
    }

    event.preventDefault();
    tileElements[nextIndex].focus();
  }

  function ensureAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    if (!audioContext) {
      audioContext = new AudioContextClass();
    }
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  }

  function tone(frequency, start, duration, type, volume) {
    const context = ensureAudio();
    if (!context) {
      return;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function playSound(kind, intensity) {
    if (!progress.sound || !userInteracted) {
      return;
    }
    const context = ensureAudio();
    if (!context) {
      return;
    }
    const now = context.currentTime;
    const amount = intensity || 1;

    if (kind === "rotate") {
      tone(190 + Math.random() * 35, now, 0.055, "triangle", 0.022);
    } else if (kind === "connect") {
      tone(390 + Math.min(amount, 6) * 45, now, 0.12, "sine", 0.032);
      tone(780 + Math.min(amount, 6) * 35, now + 0.025, 0.09, "sine", 0.014);
    } else if (kind === "undo") {
      tone(260, now, 0.06, "triangle", 0.018);
      tone(195, now + 0.035, 0.07, "triangle", 0.015);
    } else if (kind === "restart") {
      tone(330, now, 0.07, "sine", 0.018);
      tone(440, now + 0.05, 0.08, "sine", 0.016);
    } else if (kind === "hint") {
      tone(660, now, 0.09, "sine", 0.022);
      tone(880, now + 0.07, 0.12, "sine", 0.018);
    } else if (kind === "win") {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        tone(frequency, now + index * 0.095, 0.28, "sine", 0.03);
      });
    }
  }

  function updateSoundButton() {
    elements.soundToggle.setAttribute("aria-pressed", String(progress.sound));
    elements.soundToggle.setAttribute("aria-label", progress.sound ? "Mute sound" : "Enable sound");
  }

  function toggleSound() {
    progress.sound = !progress.sound;
    saveProgress();
    updateSoundButton();
    if (progress.sound) {
      playSound("connect");
    }
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("show");
    }, 2500);
  }

  function openHelp() {
    if (!elements.helpDialog.open) {
      elements.helpDialog.showModal();
    }
  }

  function closeHelp() {
    elements.helpDialog.close();
  }

  document.addEventListener("pointerdown", () => {
    userInteracted = true;
  }, { once: true });
  document.addEventListener("keydown", () => {
    userInteracted = true;
  }, { once: true });

  elements.restart.addEventListener("click", restartLevel);
  elements.undo.addEventListener("click", undoMove);
  elements.hint.addEventListener("click", showHint);
  elements.soundToggle.addEventListener("click", toggleSound);
  elements.helpButton.addEventListener("click", openHelp);
  elements.closeHelp.addEventListener("click", closeHelp);
  elements.startPlaying.addEventListener("click", closeHelp);
  elements.nextLevel.addEventListener("click", goToNextLevel);
  elements.replay.addEventListener("click", () => startLevel(currentLevelIndex));
  elements.helpDialog.addEventListener("click", (event) => {
    if (event.target === elements.helpDialog) {
      closeHelp();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (elements.helpDialog.open || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      restartLevel();
    }
  });

  updateSoundButton();
  startLevel(0);
})();
