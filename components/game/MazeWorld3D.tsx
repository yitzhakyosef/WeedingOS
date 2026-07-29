"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { BiomeId, CharacterId } from "../../lib/game-content";
import type { Direction, Maze, Point } from "../../lib/maze";

type MazeWorld3DProps = {
  character: CharacterId;
  facing: Direction;
  graphics: "high" | "low";
  maze: Maze;
  player: Point;
  theme: BiomeId;
};

type ThemePalette = {
  accent: number;
  ambient: number;
  fog: number;
  ground: number;
  light: number;
  particle: number;
  wall: number;
};

const CELL_SIZE = 4;
const WALL_HEIGHT = 3.4;

function getCameraFraming(aspect: number) {
  if (aspect < 0.82) {
    return {
      distance: 2.85,
      fieldOfView: 78,
      height: 4.15,
      lookAhead: 2.1,
      lookHeight: 0.92,
    };
  }

  if (aspect < 1.25) {
    return {
      distance: 2.7,
      fieldOfView: 75,
      height: 4,
      lookAhead: 2,
      lookHeight: 0.94,
    };
  }

  return {
    distance: 2.55,
    fieldOfView: 72,
    height: 3.85,
    lookAhead: 1.9,
    lookHeight: 0.96,
  };
}

const THEMES: Record<BiomeId, ThemePalette> = {
  forest: {
    accent: 0x8fe5ae,
    ambient: 0x163d31,
    fog: 0x071d19,
    ground: 0x173c2d,
    light: 0xcde9c3,
    particle: 0xb7ff9a,
    wall: 0x244e35,
  },
  ember: {
    accent: 0xff8a3d,
    ambient: 0x402019,
    fog: 0x1a0907,
    ground: 0x271514,
    light: 0xffb16c,
    particle: 0xff7a2f,
    wall: 0x382523,
  },
  frost: {
    accent: 0x9de9ff,
    ambient: 0x17384b,
    fog: 0x071a26,
    ground: 0x16394a,
    light: 0xd9f7ff,
    particle: 0xe8fbff,
    wall: 0x4c91aa,
  },
};

const FACING_ANGLE: Record<Direction, number> = {
  north: 0,
  east: -Math.PI / 2,
  south: Math.PI,
  west: Math.PI / 2,
};

const FACING_VECTOR: Record<Direction, THREE.Vector3> = {
  north: new THREE.Vector3(0, 0, -1),
  east: new THREE.Vector3(1, 0, 0),
  south: new THREE.Vector3(0, 0, 1),
  west: new THREE.Vector3(-1, 0, 0),
};

function worldPosition(maze: Maze, point: Point) {
  const origin = -((maze.size - 1) * CELL_SIZE) / 2;
  return new THREE.Vector3(
    origin + point.x * CELL_SIZE,
    0,
    origin + point.y * CELL_SIZE,
  );
}

function addStandardMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  rotation: [number, number, number] = [0, 0, 0],
  name?: string,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function addEyes(parent: THREE.Object3D, y = 1.42, spread = 0.18) {
  const eyeMaterial = new THREE.MeshStandardMaterial({
    color: 0x091615,
    roughness: 0.32,
  });
  const shineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    addStandardMesh(
      parent,
      new THREE.SphereGeometry(0.075, 12, 8),
      eyeMaterial,
      [side * spread, y, -0.545],
      [1, 1.12, 0.48],
    );
    addStandardMesh(
      parent,
      new THREE.SphereGeometry(0.018, 8, 6),
      shineMaterial,
      [side * spread - 0.016, y + 0.028, -0.585],
    );
  }
}

