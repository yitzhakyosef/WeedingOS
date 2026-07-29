export type BiomeId = "forest" | "ember" | "frost";
export type CharacterId =
  | "sprig"
  | "ember"
  | "frost"
  | "mossfox"
  | "pebble"
  | "nova";

export type CharacterDefinition = {
  accent: string;
  affinity: BiomeId;
  description: string;
  id: CharacterId;
  name: string;
  rosterPosition: number;
  unlockLevel: number;
};

export type BiomeDefinition = {
  accent: string;
  description: string;
  id: BiomeId;
  name: string;
  shortName: string;
};

export const CHARACTERS: CharacterDefinition[] = [
  {
    accent: "#8fe5ae",
    affinity: "forest",
    description: "A curious woodland spirit who remembers every root and turn.",
    id: "sprig",
    name: "Sprig",
    rosterPosition: 0,
    unlockLevel: 1,
  },
  {
    accent: "#ff9b4a",
    affinity: "ember",
    description: "A bright little flame that never loses its way in the dark.",
    id: "ember",
    name: "Ember",
    rosterPosition: 20,
    unlockLevel: 2,
  },
  {
    accent: "#9de9ff",
    affinity: "frost",
    description: "A calm ice spirit with a crystal-clear sense of direction.",
    id: "frost",
    name: "Frost",
    rosterPosition: 40,
    unlockLevel: 3,
  },
  {
    accent: "#e7874c",
    affinity: "forest",
    description: "A nimble trail keeper who reads the forest like a map.",
    id: "mossfox",
    name: "Mossfox",
    rosterPosition: 60,
    unlockLevel: 5,
  },
  {
    accent: "#a7aaa2",
    affinity: "ember",
    description: "A patient stone guardian built for the longest routes.",
    id: "pebble",
    name: "Pebble",
    rosterPosition: 80,
    unlockLevel: 7,
  },
  {
    accent: "#66ddff",
    affinity: "frost",
    description: "A tiny explorer from beyond the maze, guided by cyan light.",
    id: "nova",
    name: "Nova",
    rosterPosition: 100,
    unlockLevel: 10,
  },
];

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  forest: {
    accent: "#8fe5ae",
    description: "Ancient trees, drifting fireflies, and moss-covered paths.",
    id: "forest",
    name: "Whispering Forest",
    shortName: "Forest",
  },
  ember: {
    accent: "#ff9b4a",
    description: "Basalt corridors lit by sparks and rivers of sleeping fire.",
    id: "ember",
    name: "Ember Hollow",
    shortName: "Ember",
  },
  frost: {
    accent: "#9de9ff",
    description: "Glacial walls, falling snow, and cold crystalline light.",
    id: "frost",
    name: "Frostbound Vale",
    shortName: "Frost",
  },
};

export function biomeForLevel(level: number): BiomeId {
  const cycle: BiomeId[] = ["forest", "ember", "frost"];
  return cycle[Math.max(0, level - 1) % cycle.length];
}

export function characterById(id: CharacterId) {
  return CHARACTERS.find((character) => character.id === id) ?? CHARACTERS[0];
}

export function isCharacterUnlocked(
  character: CharacterDefinition,
  level: number,
) {
  return level >= character.unlockLevel;
}

export function nextLockedCharacter(level: number) {
  return CHARACTERS.find((character) => character.unlockLevel > level) ?? null;
}
