export type Difficulty = "easy" | "medium" | "hard";
export type Direction = "north" | "east" | "south" | "west";

export type Point = {
  x: number;
  y: number;
};

export type Cell = Point & {
  walls: Record<Direction, boolean>;
};

export type Maze = {
  cells: Cell[][];
  distances: number[][];
  exit: Point;
  size: number;
  solutionLength: number;
  start: Point;
};

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; size: number; memorySeconds: number }
> = {
  easy: { label: "Easy", size: 8, memorySeconds: 7 },
  medium: { label: "Medium", size: 12, memorySeconds: 5 },
  hard: { label: "Hard", size: 20, memorySeconds: 4 },
};

export const DIRECTION_VECTOR: Record<Direction, Point> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  north: "south",
  east: "west",
  south: "north",
  west: "east",
};

export function generateMaze(size: number): Maze {
  const cells: Cell[][] = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({
      x,
      y,
      walls: { north: true, east: true, south: true, west: true },
    })),
  );
  const visited = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );
  const start: Point = { x: 0, y: size - 1 };
  const exit: Point = { x: size - 1, y: 0 };
  const stack: Point[] = [{ ...start }];
  visited[start.y][start.x] = true;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const neighbors = (Object.keys(DIRECTION_VECTOR) as Direction[])
      .map((direction) => {
        const vector = DIRECTION_VECTOR[direction];
        return {
          direction,
          x: current.x + vector.x,
          y: current.y + vector.y,
        };
      })
      .filter(
        ({ x, y }) =>
          x >= 0 && y >= 0 && x < size && y < size && !visited[y][x],
      );

    if (!neighbors.length) {
      stack.pop();
      continue;
    }

    const next = neighbors[Math.floor(Math.random() * neighbors.length)];
    cells[current.y][current.x].walls[next.direction] = false;
    cells[next.y][next.x].walls[OPPOSITE[next.direction]] = false;
    visited[next.y][next.x] = true;
    stack.push({ x: next.x, y: next.y });
  }

  const distances = computeDistances(cells, exit);

  return {
    cells,
    distances,
    exit,
    size,
    solutionLength: distances[start.y][start.x],
    start,
  };
}

function computeDistances(cells: Cell[][], origin: Point): number[][] {
  const size = cells.length;
  const distances = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => -1),
  );
  const queue: Point[] = [{ ...origin }];
  distances[origin.y][origin.x] = 0;

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    const cell = cells[current.y][current.x];

    (Object.keys(DIRECTION_VECTOR) as Direction[]).forEach((direction) => {
      if (cell.walls[direction]) return;
      const vector = DIRECTION_VECTOR[direction];
      const next = { x: current.x + vector.x, y: current.y + vector.y };
      if (
        next.x >= 0 &&
        next.y >= 0 &&
        next.x < size &&
        next.y < size &&
        distances[next.y][next.x] === -1
      ) {
        distances[next.y][next.x] = distances[current.y][current.x] + 1;
        queue.push(next);
      }
    });
  }

  return distances;
}

export function canMove(maze: Maze, point: Point, direction: Direction) {
  return !maze.cells[point.y][point.x].walls[direction];
}

export function movePoint(point: Point, direction: Direction): Point {
  const vector = DIRECTION_VECTOR[direction];
  return { x: point.x + vector.x, y: point.y + vector.y };
}

export function isSamePoint(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}
