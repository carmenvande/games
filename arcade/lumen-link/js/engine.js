(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.LumenEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DIRECTIONS = {
    N: 1,
    E: 2,
    S: 4,
    W: 8,
  };

  const DIRECTION_LIST = [
    { bit: DIRECTIONS.N, opposite: DIRECTIONS.S, dr: -1, dc: 0, name: "north" },
    { bit: DIRECTIONS.E, opposite: DIRECTIONS.W, dr: 0, dc: 1, name: "east" },
    { bit: DIRECTIONS.S, opposite: DIRECTIONS.N, dr: 1, dc: 0, name: "south" },
    { bit: DIRECTIONS.W, opposite: DIRECTIONS.E, dr: 0, dc: -1, name: "west" },
  ];

  const LEVEL_CONFIGS = [
    { title: "First Spark", rows: 3, cols: 3, seed: 1337, algorithm: "dfs" },
    { title: "Side Branch", rows: 4, cols: 4, seed: 4242, algorithm: "prim" },
    { title: "Crossways", rows: 4, cols: 4, seed: 98765, algorithm: "dfs" },
    { title: "Afterglow", rows: 5, cols: 5, seed: 202612, algorithm: "prim" },
    { title: "Neon Maze", rows: 5, cols: 5, seed: 77777, algorithm: "dfs" },
    { title: "Full Circuit", rows: 6, cols: 6, seed: 314159, algorithm: "prim" },
  ];

  function normalizeRotation(rotation) {
    return ((rotation % 4) + 4) % 4;
  }

  function rotateMask(mask, steps) {
    let result = mask;
    const turns = normalizeRotation(steps);
    for (let i = 0; i < turns; i += 1) {
      result =
        ((result & DIRECTIONS.N) << 1) |
        ((result & DIRECTIONS.E) << 1) |
        ((result & DIRECTIONS.S) << 1) |
        ((result & DIRECTIONS.W) >> 3);
    }
    return result;
  }

  function maskDirections(mask) {
    return DIRECTION_LIST.filter((direction) => (mask & direction.bit) !== 0);
  }

  function mulberry32(seed) {
    let state = seed >>> 0;
    return function random() {
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomItem(random, items) {
    return items[Math.floor(random() * items.length)];
  }

  function getNeighbors(index, rows, cols) {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const neighbors = [];

    DIRECTION_LIST.forEach((direction) => {
      const nextRow = row + direction.dr;
      const nextCol = col + direction.dc;
      if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
        neighbors.push({
          index: nextRow * cols + nextCol,
          bit: direction.bit,
          opposite: direction.opposite,
        });
      }
    });

    return neighbors;
  }

  function connectCells(masks, from, to, bit, opposite) {
    masks[from] |= bit;
    masks[to] |= opposite;
  }

  function generateDepthFirstTree(rows, cols, random) {
    const masks = new Array(rows * cols).fill(0);
    const visited = new Array(rows * cols).fill(false);
    const stack = [0];
    visited[0] = true;

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const options = getNeighbors(current, rows, cols).filter(
        (neighbor) => !visited[neighbor.index]
      );

      if (options.length === 0) {
        stack.pop();
        continue;
      }

      const next = randomItem(random, options);
      connectCells(masks, current, next.index, next.bit, next.opposite);
      visited[next.index] = true;
      stack.push(next.index);
    }

    return masks;
  }

  function generatePrimTree(rows, cols, random) {
    const masks = new Array(rows * cols).fill(0);
    const visited = new Array(rows * cols).fill(false);
    const frontier = [];
    let visitedCount = 1;
    visited[0] = true;

    function addFrontier(index) {
      getNeighbors(index, rows, cols).forEach((neighbor) => {
        if (!visited[neighbor.index]) {
          frontier.push({ from: index, ...neighbor });
        }
      });
    }

    addFrontier(0);

    while (visitedCount < rows * cols) {
      const pickIndex = Math.floor(random() * frontier.length);
      const edge = frontier[pickIndex];
      frontier.splice(pickIndex, 1);

      if (visited[edge.index]) {
        continue;
      }

      connectCells(masks, edge.from, edge.index, edge.bit, edge.opposite);
      visited[edge.index] = true;
      visitedCount += 1;
      addFrontier(edge.index);
    }

    return masks;
  }

  function getDistancesFromSource(masks, rows, cols) {
    const distances = new Array(masks.length).fill(-1);
    const queue = [0];
    distances[0] = 0;

    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor];
      getNeighbors(current, rows, cols).forEach((neighbor) => {
        const connected =
          (masks[current] & neighbor.bit) !== 0 &&
          (masks[neighbor.index] & neighbor.opposite) !== 0;
        if (connected && distances[neighbor.index] === -1) {
          distances[neighbor.index] = distances[current] + 1;
          queue.push(neighbor.index);
        }
      });
    }

    return distances;
  }

  function chooseGoals(masks, rows, cols) {
    const distances = getDistancesFromSource(masks, rows, cols);
    const goalCount = Math.min(5, Math.max(2, Math.floor(masks.length / 5)));
    return distances
      .map((distance, index) => ({ distance, index }))
      .filter((cell) => cell.index !== 0)
      .sort((a, b) => b.distance - a.distance || a.index - b.index)
      .slice(0, goalCount)
      .map((cell) => cell.index)
      .sort((a, b) => a - b);
  }

  function rotationsToSolve(currentMask, solutionMask) {
    if (currentMask === solutionMask) {
      return 0;
    }
    for (let turns = 1; turns <= 3; turns += 1) {
      if (rotateMask(currentMask, turns) === solutionMask) {
        return turns;
      }
    }
    return 0;
  }

  function createLevel(levelIndex) {
    const safeIndex = Math.max(0, Math.min(LEVEL_CONFIGS.length - 1, levelIndex));
    const config = LEVEL_CONFIGS[safeIndex];
    const random = mulberry32(config.seed);
    const solutionMasks =
      config.algorithm === "prim"
        ? generatePrimTree(config.rows, config.cols, random)
        : generateDepthFirstTree(config.rows, config.cols, random);

    const rotations = solutionMasks.map(() => 0);
    for (let index = 1; index < rotations.length; index += 1) {
      rotations[index] = 1 + Math.floor(random() * 3);
    }

    const currentMasks = solutionMasks.map((mask, index) =>
      rotateMask(mask, rotations[index])
    );
    const par = currentMasks.reduce(
      (total, mask, index) => total + rotationsToSolve(mask, solutionMasks[index]),
      0
    );

    return {
      index: safeIndex,
      title: config.title,
      rows: config.rows,
      cols: config.cols,
      source: 0,
      goals: chooseGoals(solutionMasks, config.rows, config.cols),
      solutionMasks,
      rotations,
      currentMasks,
      par,
    };
  }

  function getPoweredCells(level) {
    const powered = new Array(level.currentMasks.length).fill(false);
    const queue = [level.source];
    powered[level.source] = true;

    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor];
      getNeighbors(current, level.rows, level.cols).forEach((neighbor) => {
        const connected =
          (level.currentMasks[current] & neighbor.bit) !== 0 &&
          (level.currentMasks[neighbor.index] & neighbor.opposite) !== 0;
        if (connected && !powered[neighbor.index]) {
          powered[neighbor.index] = true;
          queue.push(neighbor.index);
        }
      });
    }

    return powered;
  }

  function isComplete(level) {
    return getPoweredCells(level).every(Boolean);
  }

  return {
    DIRECTIONS,
    DIRECTION_LIST,
    LEVEL_CONFIGS,
    normalizeRotation,
    rotateMask,
    maskDirections,
    createLevel,
    getPoweredCells,
    isComplete,
    rotationsToSolve,
  };
});
