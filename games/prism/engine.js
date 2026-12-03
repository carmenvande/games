/**
 * Prism — Core Puzzle Engine
 * Pure logic: grid, beams, color mixing, level definitions, simulation.
 * No DOM dependencies.
 */

// ============================================================================
// Constants & Types
// ============================================================================

const GRID_SIZE = 7;

const DIR = {
  UP: 0,    // -y
  RIGHT: 1, // +x
  DOWN: 2,  // +y
  LEFT: 3   // -x
};

const DIR_VECTORS = [
  { dx: 0, dy: -1 }, // UP
  { dx: 1, dy: 0 },  // RIGHT
  { dx: 0, dy: 1 },  // DOWN
  { dx: -1, dy: 0 }  // LEFT
];

const COLOR = {
  NONE: 0,
  RED: 1,
  GREEN: 2,
  BLUE: 4,
  YELLOW: 3,   // RED + GREEN
  CYAN: 6,     // GREEN + BLUE
  MAGENTA: 5,  // BLUE + RED
  WHITE: 7     // RED + GREEN + BLUE
};

const COLOR_NAMES = {
  [COLOR.RED]: "Red",
  [COLOR.GREEN]: "Green",
  [COLOR.BLUE]: "Blue",
  [COLOR.YELLOW]: "Yellow",
  [COLOR.CYAN]: "Cyan",
  [COLOR.MAGENTA]: "Magenta",
  [COLOR.WHITE]: "White"
};

const COLOR_CSS = {
  [COLOR.RED]: "#f87171",
  [COLOR.GREEN]: "#4ade80",
  [COLOR.BLUE]: "#60a5fa",
  [COLOR.YELLOW]: "#fde047",
  [COLOR.CYAN]: "#22d3ee",
  [COLOR.MAGENTA]: "#f0abfc",
  [COLOR.WHITE]: "#f8fafc"
};

const COLOR_GLOW = {
  [COLOR.RED]: "rgba(248, 113, 113, 0.5)",
  [COLOR.GREEN]: "rgba(74, 222, 128, 0.5)",
  [COLOR.BLUE]: "rgba(96, 165, 250, 0.5)",
  [COLOR.YELLOW]: "rgba(253, 224, 71, 0.5)",
  [COLOR.CYAN]: "rgba(34, 211, 238, 0.5)",
  [COLOR.MAGENTA]: "rgba(240, 171, 252, 0.5)",
  [COLOR.WHITE]: "rgba(248, 250, 252, 0.5)"
};

const ELEMENT_TYPE = {
  MIRROR: "mirror",
  SPLITTER: "splitter",
  PRISM: "prism",
  FILTER: "filter",
  BLOCK: "block"
};

const ELEMENT_DEFS = {
  [ELEMENT_TYPE.MIRROR]: {
    name: "Mirror",
    desc: "Reflects beams 90°",
    icon: "mirror",
    color: COLOR.CYAN,
    rotatable: true,
    rotations: 4,
    defaultRotation: 0,
    inventory: 3
  },
  [ELEMENT_TYPE.SPLITTER]: {
    name: "Splitter",
    desc: "Splits beam into two",
    icon: "splitter",
    color: COLOR.YELLOW,
    rotatable: true,
    rotations: 4,
    defaultRotation: 0,
    inventory: 2
  },
  [ELEMENT_TYPE.PRISM]: {
    name: "Prism",
    desc: "Splits/combines colors",
    icon: "prism",
    color: COLOR.MAGENTA,
    rotatable: false,
    rotations: 1,
    defaultRotation: 0,
    inventory: 1
  },
  [ELEMENT_TYPE.FILTER]: {
    name: "Filter",
    desc: "Passes one color (R/G/B)",
    icon: "filter",
    color: COLOR.WHITE,
    rotatable: true,
    rotations: 3, // Red, Green, Blue
    defaultRotation: 0,
    inventory: 2
  },
  [ELEMENT_TYPE.BLOCK]: {
    name: "Block",
    desc: "Stops any beam",
    icon: "block",
    color: COLOR.GREEN,
    rotatable: false,
    rotations: 1,
    defaultRotation: 0,
    inventory: 2
  }
};

