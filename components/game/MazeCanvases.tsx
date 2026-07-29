"use client";

import { useEffect, useRef } from "react";
import type { BiomeId } from "../../lib/game-content";
import type { Maze, Point } from "../../lib/maze";

type MapCanvasProps = {
  maze: Maze;
  player?: Point;
  showPlayer?: boolean;
  theme?: BiomeId;
};

const PALETTES: Record<
  BiomeId,
  { floorA: string; floorB: string; line: string; shadow: string }
> = {
  forest: {
    floorA: "rgba(92, 145, 108, .18)",
    floorB: "rgba(54, 105, 78, .1)",
    line: "rgba(199, 231, 201, .82)",
    shadow: "rgba(73, 178, 114, .35)",
  },
  ember: {
    floorA: "rgba(123, 68, 48, .2)",
    floorB: "rgba(70, 43, 38, .12)",
    line: "rgba(245, 197, 152, .8)",
    shadow: "rgba(255, 116, 48, .4)",
  },
  frost: {
    floorA: "rgba(111, 178, 196, .18)",
    floorB: "rgba(76, 126, 151, .1)",
    line: "rgba(213, 244, 247, .84)",
    shadow: "rgba(102, 219, 255, .4)",
  },
};

function fitCanvas(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, height: rect.height, width: rect.width };
}

export function MemoryMazeCanvas({
  maze,
  player = maze.start,
  showPlayer = true,
  theme = "forest",
}: MapCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const palette = PALETTES[theme];

    const draw = () => {
      const { context, height, width } = fitCanvas(canvas);
      if (!context) return;
      context.clearRect(0, 0, width, height);

      const inset = Math.max(14, Math.min(width, height) * 0.045);
      const cellSize = Math.min(
        (width - inset * 2) / maze.size,
        (height - inset * 2) / maze.size,
      );
      const mazeWidth = cellSize * maze.size;
      const mazeHeight = cellSize * maze.size;
      const offsetX = (width - mazeWidth) / 2;
      const offsetY = (height - mazeHeight) / 2;
      const line = Math.max(1.4, cellSize * 0.06);

      context.lineCap = "round";
      context.lineJoin = "round";
      context.shadowColor = palette.shadow;
      context.shadowBlur = Math.max(2, cellSize * 0.14);

      for (let y = 0; y < maze.size; y += 1) {
        for (let x = 0; x < maze.size; x += 1) {
          const px = offsetX + x * cellSize;
          const py = offsetY + y * cellSize;
          context.fillStyle = (x + y) % 2 === 0 ? palette.floorA : palette.floorB;
          context.fillRect(px, py, cellSize, cellSize);

          context.strokeStyle = palette.line;
          context.lineWidth = line;
          const walls = maze.cells[y][x].walls;
          context.beginPath();
          if (walls.north) {
            context.moveTo(px, py);
            context.lineTo(px + cellSize, py);
          }
          if (walls.east) {
            context.moveTo(px + cellSize, py);
            context.lineTo(px + cellSize, py + cellSize);
          }
          if (walls.south) {
            context.moveTo(px, py + cellSize);
            context.lineTo(px + cellSize, py + cellSize);
          }
          if (walls.west) {
            context.moveTo(px, py);
            context.lineTo(px, py + cellSize);
          }
          context.stroke();
        }
      }

      context.shadowBlur = 0;
      const marker = (point: Point, color: string, glow: string, radius = 0.18) => {
        const cx = offsetX + (point.x + 0.5) * cellSize;
        const cy = offsetY + (point.y + 0.5) * cellSize;
        context.save();
        context.shadowBlur = cellSize * 0.9;
        context.shadowColor = glow;
        context.fillStyle = color;
        context.beginPath();
        context.arc(cx, cy, Math.max(3.5, cellSize * radius), 0, Math.PI * 2);
        context.fill();
        context.restore();
      };

      marker(maze.exit, "#f4bd73", "rgba(244, 189, 115, .9)", 0.2);
      if (showPlayer) {
        marker(player, "#8fe5ae", "rgba(143, 229, 174, .9)");
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [maze, player, showPlayer, theme]);

  return (
    <canvas
      ref={ref}
      className="memoryCanvas"
      role="img"
      aria-label={`A ${maze.size} by ${maze.size} ${theme} maze. The green entrance is at the bottom-left and the amber exit is at the top-right.`}
    />
  );
}
