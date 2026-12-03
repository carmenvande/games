"use strict";

const assert = require("node:assert/strict");
const Engine = require("../js/engine.js");

assert.equal(Engine.rotateMask(Engine.DIRECTIONS.N, 1), Engine.DIRECTIONS.E);
assert.equal(Engine.rotateMask(Engine.DIRECTIONS.E, 1), Engine.DIRECTIONS.S);
assert.equal(Engine.rotateMask(Engine.DIRECTIONS.S, 1), Engine.DIRECTIONS.W);
assert.equal(Engine.rotateMask(Engine.DIRECTIONS.W, 1), Engine.DIRECTIONS.N);

const allDirections =
  Engine.DIRECTIONS.N | Engine.DIRECTIONS.E | Engine.DIRECTIONS.S | Engine.DIRECTIONS.W;
for (let turns = 0; turns < 4; turns += 1) {
  assert.equal(Engine.rotateMask(allDirections, turns), allDirections);
}
assert.equal(Engine.rotateMask(allDirections, 4), allDirections);
assert.equal(Engine.rotateMask(allDirections, -1), allDirections);

Engine.LEVEL_CONFIGS.forEach((config, levelIndex) => {
  const level = Engine.createLevel(levelIndex);
  assert.equal(level.rows, config.rows);
  assert.equal(level.cols, config.cols);
  assert.equal(level.currentMasks.length, config.rows * config.cols);
  assert.ok(level.currentMasks.every((mask) => mask !== 0), "every tile should have a connector");
  assert.ok(level.par > 0, "each puzzle should require at least one move");
  assert.equal(Engine.isComplete(level), false, "the scrambled puzzle should not start solved");

  const repeated = Engine.createLevel(levelIndex);
  assert.deepEqual(repeated.solutionMasks, level.solutionMasks, "seeded boards should be deterministic");
  assert.deepEqual(repeated.rotations, level.rotations, "seeded scrambles should be deterministic");

  level.currentMasks.forEach((mask, index) => {
    const turns = Engine.rotationsToSolve(mask, level.solutionMasks[index]);
    level.rotations[index] = Engine.normalizeRotation(level.rotations[index] + turns);
    level.currentMasks[index] = Engine.rotateMask(level.solutionMasks[index], level.rotations[index]);
  });

  assert.equal(Engine.isComplete(level), true, `level ${levelIndex + 1} should be solvable`);
  assert.ok(Engine.getPoweredCells(level).every(Boolean));
});

console.log("All Lumen Link engine tests passed.");