function createCharacter(character: CharacterId) {
  const group = new THREE.Group();
  group.name = `character-${character}`;

  const colors: Record<CharacterId, { body: number; detail: number }> = {
    sprig: { body: 0x69c58b, detail: 0x2f8157 },
    ember: { body: 0xff762b, detail: 0xffc044 },
    frost: { body: 0xa9e7ef, detail: 0x45b9e1 },
    mossfox: { body: 0xd9672f, detail: 0x1f796c },
    pebble: { body: 0x666c68, detail: 0x9da29a },
    nova: { body: 0x152d4d, detail: 0x48d9ef },
  };
  const color = colors[character];
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: color.body,
    roughness: character === "nova" ? 0.34 : 0.7,
    metalness: character === "nova" ? 0.45 : 0.02,
  });
  const detailMaterial = new THREE.MeshStandardMaterial({
    color: color.detail,
    emissive:
      character === "ember" || character === "nova" ? color.detail : 0x000000,
    emissiveIntensity: character === "ember" ? 0.32 : character === "nova" ? 0.5 : 0,
    roughness: 0.55,
  });

  if (character === "pebble") {
    addStandardMesh(
      group,
      new THREE.DodecahedronGeometry(0.7, 1),
      bodyMaterial,
      [0, 0.86, 0],
      [0.82, 1.2, 0.72],
    );
    addEyes(group, 1.15, 0.19);
  } else {
    addStandardMesh(
      group,
      new THREE.SphereGeometry(0.48, 18, 12),
      bodyMaterial,
      [0, 0.62, 0],
      [0.85, 1.08, 0.78],
    );
    addStandardMesh(
      group,
      new THREE.SphereGeometry(0.6, 20, 14),
      bodyMaterial,
      [0, 1.35, 0],
      [1, 0.93, 0.92],
    );
    addEyes(group);
  }

  const limbGeometry = new THREE.CapsuleGeometry(0.1, 0.28, 4, 8);
  addStandardMesh(
    group,
    limbGeometry,
    bodyMaterial,
    [-0.42, 0.62, 0],
    [1, 1, 1],
    [0, 0, -0.22],
    "arm-left",
  );
  addStandardMesh(
    group,
    limbGeometry,
    bodyMaterial,
    [0.42, 0.62, 0],
    [1, 1, 1],
    [0, 0, 0.22],
    "arm-right",
  );
  addStandardMesh(
    group,
    new THREE.CapsuleGeometry(0.12, 0.18, 4, 8),
    bodyMaterial,
    [-0.19, 0.14, 0],
    [1, 1, 1],
    [0, 0, 0],
    "leg-left",
  );
  addStandardMesh(
    group,
    new THREE.CapsuleGeometry(0.12, 0.18, 4, 8),
    bodyMaterial,
    [0.19, 0.14, 0],
    [1, 1, 1],
    [0, 0, 0],
    "leg-right",
  );

  if (character === "sprig") {
    for (const side of [-1, 1]) {
      addStandardMesh(
        group,
        new THREE.SphereGeometry(0.25, 12, 8),
        detailMaterial,
        [side * 0.2, 2.02, 0],
        [0.45, 1.15, 0.24],
        [0, 0, side * -0.62],
      );
    }
    addStandardMesh(
      group,
      new THREE.CylinderGeometry(0.04, 0.05, 0.35, 8),
      detailMaterial,
      [0, 1.82, 0],
    );
  }

  if (character === "ember") {
    const flameMaterial = new THREE.MeshStandardMaterial({
      color: 0xff9b2f,
      emissive: 0xff5b18,
      emissiveIntensity: 1.2,
      roughness: 0.45,
    });
    addStandardMesh(
      group,
      new THREE.ConeGeometry(0.31, 0.86, 7),
      flameMaterial,
      [0, 2.03, 0],
      [1, 1, 0.75],
      [0, 0, 0.1],
    );
    addStandardMesh(
      group,
      new THREE.ConeGeometry(0.16, 0.52, 7),
      detailMaterial,
      [-0.25, 1.86, 0.02],
      [1, 1, 0.8],
      [0, 0, 0.45],
    );
  }

  if (character === "frost") {
    for (const [x, height] of [
      [-0.24, 0.43],
      [0, 0.72],
      [0.24, 0.43],
    ] as Array<[number, number]>) {
      addStandardMesh(
        group,
        new THREE.ConeGeometry(0.14, height, 5),
        detailMaterial,
        [x, 1.85 + height / 2, 0],
      );
    }
  }

  if (character === "mossfox") {
    const innerEar = new THREE.MeshStandardMaterial({
      color: 0xf4c195,
      roughness: 0.8,
    });
    for (const side of [-1, 1]) {
      addStandardMesh(
        group,
        new THREE.ConeGeometry(0.27, 0.62, 4),
        bodyMaterial,
        [side * 0.36, 1.92, 0],
        [1, 1, 0.72],
        [0, 0, side * -0.08],
      );
      addStandardMesh(
        group,
        new THREE.ConeGeometry(0.13, 0.34, 4),
        innerEar,
        [side * 0.36, 1.94, -0.04],
        [1, 1, 0.7],
      );
    }
    addStandardMesh(
      group,
      new THREE.SphereGeometry(0.34, 14, 10),
      bodyMaterial,
      [0.55, 0.68, 0.32],
      [0.7, 1.45, 0.72],
      [0.2, 0, -0.52],
    );
    addStandardMesh(
      group,
      new THREE.TorusGeometry(0.38, 0.075, 8, 18),
      detailMaterial,
      [0, 0.9, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0],
    );
  }

  if (character === "pebble") {
    addStandardMesh(
      group,
      new THREE.TorusGeometry(0.26, 0.035, 7, 18),
      detailMaterial,
      [0, 0.74, -0.56],
      [1, 1, 1],
      [0, 0, 0],
    );
  }

  if (character === "nova") {
    const visorMaterial = new THREE.MeshStandardMaterial({
      color: 0x071522,
      emissive: 0x071522,
      roughness: 0.18,
      metalness: 0.55,
    });
    addStandardMesh(
      group,
      new THREE.SphereGeometry(0.48, 18, 12),
      visorMaterial,
      [0, 1.38, -0.26],
      [0.86, 0.52, 0.42],
    );
    const glowMaterial = new THREE.MeshBasicMaterial({ color: 0x53efff });
    for (const side of [-1, 1]) {
      addStandardMesh(
        group,
        new THREE.SphereGeometry(0.055, 10, 8),
        glowMaterial,
        [side * 0.17, 1.41, -0.67],
        [0.75, 1.45, 0.45],
      );
    }
    addStandardMesh(
      group,
      new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8),
      detailMaterial,
      [0, 2.02, 0],
    );
    addStandardMesh(
      group,
      new THREE.SphereGeometry(0.075, 10, 8),
      detailMaterial,
      [0, 2.22, 0],
    );
  }

  group.scale.setScalar(0.92);
  return group;
}

