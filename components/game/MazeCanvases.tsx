"use client";

import { useEffect, useRef } from "react";
import type { Direction, Maze, Point } from "../../lib/maze";

type MapCanvasProps = {
  maze: Maze;
  player?: Point;
  showPlayer?: boolean;
};

const directionOrder: Direction[] = ["north", "east", "south", "west"];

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
}: MapCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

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
      const line = Math.max(1.35, cellSize * 0.055);

      context.lineCap = "round";
      context.lineJoin = "round";

      for (let y = 0; y < maze.size; y += 1) {
        for (let x = 0; x < maze.size; x += 1) {
          const px = offsetX + x * cellSize;
          const py = offsetY + y * cellSize;
          context.fillStyle =
            (x + y) % 2 === 0
              ? "rgba(240, 239, 226, 0.075)"
              : "rgba(240, 239, 226, 0.035)";
          context.fillRect(px, py, cellSize, cellSize);

          context.strokeStyle = "rgba(236, 238, 220, 0.72)";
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

      const marker = (point: Point, color: string, glow: string) => {
        const cx = offsetX + (point.x + 0.5) * cellSize;
        const cy = offsetY + (point.y + 0.5) * cellSize;
        context.save();
        context.shadowBlur = cellSize * 0.8;
        context.shadowColor = glow;
        context.fillStyle = color;
        context.beginPath();
        context.arc(cx, cy, Math.max(3.5, cellSize * 0.18), 0, Math.PI * 2);
        context.fill();
        context.restore();
      };

      marker(maze.exit, "#f4bd73", "rgba(244, 189, 115, .8)");
      if (showPlayer) {
        marker(player, "#83ddc0", "rgba(131, 221, 192, .8)");
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [maze, player, showPlayer]);

  return (
    <canvas
      ref={ref}
      className="memoryCanvas"
      role="img"
      aria-label={`A ${maze.size} by ${maze.size} maze. The green entrance is at the bottom-left and the amber exit is at the top-right.`}
    />
  );
}

type WorldCanvasProps = {
  graphics: "high" | "low";
  maze: Maze;
  player: Point;
};

type VisualPoint = Point & { initialized: boolean };

export function MazeWorldCanvas({
  graphics,
  maze,
  player,
}: WorldCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef(player);
  const visualRef = useRef<VisualPoint>({
    ...player,
    initialized: false,
  });

  useEffect(() => {
    targetRef.current = player;
  }, [player]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    let active = true;

    const render = () => {
      if (!active) return;
      const { context, height, width } = fitCanvas(canvas);
      if (!context) return;

      const visual = visualRef.current;
      const target = targetRef.current;
      if (!visual.initialized) {
        visual.x = target.x;
        visual.y = target.y;
        visual.initialized = true;
      }
      visual.x += (target.x - visual.x) * 0.16;
      visual.y += (target.y - visual.y) * 0.16;

      context.clearRect(0, 0, width, height);
      const gradient = context.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#102b29");
      gradient.addColorStop(0.55, "#09211f");
      gradient.addColorStop(1, "#061715");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);

      const tile = Math.max(34, Math.min(68, Math.min(width, height) / 8.2));
      const centerX = width * 0.5;
      const centerY = height * (width < 620 ? 0.44 : 0.48);
      const depthY = tile * 0.48;
      const radius = graphics === "high" ? 5.35 : 3.9;
      const items: Array<{
        depth: number;
        kind: "floor" | "wall" | "exit";
        x: number;
        y: number;
        alpha: number;
      }> = [];

      for (let y = 0; y < maze.size; y += 1) {
        for (let x = 0; x < maze.size; x += 1) {
          const dx = x - visual.x;
          const dy = y - visual.y;
          const distance = Math.hypot(dx, dy);
          if (distance > radius) continue;
          const alpha = Math.max(0, Math.min(1, (radius - distance) / 1.75));
          items.push({ depth: x + y, kind: "floor", x, y, alpha });
          if (x === maze.exit.x && y === maze.exit.y) {
            items.push({ depth: x + y + 0.1, kind: "exit", x, y, alpha });
          }
          const cell = maze.cells[y][x];
          directionOrder.forEach((direction) => {
            if (!cell.walls[direction]) return;
            if (direction === "north") {
              items.push({
                depth: x + y - 0.38,
                kind: "wall",
                x,
                y: y - 0.48,
                alpha,
              });
            }
            if (direction === "west") {
              items.push({
                depth: x + y - 0.37,
                kind: "wall",
                x: x - 0.48,
                y,
                alpha,
              });
            }
            if (y === maze.size - 1 && direction === "south") {
              items.push({
                depth: x + y + 0.55,
                kind: "wall",
                x,
                y: y + 0.48,
                alpha,
              });
            }
            if (x === maze.size - 1 && direction === "east") {
              items.push({
                depth: x + y + 0.55,
                kind: "wall",
                x: x + 0.48,
                y,
                alpha,
              });
            }
          });
        }
      }

      items.sort((a, b) => a.depth - b.depth);

      const project = (x: number, y: number, z = 0) => ({
        x: centerX + ((x - visual.x) - (y - visual.y)) * tile,
        y: centerY + ((x - visual.x) + (y - visual.y)) * depthY - z,
      });

      for (const item of items) {
        const p = project(item.x, item.y);
        context.save();
        context.globalAlpha = item.alpha;

        if (item.kind === "floor") {
          context.fillStyle =
            (item.x + item.y) % 2 === 0 ? "#173d39" : "#143733";
          context.beginPath();
          context.moveTo(p.x, p.y - depthY);
          context.lineTo(p.x + tile, p.y);
          context.lineTo(p.x, p.y + depthY);
          context.lineTo(p.x - tile, p.y);
          context.closePath();
          context.fill();
          context.strokeStyle = "rgba(145, 207, 186, 0.045)";
          context.lineWidth = 1;
          context.stroke();
        }

        if (item.kind === "wall") {
          const wallWidth = tile * 0.92;
          const wallDepth = depthY * 0.92;
          const wallHeight = tile * 0.78;
          context.fillStyle = "#37625a";
          context.beginPath();
          context.moveTo(p.x, p.y - wallDepth - wallHeight);
          context.lineTo(p.x + wallWidth, p.y - wallHeight);
          context.lineTo(p.x, p.y + wallDepth - wallHeight);
          context.lineTo(p.x - wallWidth, p.y - wallHeight);
          context.closePath();
          context.fill();

          context.fillStyle = "#214b45";
          context.beginPath();
          context.moveTo(p.x - wallWidth, p.y - wallHeight);
          context.lineTo(p.x, p.y + wallDepth - wallHeight);
          context.lineTo(p.x, p.y + wallDepth);
          context.lineTo(p.x - wallWidth, p.y);
          context.closePath();
          context.fill();

          context.fillStyle = "#173b36";
          context.beginPath();
          context.moveTo(p.x + wallWidth, p.y - wallHeight);
          context.lineTo(p.x, p.y + wallDepth - wallHeight);
          context.lineTo(p.x, p.y + wallDepth);
          context.lineTo(p.x + wallWidth, p.y);
          context.closePath();
          context.fill();
        }

        if (item.kind === "exit") {
          context.shadowColor = "#f4bd73";
          context.shadowBlur = 30;
          context.fillStyle = "#f4bd73";
          context.beginPath();
          context.ellipse(
            p.x,
            p.y - tile * 0.3,
            tile * 0.22,
            tile * 0.12,
            0,
            0,
            Math.PI * 2,
          );
          context.fill();
          context.fillStyle = "rgba(244, 189, 115, .14)";
          context.beginPath();
          context.arc(p.x, p.y - tile * 0.5, tile * 0.52, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      }

      const playerGround = project(visual.x, visual.y);
      context.save();
      context.fillStyle = "rgba(0, 0, 0, .35)";
      context.beginPath();
      context.ellipse(
        playerGround.x,
        playerGround.y + tile * 0.2,
        tile * 0.28,
        tile * 0.13,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.shadowColor = "#83ddc0";
      context.shadowBlur = graphics === "high" ? 28 : 12;
      const playerGradient = context.createRadialGradient(
        playerGround.x - tile * 0.08,
        playerGround.y - tile * 0.48,
        2,
        playerGround.x,
        playerGround.y - tile * 0.34,
        tile * 0.28,
      );
      playerGradient.addColorStop(0, "#eefcf5");
      playerGradient.addColorStop(0.35, "#99e4c9");
      playerGradient.addColorStop(1, "#3ba98b");
      context.fillStyle = playerGradient;
      context.beginPath();
      context.arc(
        playerGround.x,
        playerGround.y - tile * 0.34,
        tile * 0.24,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.restore();

      const vignette = context.createRadialGradient(
        centerX,
        centerY,
        Math.min(width, height) * 0.2,
        centerX,
        centerY,
        Math.max(width, height) * 0.68,
      );
      vignette.addColorStop(0, "rgba(2, 15, 14, 0)");
      vignette.addColorStop(0.65, "rgba(2, 15, 14, .08)");
      vignette.addColorStop(1, "rgba(2, 15, 14, .88)");
      context.fillStyle = vignette;
      context.fillRect(0, 0, width, height);

      frame = requestAnimationFrame(render);
    };

    render();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [graphics, maze]);

  return (
    <canvas
      ref={ref}
      className="worldCanvas"
      role="img"
      aria-label="A limited third-person view of the maze around your player."
    />
  );
}