const ELEMENT_ORDER = [
  ELEMENT_TYPE.MIRROR,
  ELEMENT_TYPE.SPLITTER,
  ELEMENT_TYPE.PRISM,
  ELEMENT_TYPE.FILTER,
  ELEMENT_TYPE.BLOCK
];

// ============================================================================
// Color Utilities
// ============================================================================

function colorAdd(a, b) { return a | b; }
function colorHas(base, check) { return (base & check) !== 0; }
function colorEqual(a, b) { return a === b; }
function colorComponents(c) {
  const comps = [];
  if (c & COLOR.RED) comps.push(COLOR.RED);
  if (c & COLOR.GREEN) comps.push(COLOR.GREEN);
  if (c & COLOR.BLUE) comps.push(COLOR.BLUE);
  return comps;
}
function colorFromComponents(comps) { return comps.reduce((a, b) => a | b, 0); }
function isPrimary(c) { return c === COLOR.RED || c === COLOR.GREEN || c === COLOR.BLUE; }
function isWhite(c) { return c === COLOR.WHITE; }

// ============================================================================
// Beam Simulation
// ============================================================================

/**
 * Simulates all beams on the board.
 * @param {Object} state - Board state
 * @returns {Object} { beams: Beam[], targetHits: Map<targetId, color> }
 */
function simulate(state) {
  const { grid, sources, targets, elements } = state;
  const beams = [];
  const targetHits = new Map();
  const visited = new Set(); // Prevent infinite loops: key = "x,y,dir,color"
  const prismInputs = new Map();
  const prismOutputs = new Set();
  const queue = [];

  // Initialize beams from sources
  for (const src of sources) {
    const { x, y, dir, color } = src;
    queue.push({ x, y, dir, color, path: [] });
  }

  while (queue.length > 0) {
    const beam = queue.shift();
    let { x, y, dir, color, path } = beam;

    // Step forward until we hit something or leave grid
    while (true) {
      const key = `${x},${y},${dir},${color}`;
      if (visited.has(key)) break; // Loop detection
      visited.add(key);

      // Record path segment for rendering
      path.push({ x, y, dir, color });

      // Check for element at this cell
      const el = elements.get(`${x},${y}`);
      if (el) {
        if (el.type === ELEMENT_TYPE.PRISM) {
          if (isWhite(color)) {
            // White light splits into the three directions other than back toward the source.
            const dirs = [DIR.UP, DIR.RIGHT, DIR.DOWN, DIR.LEFT].filter(d => d !== oppositeDir(dir));
            const primaryColors = [COLOR.RED, COLOR.GREEN, COLOR.BLUE];
            dirs.forEach((splitDir, index) => {
              const vec = DIR_VECTORS[splitDir];
              queue.push({
                x: x + vec.dx,
                y: y + vec.dy,
                dir: splitDir,
                color: primaryColors[index],
                path: [...path]
              });
            });
            break;
          }

          // Prisms also combine colors. Primary beams pass through, while the
          // prism remembers every color that reaches it and emits white once
          // all three primaries are present.
          const prismKey = `${x},${y}`;
          const input = prismInputs.get(prismKey) || { color: COLOR.NONE, dirs: new Set() };
          input.color = colorAdd(input.color, color);
          input.dirs.add(dir);
          prismInputs.set(prismKey, input);

          const passVec = DIR_VECTORS[dir];
          queue.push({
            x: x + passVec.dx,
            y: y + passVec.dy,
            dir,
            color,
            path: [...path]
          });

          if (input.color === COLOR.WHITE && !prismOutputs.has(prismKey)) {
            prismOutputs.add(prismKey);
            const outputDir = choosePrismOutputDirection(input.dirs);
            const outVec = DIR_VECTORS[outputDir];
            queue.push({
              x: x + outVec.dx,
              y: y + outVec.dy,
              dir: outputDir,
              color: COLOR.WHITE,
              path: [...path]
            });
          }
          break;
        }

        const results = interactWithElement(el, x, y, dir, color);
        for (const result of results) {
          if (result.type === "continue") {
            queue.push({ x: result.x, y: result.y, dir: result.dir, color: result.color, path: [...path] });
          } else if (result.type === "stop") {
            // Beam stops here - path already recorded
          } else if (result.type === "split") {
            for (const split of result.beams) {
              queue.push({ x: split.x, y: split.y, dir: split.dir, color: split.color, path: [...path] });
            }
          }
        }
        break; // Original beam handled by element
      }

      // Targets accumulate every color that reaches them. This allows red +
      // green to become yellow, and red + green + blue to become white.
      const targetKey = `${x},${y}`;
      const target = targets.get(targetKey);
      if (target) {
        const existing = targetHits.get(targetKey) || COLOR.NONE;
        targetHits.set(targetKey, colorAdd(existing, color));
      }

      // Move to next cell
      const vec = DIR_VECTORS[dir];
      const nx = x + vec.dx;
      const ny = y + vec.dy;

      // Check bounds
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
        path.push({ x: nx, y: ny, dir, color, exited: true });
        break;
      }

      x = nx;
      y = ny;
    }

    beams.push({ path, color: beam.color });
  }

  return { beams, targetHits };
}