type WallPlacement = {
  rotation: number;
  x: number;
  z: number;
};

function collectWalls(maze: Maze) {
  const walls: WallPlacement[] = [];
  const origin = -((maze.size - 1) * CELL_SIZE) / 2;

  for (let y = 0; y < maze.size; y += 1) {
    for (let x = 0; x < maze.size; x += 1) {
      const cell = maze.cells[y][x];
      const centerX = origin + x * CELL_SIZE;
      const centerZ = origin + y * CELL_SIZE;
      if (cell.walls.north) {
        walls.push({
          rotation: 0,
          x: centerX,
          z: centerZ - CELL_SIZE / 2,
        });
      }
      if (cell.walls.west) {
        walls.push({
          rotation: Math.PI / 2,
          x: centerX - CELL_SIZE / 2,
          z: centerZ,
        });
      }
      if (y === maze.size - 1 && cell.walls.south) {
        walls.push({
          rotation: 0,
          x: centerX,
          z: centerZ + CELL_SIZE / 2,
        });
      }
      if (x === maze.size - 1 && cell.walls.east) {
        walls.push({
          rotation: Math.PI / 2,
          x: centerX + CELL_SIZE / 2,
          z: centerZ,
        });
      }
    }
  }

  return walls;
}

function createMazeWorld(
  scene: THREE.Scene,
  maze: Maze,
  theme: BiomeId,
  graphics: "high" | "low",
) {
  const palette = THEMES[theme];
  const root = new THREE.Group();
  const extent = maze.size * CELL_SIZE + CELL_SIZE * 2;
  const walls = collectWalls(maze);
  const dummy = new THREE.Object3D();

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: palette.ground,
    roughness: theme === "frost" ? 0.48 : 0.92,
    metalness: theme === "frost" ? 0.08 : 0,
  });
  addStandardMesh(
    root,
    new THREE.PlaneGeometry(extent, extent),
    groundMaterial,
    [0, -0.08, 0],
    [1, 1, 1],
    [-Math.PI / 2, 0, 0],
  );

  const grid = new THREE.GridHelper(
    maze.size * CELL_SIZE,
    maze.size,
    palette.accent,
    palette.accent,
  );
  grid.position.y = -0.045;
  const gridMaterials = Array.isArray(grid.material)
    ? grid.material
    : [grid.material];
  gridMaterials.forEach((material) => {
    material.opacity = theme === "frost" ? 0.12 : 0.055;
    material.transparent = true;
  });
  root.add(grid);

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: palette.wall,
    emissive: theme === "ember" ? 0x1d0603 : theme === "frost" ? 0x103847 : 0x071b10,
    emissiveIntensity: theme === "ember" ? 0.2 : 0.12,
    roughness: theme === "frost" ? 0.28 : 0.82,
    metalness: theme === "frost" ? 0.08 : 0,
    transparent: theme === "frost",
    opacity: theme === "frost" ? 0.92 : 1,
  });
  const wallGeometry =
    theme === "forest"
      ? new THREE.BoxGeometry(CELL_SIZE + 0.25, WALL_HEIGHT * 0.72, 0.62)
      : new THREE.BoxGeometry(CELL_SIZE + 0.22, WALL_HEIGHT, 0.68);
  const wallInstances = new THREE.InstancedMesh(
    wallGeometry,
    wallMaterial,
    walls.length,
  );
  walls.forEach((wall, index) => {
    dummy.position.set(
      wall.x,
      theme === "forest" ? WALL_HEIGHT * 0.36 : WALL_HEIGHT / 2,
      wall.z,
    );
    dummy.rotation.set(0, wall.rotation, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallInstances.setMatrixAt(index, dummy.matrix);
  });
  wallInstances.castShadow = true;
  wallInstances.receiveShadow = true;
  root.add(wallInstances);

  if (theme === "forest") {
    const detailCount = walls.length * 3;
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x6a4933,
      roughness: 0.95,
    });
    const canopyMaterial = new THREE.MeshStandardMaterial({
      color: 0x2f7447,
      emissive: 0x07170d,
      emissiveIntensity: 0.25,
      roughness: 0.84,
    });
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.22, 2.7, 7),
      trunkMaterial,
      detailCount,
    );
    const canopies = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.7, 1),
      canopyMaterial,
      detailCount,
    );
    let detailIndex = 0;
    walls.forEach((wall) => {
      for (const offset of [-1.25, 0, 1.25]) {
        const alongX = wall.rotation === 0;
        const jitter = Math.sin(detailIndex * 4.13) * 0.1;
        const x = wall.x + (alongX ? offset : jitter);
        const z = wall.z + (alongX ? jitter : offset);
        dummy.position.set(x, 1.35, z);
        dummy.rotation.set(0, detailIndex * 0.47, 0);
        dummy.scale.set(1, 0.9 + (detailIndex % 3) * 0.08, 1);
        dummy.updateMatrix();
        trunks.setMatrixAt(detailIndex, dummy.matrix);
        dummy.position.set(x, 2.83 + (detailIndex % 2) * 0.14, z);
        dummy.scale.set(1, 1.1, 1);
        dummy.updateMatrix();
        canopies.setMatrixAt(detailIndex, dummy.matrix);
        detailIndex += 1;
      }
    });
    trunks.castShadow = true;
    canopies.castShadow = true;
    root.add(trunks, canopies);
  }

  if (theme === "ember") {
    const glowMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6f2e,
      emissive: 0xff3c10,
      emissiveIntensity: 2,
      roughness: 0.42,
    });
    const glowInstances = new THREE.InstancedMesh(
      new THREE.BoxGeometry(CELL_SIZE * 0.82, 0.08, 0.09),
      glowMaterial,
      walls.length,
    );
    walls.forEach((wall, index) => {
      dummy.position.set(wall.x, 0.08, wall.z);
      dummy.rotation.set(0, wall.rotation, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      glowInstances.setMatrixAt(index, dummy.matrix);
    });
    root.add(glowInstances);
  }

  if (theme === "frost") {
    const crystalMaterial = new THREE.MeshStandardMaterial({
      color: 0x9eeeff,
      emissive: 0x2a9ec4,
      emissiveIntensity: 0.65,
      roughness: 0.16,
      metalness: 0.1,
    });
    const crystalInstances = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.26, 1.35, 5),
      crystalMaterial,
      walls.length,
    );
    walls.forEach((wall, index) => {
      const offset = index % 2 === 0 ? -1.15 : 1.15;
      const alongX = wall.rotation === 0;
      dummy.position.set(
        wall.x + (alongX ? offset : 0),
        0.67,
        wall.z + (alongX ? 0 : offset),
      );
      dummy.rotation.set(0, index * 0.81, 0.1 * (index % 3));
      dummy.scale.set(1, 0.75 + (index % 4) * 0.12, 1);
      dummy.updateMatrix();
      crystalInstances.setMatrixAt(index, dummy.matrix);
    });
    crystalInstances.castShadow = true;
    root.add(crystalInstances);
  }

  const start = worldPosition(maze, maze.start);
  const startRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.82, 32),
    new THREE.MeshBasicMaterial({
      color: 0x8fe5ae,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  startRing.position.set(start.x, 0.025, start.z);
  startRing.rotation.x = -Math.PI / 2;
  root.add(startRing);

  const exit = worldPosition(maze, maze.exit);
  const exitGroup = new THREE.Group();
  exitGroup.position.set(exit.x, 1.25, exit.z);
  const portalMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc477,
    emissive: 0xff812e,
    emissiveIntensity: 2.3,
    roughness: 0.28,
  });
  addStandardMesh(
    exitGroup,
    new THREE.TorusGeometry(0.75, 0.12, 12, 32),
    portalMaterial,
    [0, 0, 0],
  );
  addStandardMesh(
    exitGroup,
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffd998,
      transparent: true,
      opacity: 0.28,
    }),
    [0, 0, 0],
  );
  const portalLight = new THREE.PointLight(0xff9b4a, 3.2, 9, 2);
  exitGroup.add(portalLight);
  root.add(exitGroup);

  const particleCount = graphics === "high" ? 150 : 65;
  const positions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    positions[index * 3] = (Math.random() - 0.5) * extent;
    positions[index * 3 + 1] =
      theme === "ember"
        ? Math.random() * 4.5
        : theme === "frost"
          ? Math.random() * 7
          : 0.45 + Math.random() * 3.2;
    positions[index * 3 + 2] = (Math.random() - 0.5) * extent;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3),
  );
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: palette.particle,
      size: theme === "frost" ? 0.12 : 0.085,
      sizeAttenuation: true,
      transparent: true,
      opacity: theme === "forest" ? 0.75 : 0.62,
      depthWrite: false,
    }),
  );
  particles.name = "biome-particles";
  root.add(particles);

  scene.add(root);
  return { exitGroup, particles, root };
}

