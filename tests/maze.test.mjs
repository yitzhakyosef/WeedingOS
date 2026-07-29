import assert from "node:assert/strict";
import test from "node:test";
import { generateMaze } from "../lib/maze.ts";

for (const size of [8, 12, 20]) {
  test(`${size}x${size} mazes are connected perfect mazes`, () => {
    for (let run = 0; run < 12; run += 1) {
      const maze = generateMaze(size);
      let openSides = 0;

      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const cell = maze.cells[y][x];
          openSides += Object.values(cell.walls).filter(
            (wall) => !wall,
          ).length;
          assert.ok(maze.distances[y][x] >= 0, "every cell is reachable");

          if (x < size - 1) {
            assert.equal(
              cell.walls.east,
              maze.cells[y][x + 1].walls.west,
              "east/west walls stay symmetrical",
            );
          }
          if (y < size - 1) {
            assert.equal(
              cell.walls.south,
              maze.cells[y + 1][x].walls.north,
              "north/south walls stay symmetrical",
            );
          }
        }
      }

      assert.equal(
        openSides / 2,
        size * size - 1,
        "a spanning tree has exactly one route between any two cells",
      );
      assert.ok(maze.solutionLength > 0);
    }
  });
}