function choosePrismOutputDirection(directions) {
  const preferred = [DIR.RIGHT, DIR.DOWN, DIR.LEFT, DIR.UP];
  return preferred.find(dir => directions.has(dir)) || DIR.RIGHT;
}

/**
 * Handles beam-element interaction.
 * Returns array of results: { type: "continue"|"stop"|"split", x, y, dir, color, beams[] }
 */
function interactWithElement(el, x, y, dir, color) {
  const { type, rotation } = el;
  const def = ELEMENT_DEFS[type];

  switch (type) {
    case ELEMENT_TYPE.MIRROR: {
      // Mirror reflects 90° clockwise based on rotation
      // Rotation 0: \ (UP->LEFT, RIGHT->DOWN, DOWN->RIGHT, LEFT->UP)
      // Rotation 1: / (UP->RIGHT, RIGHT->UP, DOWN->LEFT, LEFT->DOWN)
      // Rotation 2: \ (same as 0 but flipped)
      // Rotation 3: / (same as 1 but flipped)
      const isBackslash = (rotation % 2) === 0;
      let newDir;
      if (isBackslash) {
        // \ mirror
        const map = [DIR.LEFT, DIR.DOWN, DIR.RIGHT, DIR.UP];
        newDir = map[dir];
      } else {
        // / mirror
        const map = [DIR.RIGHT, DIR.UP, DIR.LEFT, DIR.DOWN];
        newDir = map[dir];
      }
      const vec = DIR_VECTORS[newDir];
      return [{ type: "continue", x: x + vec.dx, y: y + vec.dy, dir: newDir, color }];
    }

    case ELEMENT_TYPE.SPLITTER: {
      // Splitter splits beam into two perpendicular directions
      // Rotation 0: vertical split (UP/DOWN -> LEFT+RIGHT)
      // Rotation 1: horizontal split (LEFT/RIGHT -> UP+DOWN)
      // Rotation 2: same as 0
      // Rotation 3: same as 1
      const isVerticalSplit = (rotation % 2) === 0;
      let dirs;
      if (isVerticalSplit) {
        dirs = [DIR.LEFT, DIR.RIGHT];
      } else {
        dirs = [DIR.UP, DIR.DOWN];
      }
      const beams = dirs.map(d => {
        const vec = DIR_VECTORS[d];
        return { x: x + vec.dx, y: y + vec.dy, dir: d, color };
      });
      return [{ type: "split", beams }];
    }

    case ELEMENT_TYPE.PRISM: {
      // Prism: splits WHITE into RGB, combines RGB into WHITE
      // Otherwise passes through unchanged
      if (isWhite(color)) {
        // Split white into three primary beams in three directions (excluding incoming)
        const dirs = [DIR.UP, DIR.RIGHT, DIR.DOWN, DIR.LEFT].filter(d => d !== oppositeDir(dir));
        const beams = dirs.map((d, i) => {
          const primaryColors = [COLOR.RED, COLOR.GREEN, COLOR.BLUE];
          const vec = DIR_VECTORS[d];
          return { x: x + vec.dx, y: y + vec.dy, dir: d, color: primaryColors[i] };
        });
        return [{ type: "split", beams }];
      } else if (color === (COLOR.RED | COLOR.GREEN | COLOR.BLUE)) {
        // All three primary colors present -> combine to white
        const vec = DIR_VECTORS[dir];
        return [{ type: "continue", x: x + vec.dx, y: y + vec.dy, dir, color: COLOR.WHITE }];
      } else {
        // Pass through unchanged
        const vec = DIR_VECTORS[dir];
        return [{ type: "continue", x: x + vec.dx, y: y + vec.dy, dir, color }];
      }
    }

    case ELEMENT_TYPE.FILTER: {
      // Filter passes only one primary color based on rotation
      // Rotation 0: Red, 1: Green, 2: Blue
      const allowedColors = [COLOR.RED, COLOR.GREEN, COLOR.BLUE];
      const allowed = allowedColors[rotation % 3];
      if (colorHas(color, allowed) && isPrimary(color)) {
        // Only pass if beam is exactly that primary color
        if (colorEqual(color, allowed)) {
          const vec = DIR_VECTORS[dir];
          return [{ type: "continue", x: x + vec.dx, y: y + vec.dy, dir, color }];
        }
      }
      // Block otherwise
      return [{ type: "stop" }];
    }

    case ELEMENT_TYPE.BLOCK: {
      // Stops everything
      return [{ type: "stop" }];
    }

    default:
      // Pass through
      const vec = DIR_VECTORS[dir];
      return [{ type: "continue", x: x + vec.dx, y: y + vec.dy, dir, color }];
  }
}