function shortestAngle(current: number, target: number) {
  let delta = (target - current) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return current + delta;
}

export function MazeWorld3D({
  character,
  facing,
  graphics,
  maze,
  player,
  theme,
}: MazeWorld3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef(player);
  const facingRef = useRef(facing);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    facingRef.current = facing;
  }, [facing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: graphics === "high",
        canvas,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    setFallback(false);
    const palette = THEMES[theme];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.fog);
    scene.fog = new THREE.Fog(
      palette.fog,
      graphics === "high" ? 11 : 8,
      graphics === "high" ? 32 : 24,
    );

    let cameraFraming = getCameraFraming(1);
    const camera = new THREE.PerspectiveCamera(
      cameraFraming.fieldOfView,
      1,
      0.08,
      80,
    );
    const initial = worldPosition(maze, playerRef.current);
    const initialForward = FACING_VECTOR[facingRef.current];
    camera.position
      .copy(initial)
      .addScaledVector(initialForward, -cameraFraming.distance)
      .add(new THREE.Vector3(0, cameraFraming.height, 0));
    camera.lookAt(
      initial
        .clone()
        .addScaledVector(initialForward, cameraFraming.lookAhead)
        .add(new THREE.Vector3(0, cameraFraming.lookHeight, 0)),
    );

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const pixelRatioCap = isCoarsePointer ? 1.5 : 2;
    renderer.setPixelRatio(
      graphics === "high"
        ? Math.min(window.devicePixelRatio || 1, pixelRatioCap)
        : 1,
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = theme === "ember" ? 1.24 : 1.08;
    renderer.shadowMap.enabled = graphics === "high";
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const hemisphere = new THREE.HemisphereLight(
      palette.light,
      palette.ambient,
      theme === "ember" ? 1.35 : 1.65,
    );
    scene.add(hemisphere);

    const keyLight = new THREE.DirectionalLight(
      palette.light,
      theme === "frost" ? 2.5 : 2.15,
    );
    keyLight.position.set(-8, 14, 7);
    keyLight.castShadow = graphics === "high";
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 34;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    scene.add(keyLight);

    if (theme === "ember") {
      const emberLight = new THREE.PointLight(0xff5b2a, 3.2, 23, 2);
      emberLight.position.set(0, 2.2, 0);
      scene.add(emberLight);
    }

    const world = createMazeWorld(scene, maze, theme, graphics);
    const avatar = createCharacter(character);
    avatar.position.copy(initial);
    scene.add(avatar);

    const visualPosition = initial.clone();
    const previousVisualPosition = initial.clone();
    const cameraForward = new THREE.Vector3();
    let visualAngle = FACING_ANGLE[facingRef.current];
    let gaitBlend = 0;
    let gaitPhase = 0;
    let frame = 0;
    let running = true;
    const clock = new THREE.Clock();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      cameraFraming = getCameraFraming(camera.aspect);
      camera.fov = cameraFraming.fieldOfView;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const animate = () => {
      if (!running) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsedTime = clock.elapsedTime;
      const target = worldPosition(maze, playerRef.current);
      const targetAngle = FACING_ANGLE[facingRef.current];
      const resolvedTargetAngle = shortestAngle(visualAngle, targetAngle);
      const turnDelta = resolvedTargetAngle - visualAngle;
      visualAngle = THREE.MathUtils.lerp(
        visualAngle,
        resolvedTargetAngle,
        1 - Math.pow(0.00008, delta),
      );

      const remainingTurn = Math.abs(
        shortestAngle(visualAngle, targetAngle) - visualAngle,
      );
      const canStride = remainingTurn < 0.32;
      if (canStride) {
        visualPosition.lerp(target, 1 - Math.pow(0.00004, delta));
      }

      const distance = visualPosition.distanceTo(target);
      const travelled = visualPosition.distanceTo(previousVisualPosition);
      const isWalking = canStride && (distance > 0.045 || travelled > 0.002);
      gaitBlend = THREE.MathUtils.lerp(
        gaitBlend,
        isWalking ? 1 : 0,
        1 - Math.pow(0.003, delta),
      );
      if (isWalking) gaitPhase += delta * 12.5;
      previousVisualPosition.copy(visualPosition);

      const gait = Math.sin(gaitPhase);
      const footfall = Math.abs(gait);
      const idleBreath = Math.sin(elapsedTime * 2.4);
      avatar.position.copy(visualPosition);
      avatar.position.y =
        0.03 + idleBreath * 0.018 + footfall * 0.065 * gaitBlend;
      avatar.rotation.y = visualAngle;
      avatar.rotation.z = THREE.MathUtils.lerp(
        avatar.rotation.z,
        -THREE.MathUtils.clamp(turnDelta, -1, 1) * 0.075,
        1 - Math.pow(0.002, delta),
      );
      const squash = footfall * gaitBlend;
      avatar.scale.set(
        0.92 * (1 + squash * 0.012),
        0.92 * (1 - squash * 0.018 + idleBreath * 0.004),
        0.92,
      );

      const armLeft = avatar.getObjectByName("arm-left");
      const armRight = avatar.getObjectByName("arm-right");
      const legLeft = avatar.getObjectByName("leg-left");
      const legRight = avatar.getObjectByName("leg-right");
      const limbEase = 1 - Math.pow(0.0015, delta);
      const armSwing = gait * 0.52 * gaitBlend;
      const legSwing = gait * 0.62 * gaitBlend;
      if (armLeft && armRight) {
        armLeft.rotation.x = THREE.MathUtils.lerp(
          armLeft.rotation.x,
          armSwing,
          limbEase,
        );
        armRight.rotation.x = THREE.MathUtils.lerp(
          armRight.rotation.x,
          -armSwing,
          limbEase,
        );
      }
      if (legLeft && legRight) {
        legLeft.rotation.x = THREE.MathUtils.lerp(
          legLeft.rotation.x,
          -legSwing,
          limbEase,
        );
        legRight.rotation.x = THREE.MathUtils.lerp(
          legRight.rotation.x,
          legSwing,
          limbEase,
        );
      }

      cameraForward.set(
        -Math.sin(visualAngle),
        0,
        -Math.cos(visualAngle),
      );
      const cameraTarget = visualPosition
        .clone()
        .addScaledVector(cameraForward, -cameraFraming.distance)
        .add(new THREE.Vector3(0, cameraFraming.height, 0));
      camera.position.lerp(cameraTarget, 1 - Math.pow(0.006, delta));
      const lookTarget = visualPosition
        .clone()
        .addScaledVector(cameraForward, cameraFraming.lookAhead)
        .add(new THREE.Vector3(0, cameraFraming.lookHeight, 0));
      camera.lookAt(lookTarget);

      world.exitGroup.rotation.y += delta * 0.75;
      world.exitGroup.position.y =
        1.25 + Math.sin(elapsedTime * 2.2) * 0.08;
      world.particles.rotation.y +=
        delta * (theme === "frost" ? 0.015 : 0.035);
      world.particles.position.y =
        Math.sin(elapsedTime * (theme === "ember" ? 0.6 : 0.28)) * 0.1;

      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) {
          return;
        }
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((material) => material.dispose());
      });
      renderer.dispose();
    };
  }, [character, graphics, maze, theme]);

  return (
    <div className="world3dFrame">
      <canvas
        ref={canvasRef}
        className="worldCanvas worldCanvas3d"
        role="img"
        aria-label={`A third-person view from inside the ${theme} maze, following ${character}.`}
      />
      {fallback && (
        <div className="webglFallback" role="status">
          <strong>3D view unavailable</strong>
          <span>
            Hardware acceleration is required for the new maze worlds. Your
            controls still work.
          </span>
        </div>
      )}
    </div>
  );
}