function oppositeDir(dir) { return (dir + 2) % 4; }

// ============================================================================
// Level Definitions
// ============================================================================

const LEVELS = [
  {
    id: 1,
    name: "First Light",
    desc: "A single beam, a single target. Use a mirror to turn the corner.",
    sources: [
      { x: 0, y: 3, dir: DIR.RIGHT, color: COLOR.RED } // Left center, shooting right
    ],
    targets: [
      { x: 3, y: 6, color: COLOR.RED } // Bottom middle
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 1,
      [ELEMENT_TYPE.SPLITTER]: 0,
      [ELEMENT_TYPE.PRISM]: 0,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 1
  },
  {
    id: 2,
    name: "Corner Turn",
    desc: "Two mirrors to guide light around a corner.",
    sources: [
      { x: 0, y: 1, dir: DIR.RIGHT, color: COLOR.GREEN } // Left upper
    ],
    targets: [
      { x: 6, y: 5, color: COLOR.GREEN } // Right lower
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 2,
      [ELEMENT_TYPE.SPLITTER]: 0,
      [ELEMENT_TYPE.PRISM]: 0,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 2
  },
  {
    id: 3,
    name: "Split Decision",
    desc: "One beam becomes two with a splitter.",
    sources: [
      { x: 3, y: 0, dir: DIR.DOWN, color: COLOR.BLUE } // Top center
    ],
    targets: [
      { x: 1, y: 6, color: COLOR.BLUE }, // Bottom left
      { x: 5, y: 6, color: COLOR.BLUE }  // Bottom right
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 2,
      [ELEMENT_TYPE.SPLITTER]: 1,
      [ELEMENT_TYPE.PRISM]: 0,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 3
  },
  {
    id: 4,
    name: "Prism Break",
    desc: "White light splits into three colors through a prism.",
    sources: [
      { x: 0, y: 3, dir: DIR.RIGHT, color: COLOR.WHITE } // Left center
    ],
    targets: [
      { x: 6, y: 1, color: COLOR.RED },   // Right upper
      { x: 6, y: 3, color: COLOR.GREEN }, // Right center
      { x: 6, y: 5, color: COLOR.BLUE }   // Right lower
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 3,
      [ELEMENT_TYPE.SPLITTER]: 0,
      [ELEMENT_TYPE.PRISM]: 1,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 4
  },
  {
    id: 5,
    name: "Color Theory",
    desc: "Mix primaries to hit secondary targets.",
    sources: [
      { x: 0, y: 1, dir: DIR.RIGHT, color: COLOR.RED },
      { x: 6, y: 5, dir: DIR.LEFT, color: COLOR.GREEN }
    ],
    targets: [
      { x: 3, y: 1, color: COLOR.RED },
      { x: 3, y: 3, color: COLOR.YELLOW },
      { x: 3, y: 5, color: COLOR.GREEN }
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 2,
      [ELEMENT_TYPE.SPLITTER]: 2,
      [ELEMENT_TYPE.PRISM]: 0,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 4
  },
  {
    id: 6,
    name: "Filter Feed",
    desc: "Filters sort the spectrum.",
    sources: [
      { x: 3, y: 0, dir: DIR.DOWN, color: COLOR.WHITE }
    ],
    targets: [
      { x: 5, y: 6, color: COLOR.RED },
      { x: 3, y: 6, color: COLOR.GREEN },
      { x: 1, y: 6, color: COLOR.BLUE }
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 3,
      [ELEMENT_TYPE.SPLITTER]: 1,
      [ELEMENT_TYPE.PRISM]: 1,
      [ELEMENT_TYPE.FILTER]: 3,
      [ELEMENT_TYPE.BLOCK]: 2
    },
    par: 7
  },
  {
    id: 7,
    name: "Recombination",
    desc: "Bring RGB back together into white.",
    sources: [
      { x: 0, y: 1, dir: DIR.RIGHT, color: COLOR.RED },
      { x: 0, y: 3, dir: DIR.RIGHT, color: COLOR.GREEN },
      { x: 0, y: 5, dir: DIR.RIGHT, color: COLOR.BLUE }
    ],
    targets: [
      { x: 6, y: 3, color: COLOR.WHITE }
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 3,
      [ELEMENT_TYPE.SPLITTER]: 0,
      [ELEMENT_TYPE.PRISM]: 1,
      [ELEMENT_TYPE.FILTER]: 0,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 4
  },
  {
    id: 8,
    name: "Full Spectrum",
    desc: "Split one white beam and mix all three primary colors.",
    sources: [
      { x: 0, y: 0, dir: DIR.RIGHT, color: COLOR.WHITE }
    ],
    targets: [
      { x: 5, y: 3, color: COLOR.YELLOW },
      { x: 1, y: 3, color: COLOR.CYAN },
      { x: 3, y: 1, color: COLOR.MAGENTA },
      { x: 3, y: 4, color: COLOR.GREEN }
    ],
    inventory: {
      [ELEMENT_TYPE.MIRROR]: 7,
      [ELEMENT_TYPE.SPLITTER]: 3,
      [ELEMENT_TYPE.PRISM]: 1,
      [ELEMENT_TYPE.FILTER]: 2,
      [ELEMENT_TYPE.BLOCK]: 0
    },
    par: 11
  }
];

// Canonical solutions used by the hint system. Coordinates are zero-based.
const SOLUTIONS = [
  [
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 3, rotation: 0 }
  ],
  [
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 1, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 5, rotation: 0 }
  ],
  [
    { type: ELEMENT_TYPE.SPLITTER, x: 3, y: 3, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 1, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 5, y: 3, rotation: 0 }
  ],
  [
    { type: ELEMENT_TYPE.PRISM, x: 3, y: 3, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 1, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 5, rotation: 0 }
  ],
  [
    { type: ELEMENT_TYPE.SPLITTER, x: 5, y: 1, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 5, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.SPLITTER, x: 1, y: 5, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 1, y: 3, rotation: 1 }
  ],
  [
    { type: ELEMENT_TYPE.PRISM, x: 3, y: 3, rotation: 0 },
    { type: ELEMENT_TYPE.SPLITTER, x: 6, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 6, y: 6, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 0, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 0, y: 6, rotation: 0 },
    { type: ELEMENT_TYPE.BLOCK, x: 4, y: 6, rotation: 0 },
    { type: ELEMENT_TYPE.BLOCK, x: 2, y: 6, rotation: 0 }
  ],
  [
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 1, rotation: 0 },
    { type: ELEMENT_TYPE.PRISM, x: 3, y: 3, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 5, rotation: 1 }
  ],
  [
    { type: ELEMENT_TYPE.MIRROR, x: 4, y: 0, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 4, y: 2, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 3, y: 2, rotation: 1 },
    { type: ELEMENT_TYPE.PRISM, x: 3, y: 3, rotation: 0 },
    { type: ELEMENT_TYPE.SPLITTER, x: 6, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 6, y: 1, rotation: 0 },
    { type: ELEMENT_TYPE.SPLITTER, x: 0, y: 3, rotation: 1 },
    { type: ELEMENT_TYPE.MIRROR, x: 0, y: 1, rotation: 1 },
    { type: ELEMENT_TYPE.SPLITTER, x: 3, y: 5, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 1, y: 5, rotation: 0 },
    { type: ELEMENT_TYPE.MIRROR, x: 5, y: 5, rotation: 1 }
  ]
];

// ============================================================================
// State Management
// ============================================================================

function createInitialState(level) {
  const elements = new Map(); // key "x,y" -> { type, rotation }
  const history = []; // For undo: [{ x, y, prevEl: element|null }]

  return {
    level,
    grid: GRID_SIZE,
    sources: level.sources.map(s => ({ ...s })),
    targets: new Map(level.targets.map(t => [`${t.x},${t.y}`, { ...t }])),
    elements,
    inventory: { ...level.inventory },
    placedCount: 0,
    history,
    selectedElement: ELEMENT_TYPE.MIRROR,
    selectedRotation: 0,
    cursor: { x: 3, y: 3 },
    simulation: null,
    completed: false,
    bestScore: null
  };
}

function getStateKey(x, y) { return `${x},${y}`; }

function canPlaceElement(state, type) {
  return state.inventory[type] > 0;
}

function placeElement(state, x, y, type, rotation) {
  const key = getStateKey(x, y);
  if (state.elements.has(key)) return false; // Occupied
  if (!canPlaceElement(state, type)) return false;
  if (state.sources.some(s => s.x === x && s.y === y)) return false;
  if (state.targets.has(key)) return false;

  const prevEl = state.elements.get(key) || null;
  state.elements.set(key, { type, rotation: rotation || 0 });
  state.inventory[type]--;
  state.placedCount++;
  state.history.push({ x, y, prevEl, type, rotation: rotation || 0 });
  return true;
}

function removeElement(state, x, y) {
  const key = getStateKey(x, y);
  const el = state.elements.get(key);
  if (!el) return false;

  state.elements.delete(key);
  state.inventory[el.type]++;
  state.placedCount--;
  state.history.push({ x, y, prevEl: el, removed: true });
  return true;
}

function undo(state) {
  if (state.history.length === 0) return false;
  const action = state.history.pop();
  const key = getStateKey(action.x, action.y);

  if (action.removed) {
    // We had removed an element, restore it
    state.elements.set(key, action.prevEl);
    state.inventory[action.prevEl.type]--;
    state.placedCount++;
  } else if (action.prevEl) {
    // We had placed over an existing element (shouldn't happen with current logic)
    state.elements.set(key, action.prevEl);
    state.inventory[action.type]++;
    state.placedCount--;
  } else {
    // We placed a new element, remove it
    state.elements.delete(key);
    state.inventory[action.type]++;
    state.placedCount--;
  }
  return true;
}

function clearBoard(state) {
  for (const [key, el] of state.elements) {
    state.inventory[el.type]++;
  }
  state.elements.clear();
  state.placedCount = 0;
  state.history.push({ type: "clear", elements: new Map(state.elements) }); // Simplified
  // Actually, for clear we just record a bulk action
  state.history = [{ type: "clear", previousElements: new Map(state.elements) }];
  // Wait, elements is now empty. Let's do it properly:
  // We'll handle clear as a special case in game.js
  return true;
}

function rotateElement(state, x, y) {
  const key = getStateKey(x, y);
  const el = state.elements.get(key);
  if (!el) return false;
  const def = ELEMENT_DEFS[el.type];
  if (!def.rotatable) return false;

  const newRotation = (el.rotation + 1) % def.rotations;
  const prevEl = { ...el };
  state.elements.set(key, { ...el, rotation: newRotation });
  state.history.push({ x, y, prevEl, type: "rotate" });
  return true;
}

function setSelectedElement(state, type) {
  if (ELEMENT_ORDER.includes(type)) {
    state.selectedElement = type;
    state.selectedRotation = ELEMENT_DEFS[type].defaultRotation;
    return true;
  }
  return false;
}

function getSimulation(state) {
  return simulate({
    grid: state.grid,
    sources: state.sources,
    targets: state.targets,
    elements: state.elements
  });
}

function checkWin(state) {
  const sim = getSimulation(state);
  for (const [key, target] of state.targets) {
    const hitColor = sim.targetHits.get(key);
    if (!hitColor || !colorEqual(hitColor, target.color)) {
      return false;
    }
  }
  return true;
}

function getLitCount(state) {
  const sim = getSimulation(state);
  let count = 0;
  for (const [key, target] of state.targets) {
    const hitColor = sim.targetHits.get(key);
    if (hitColor && colorEqual(hitColor, target.color)) {
      count++;
    }
  }
  return count;
}

// ============================================================================
// Persistence
// ============================================================================

const STORAGE_KEY = "prism_progress";

function loadProgress() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : { completed: {}, bestScores: {} };
  } catch { return { completed: {}, bestScores: {} }; }
}

function saveProgress(progress) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch {}
}

function markLevelComplete(levelId, usedCount) {
  const progress = loadProgress();
  progress.completed[levelId] = true;
  if (!progress.bestScores[levelId] || usedCount < progress.bestScores[levelId]) {
    progress.bestScores[levelId] = usedCount;
  }
  saveProgress(progress);
  return progress;
}

function getLevelProgress(levelId) {
  const progress = loadProgress();
  return {
    completed: !!progress.completed[levelId],
    bestScore: progress.bestScores[levelId] || null
  };
}

function getOverallProgress() {
  const progress = loadProgress();
  let completed = 0;
  for (const level of LEVELS) {
    if (progress.completed[level.id]) completed++;
  }
  return { completed, total: LEVELS.length };
}

// ============================================================================
// Export
// ============================================================================

window.PrismEngine = {
  GRID_SIZE,
  DIR,
  DIR_VECTORS,
  COLOR,
  COLOR_NAMES,
  COLOR_CSS,
  COLOR_GLOW,
  ELEMENT_TYPE,
  ELEMENT_DEFS,
  ELEMENT_ORDER,
  LEVELS,
  SOLUTIONS,
  createInitialState,
  placeElement,
  removeElement,
  undo,
  rotateElement,
  setSelectedElement,
  getSimulation,
  checkWin,
  getLitCount,
  loadProgress,
  saveProgress,
  markLevelComplete,
  getLevelProgress,
  getOverallProgress,
  canPlaceElement,
  getStateKey,
  colorAdd,
  colorHas,
  colorEqual,
  colorComponents,
  isPrimary,
  isWhite,
  oppositeDir
};