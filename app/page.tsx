"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import { MemoryMazeCanvas } from "../components/game/MazeCanvases";
import { VirtualJoystick } from "../components/game/VirtualJoystick";
import {
  BIOMES,
  CHARACTERS,
  biomeForLevel,
  characterById,
  isCharacterUnlocked,
  nextLockedCharacter,
  type CharacterDefinition,
  type CharacterId,
} from "../lib/game-content";
import {
  canMove,
  DIFFICULTY_CONFIG,
  generateMaze,
  isSamePoint,
  movePoint,
  type Difficulty,
  type Direction,
  type Maze,
  type Point,
} from "../lib/maze";

const MazeWorld3D = dynamic(
  () =>
    import("../components/game/MazeWorld3D").then(
      (module) => module.MazeWorld3D,
    ),
  {
    ssr: false,
  },
);

type Screen =
  | "menu"
  | "game"
  | "characters"
  | "settings"
  | "statistics"
  | "exit";
type Phase = "memory" | "transition" | "play" | "paused" | "victory";

type GameSettings = {
  character: CharacterId;
  graphics: "high" | "low";
  music: boolean;
  sensitivity: number;
  sound: boolean;
};

type GameStats = {
  bestScore: number;
  currentStreak: number;
  fastest: number;
  gamesPlayed: number;
  level: number;
  longestStreak: number;
  totalSolveTime: number;
  totalSteps: number;
  wins: number;
};

type AudioRig = {
  ambient?: OscillatorNode;
  ambientGain?: GainNode;
  context: AudioContext;
};

const SETTINGS_KEY = "amazeing-settings-v1";
const STATS_KEY = "amazeing-stats-v1";

const DEFAULT_SETTINGS: GameSettings = {
  character: "sprig",
  graphics: "high",
  music: true,
  sensitivity: 55,
  sound: true,
};

const DEFAULT_STATS: GameStats = {
  bestScore: 0,
  currentStreak: 0,
  fastest: 0,
  gamesPlayed: 0,
  level: 1,
  longestStreak: 0,
  totalSolveTime: 0,
  totalSteps: 0,
  wins: 0,
};

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "north",
  w: "north",
  W: "north",
  ArrowRight: "east",
  d: "east",
  D: "east",
  ArrowDown: "south",
  s: "south",
  S: "south",
  ArrowLeft: "west",
  a: "west",
  A: "west",
};

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "—";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  return minutes
    ? `${minutes}:${remainder.toFixed(1).padStart(4, "0")}`
    : `${remainder.toFixed(1)}s`;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brandCompact" : ""}`}>
      <span className="brandGlyph" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="brandName">
        Amaze<span>ING</span>
      </span>
    </div>
  );
}

function StatPill({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="statPill">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CharacterPortrait({
  character,
  className = "",
}: {
  character: CharacterDefinition;
  className?: string;
}) {
  return (
    <span
      className={`characterPortrait ${className}`}
      style={
        {
          "--character-position": `${character.rosterPosition}%`,
          "--character-accent": character.accent,
        } as React.CSSProperties
      }
      role="img"
      aria-label={character.name}
    />
  );
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [phase, setPhase] = useState<Phase>("memory");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [runBiome, setRunBiome] = useState(biomeForLevel(1));
  const [runLevel, setRunLevel] = useState(1);
  const [runMemoryDuration, setRunMemoryDuration] = useState(
    DIFFICULTY_CONFIG.easy.memorySeconds,
  );
  const [runIsReplay, setRunIsReplay] = useState(false);
  const [maze, setMaze] = useState<Maze | null>(null);
  const [player, setPlayer] = useState<Point>({ x: 0, y: 0 });
  const [facing, setFacing] = useState<Direction>("north");
  const [memoryLeft, setMemoryLeft] = useState(0);
  const [memoryBonus, setMemoryBonus] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [steps, setSteps] = useState(0);
  const [wrongTurns, setWrongTurns] = useState(0);
  const [attempts, setAttempts] = useState(1);
  const [finalScore, setFinalScore] = useState(0);
  const [finalStars, setFinalStars] = useState(1);
  const [isNewBest, setIsNewBest] = useState(false);
  const [settings, setSettings] =
    useState<GameSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<GameStats>(DEFAULT_STATS);
  const [hydrated, setHydrated] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [wallBump, setWallBump] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [newUnlock, setNewUnlock] = useState<CharacterId | null>(null);
  const playStartedAt = useRef(0);
  const moveLock = useRef(0);
  const visited = useRef(new Set<string>());
  const audioRig = useRef<AudioRig | null>(null);

  useEffect(() => {
    try {
      const savedSettings = window.localStorage.getItem(SETTINGS_KEY);
      const savedStats = window.localStorage.getItem(STATS_KEY);
      if (savedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
      }
      if (savedStats) {
        setStats({ ...DEFAULT_STATS, ...JSON.parse(savedStats) });
      }
    } catch {
      // A private browsing policy may disable storage; the game still works.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [hydrated, settings]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }, [hydrated, stats]);

  useEffect(() => {
    if (!hydrated) return;
    const selected = characterById(settings.character);
    if (
      selected.id !== settings.character ||
      !isCharacterUnlocked(selected, stats.level)
    ) {
      setSettings((current) => ({ ...current, character: "sprig" }));
    }
  }, [hydrated, settings.character, stats.level]);

  const ensureAudio = useCallback(() => {
    if (audioRig.current) {
      void audioRig.current.context.resume();
      return audioRig.current;
    }
    const AudioContextConstructor =
      window.AudioContext ||
      (
        window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;
    if (!AudioContextConstructor) return null;
    const context = new AudioContextConstructor();
    audioRig.current = { context };
    return audioRig.current;
  }, []);

  const playTone = useCallback(
    (
      frequency: number,
      duration = 0.12,
      volume = 0.025,
      delay = 0,
    ) => {
      if (!settings.sound) return;
      const rig = ensureAudio();
      if (!rig) return;
      const oscillator = rig.context.createOscillator();
      const gain = rig.context.createGain();
      const start = rig.context.currentTime + delay;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(rig.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    },
    [ensureAudio, settings.sound],
  );

  const setAmbient = useCallback(
    (enabled: boolean) => {
      const existing = audioRig.current;
      if (!enabled) {
        if (existing?.ambientGain) {
          existing.ambientGain.gain.setTargetAtTime(
            0.0001,
            existing.context.currentTime,
            0.25,
          );
        }
        return;
      }
      const rig = ensureAudio();
      if (!rig || rig.ambient) {
        if (rig?.ambientGain) {
          rig.ambientGain.gain.setTargetAtTime(
            0.008,
            rig.context.currentTime,
            0.45,
          );
        }
        return;
      }
      const oscillator = rig.context.createOscillator();
      const gain = rig.context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 92;
      gain.gain.value = 0.0001;
      oscillator.connect(gain);
      gain.connect(rig.context.destination);
      oscillator.start();
      gain.gain.setTargetAtTime(0.008, rig.context.currentTime, 0.6);
      rig.ambient = oscillator;
      rig.ambientGain = gain;
    },
    [ensureAudio],
  );

  useEffect(() => {
    if (!hydrated) return;
    setAmbient(settings.music && screen === "game");
  }, [hydrated, screen, setAmbient, settings.music]);

  const memoryDuration = useMemo(() => {
    const base = DIFFICULTY_CONFIG[difficulty].memorySeconds;
    return Math.max(3, base - Math.floor((stats.level - 1) / 4));
  }, [difficulty, stats.level]);

  const selectedCharacter = characterById(settings.character);
  const currentBiome = BIOMES[biomeForLevel(stats.level)];
  const activeBiome = BIOMES[runBiome];
  const upcomingCharacter = nextLockedCharacter(stats.level);
  const unlockedCharacterCount = CHARACTERS.filter((character) =>
    isCharacterUnlocked(character, stats.level),
  ).length;
  const lastUnlockLevel = Math.max(
    1,
    ...CHARACTERS.filter((character) =>
      isCharacterUnlocked(character, stats.level),
    ).map((character) => character.unlockLevel),
  );
  const levelsUntilUnlock = upcomingCharacter
    ? Math.max(1, upcomingCharacter.unlockLevel - stats.level)
    : 0;
  const nextUnlockProgress = upcomingCharacter
    ? Math.min(
        100,
        ((stats.level - lastUnlockLevel) /
          Math.max(1, upcomingCharacter.unlockLevel - lastUnlockLevel)) *
          100,
      )
    : 100;

  const beginTransition = useCallback(() => {
    setMemoryBonus(Math.max(0, memoryLeft));
    setPhase("transition");
    playTone(440, 0.18, 0.018);
  }, [memoryLeft, playTone]);

  const startGame = useCallback(
    (nextDifficulty: Difficulty, mode: "new" | "retry" | "next" = "new") => {
      const config = DIFFICULTY_CONFIG[nextDifficulty];
      const retryingExistingMaze = mode === "retry" && maze !== null;
      const nextMaze = retryingExistingMaze && maze
        ? maze
        : generateMaze(config.size);
      const level = retryingExistingMaze
        ? runLevel
        : mode === "new" && stats.gamesPlayed === 0
          ? 1
          : stats.level;
      const memoryTime = retryingExistingMaze
        ? runMemoryDuration
        : Math.max(
            3,
            config.memorySeconds - Math.floor((level - 1) / 4),
          );

      setDifficulty(nextDifficulty);
      setRunBiome(biomeForLevel(level));
      setRunLevel(level);
      setRunMemoryDuration(memoryTime);
      setRunIsReplay(
        retryingExistingMaze && (phase === "victory" || runIsReplay),
      );
      setMaze(nextMaze);
      setPlayer(nextMaze.start);
      setFacing("north");
      setMemoryLeft(memoryTime);
      setMemoryBonus(0);
      setElapsed(0);
      setSteps(0);
      setWrongTurns(0);
      setAttempts((current) => (mode === "retry" ? current + 1 : 1));
      setFinalScore(0);
      setFinalStars(1);
      setIsNewBest(false);
      setNewUnlock(null);
      setPhase("memory");
      setScreen("game");
      visited.current = new Set([`${nextMaze.start.x}:${nextMaze.start.y}`]);
      setStats((current) => ({
        ...current,
        gamesPlayed: current.gamesPlayed + 1,
      }));
      setAmbient(settings.music);
      playTone(330, 0.12, 0.018);
    },
    [
      playTone,
      maze,
      phase,
      runIsReplay,
      runLevel,
      runMemoryDuration,
      setAmbient,
      settings.music,
      stats.gamesPlayed,
      stats.level,
    ],
  );

  useEffect(() => {
    if (phase !== "memory") return;
    const interval = window.setInterval(() => {
      setMemoryLeft((current) => {
        const next = Math.max(0, current - 0.1);
        if (Math.ceil(next) !== Math.ceil(current) && next > 0) {
          playTone(next <= 1 ? 660 : 520, 0.08, 0.016);
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [phase, playTone]);

  useEffect(() => {
    if (phase === "memory" && memoryLeft <= 0) {
      beginTransition();
    }
  }, [beginTransition, memoryLeft, phase]);

  useEffect(() => {
    if (phase !== "transition") return;
    const timer = window.setTimeout(() => {
      playStartedAt.current = Date.now();
      setElapsed(0);
      setPhase("play");
      setAnnouncement("The maze is hidden. Find the amber exit.");
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "play") return;
    const interval = window.setInterval(() => {
      setElapsed((Date.now() - playStartedAt.current) / 1000);
    }, 100);
    return () => window.clearInterval(interval);
  }, [phase]);

  const completeRun = useCallback(
    (finishedSteps: number, finishedWrongTurns: number, solveTime: number) => {
      if (!maze) return;
      const efficiency = Math.min(1, maze.solutionLength / finishedSteps);
      const targetTime = maze.solutionLength * 1.15 + 12;
      const speed = Math.min(1, targetTime / Math.max(1, solveTime));
      const memory = Math.min(
        1,
        memoryBonus / Math.max(1, runMemoryDuration),
      );
      const score = Math.max(
        100,
        Math.round(
          1000 * (efficiency * 0.46 + speed * 0.44 + memory * 0.1) -
            finishedWrongTurns * 18,
        ),
      );
      const stars = score >= 850 ? 3 : score >= 650 ? 2 : 1;

      setFinalScore(score);
      setFinalStars(stars);
      setIsNewBest(score > stats.bestScore);
      setElapsed(solveTime);
      setPhase("victory");
      setAnnouncement(`Maze complete. ${stars} stars and ${score} points.`);
      const unlockedCharacter = runIsReplay
        ? undefined
        : CHARACTERS.find(
            (character) => character.unlockLevel === runLevel + 1,
          );
      setNewUnlock(unlockedCharacter?.id ?? null);
      playTone(523, 0.34, 0.028);
      playTone(659, 0.38, 0.025, 0.12);
      playTone(784, 0.48, 0.023, 0.24);

      setStats((current) => {
        const streak = current.currentStreak + 1;
        return {
          ...current,
          bestScore: Math.max(current.bestScore, score),
          currentStreak: streak,
          fastest:
            current.fastest === 0
              ? solveTime
              : Math.min(current.fastest, solveTime),
          level: runIsReplay
            ? current.level
            : Math.max(current.level, runLevel + 1),
          longestStreak: Math.max(current.longestStreak, streak),
          totalSolveTime: current.totalSolveTime + solveTime,
          totalSteps: current.totalSteps + finishedSteps,
          wins: current.wins + 1,
        };
      });
    },
    [
      maze,
      memoryBonus,
      playTone,
      runIsReplay,
      runLevel,
      runMemoryDuration,
      stats.bestScore,
    ],
  );

  const movePlayer = useCallback(
    (direction: Direction) => {
      if (phase !== "play" || !maze) return;
      const now = Date.now();
      const movementDelay = 360 - settings.sensitivity * 1.5;
      if (now - moveLock.current < movementDelay) return;
      moveLock.current = now;
      setFacing(direction);

      if (!canMove(maze, player, direction)) {
        setWallBump(true);
        window.setTimeout(() => setWallBump(false), 160);
        if (typeof window.navigator.vibrate === "function") {
          window.navigator.vibrate(18);
        }
        playTone(145, 0.08, 0.012);
        return;
      }

      const next = movePoint(player, direction);
      const currentDistance = maze.distances[player.y][player.x];
      const nextDistance = maze.distances[next.y][next.x];
      const key = `${next.x}:${next.y}`;
      const isNewWrongTurn =
        !visited.current.has(key) && nextDistance > currentDistance;
      const nextSteps = steps + 1;
      const nextWrongTurns = wrongTurns + (isNewWrongTurn ? 1 : 0);
      visited.current.add(key);

      setPlayer(next);
      setSteps(nextSteps);
      if (isNewWrongTurn) setWrongTurns(nextWrongTurns);
      playTone(210 + ((next.x + next.y) % 2) * 18, 0.055, 0.007);

      if (isSamePoint(next, maze.exit)) {
        const solveTime = Math.max(
          0.1,
          (Date.now() - playStartedAt.current) / 1000,
        );
        moveLock.current = Date.now() + 620;
        window.setTimeout(
          () => completeRun(nextSteps, nextWrongTurns, solveTime),
          620,
        );
      }
    },
    [
      completeRun,
      maze,
      phase,
      player,
      playTone,
      settings.sensitivity,
      steps,
      wrongTurns,
    ],
  );

  const moveRelative = useCallback(
    (relativeDirection: Direction) => {
      const directions: Direction[] = ["north", "east", "south", "west"];
      const facingIndex = directions.indexOf(facing);
      const relativeIndex = directions.indexOf(relativeDirection);
      movePlayer(directions[(facingIndex + relativeIndex) % directions.length]);
    },
    [facing, movePlayer],
  );

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (screen !== "game") return;
      if (phase === "play" && KEY_DIRECTIONS[event.key]) {
        event.preventDefault();
        moveRelative(KEY_DIRECTIONS[event.key]);
      }
      if (event.key === "Escape") {
        if (phase === "play") {
          setPhase("paused");
        } else if (phase === "paused") {
          playStartedAt.current = Date.now() - elapsed * 1000;
          setPhase("play");
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [elapsed, moveRelative, phase, screen]);

  const progress = maze
    ? Math.max(
        0,
        Math.min(
          100,
          ((maze.solutionLength - maze.distances[player.y]?.[player.x]) /
            maze.solutionLength) *
            100,
        ),
      )
    : 0;

  const averageTime =
    stats.wins > 0 ? stats.totalSolveTime / stats.wins : 0;
  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.wins / stats.gamesPlayed) * 100)
      : 0;

  const goToMenu = () => {
    setScreen("menu");
    setConfirmReset(false);
  };

  const resume = () => {
    playStartedAt.current = Date.now() - elapsed * 1000;
    setPhase("play");
  };

  if (screen === "menu") {
    return (
      <main className="appShell menuShell">
        <div className="ambientOrb orbOne" />
        <div className="ambientOrb orbTwo" />
        <header className="menuHeader">
          <Brand />
          <button
            className="soundButton"
            type="button"
            onClick={() =>
              setSettings((current) => ({
                ...current,
                sound: !current.sound,
              }))
            }
            aria-label={settings.sound ? "Mute sound" : "Turn sound on"}
          >
            <span aria-hidden="true">{settings.sound ? "♫" : "×"}</span>
          </button>
        </header>

        <section className="menuContent entryMenuContent">
          <div className="entryVisual">
            <div className="entryArtwork">
              <img
                src="/og.png"
                alt="AmazeING explorers standing before the forest, ember, and frost maze worlds"
              />
              <span className="entryArtworkBadge">
                <i aria-hidden="true" />
                Three living worlds
              </span>
            </div>
            <div className="entryArtworkMeta">
              <div>
                <span>Current level</span>
                <strong>{stats.level.toString().padStart(2, "0")}</strong>
              </div>
              <div>
                <span>Best score</span>
                <strong>{stats.bestScore || "—"}</strong>
              </div>
              <div>
                <span>Explorers</span>
                <strong>{unlockedCharacterCount}/{CHARACTERS.length}</strong>
              </div>
            </div>
          </div>

          <div className="menuPanel entryMenuPanel">
            <div className="entryPanelIntro">
              <div className="eyebrow">
                <span className="pulseDot" />
                Welcome, explorer
              </div>
              <h1>Your next path is waiting.</h1>
              <p>
                Choose your challenge, trust your memory, and guide your
                companion to the glowing portal.
              </p>
            </div>
            <div className="playCard">
              <div className="playCardTop">
                <div className="playIdentity">
                  <CharacterPortrait
                    character={selectedCharacter}
                    className="playCharacterPortrait"
                  />
                  <div>
                    <span className="cardLabel">Playing as</span>
                    <h2>{selectedCharacter.name}</h2>
                  </div>
                </div>
                <span className="mazeSize">
                  {DIFFICULTY_CONFIG[difficulty].size} ×{" "}
                  {DIFFICULTY_CONFIG[difficulty].size}
                </span>
              </div>
              <div className="difficultyTabs" aria-label="Choose difficulty">
                {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map(
                  (option) => (
                    <button
                      key={option}
                      type="button"
                      className={difficulty === option ? "active" : ""}
                      aria-pressed={difficulty === option}
                      onClick={() => {
                        setDifficulty(option);
                        playTone(310, 0.08, 0.012);
                      }}
                    >
                      {DIFFICULTY_CONFIG[option].label}
                    </button>
                  ),
                )}
              </div>
              <div className={`worldPreview world-${currentBiome.id}`}>
                <span className="worldOrb" aria-hidden="true" />
                <div>
                  <small>Level {stats.level} world</small>
                  <strong>{currentBiome.name}</strong>
                </div>
                <b>3D</b>
              </div>
              <div className="nextExplorerHint">
                <CharacterPortrait
                  character={upcomingCharacter ?? selectedCharacter}
                  className="nextExplorerPortrait"
                />
                <div>
                  <small>
                    {upcomingCharacter
                      ? `Next explorer · ${levelsUntilUnlock} ${levelsUntilUnlock === 1 ? "level" : "levels"} away`
                      : "Explorer collection"}
                  </small>
                  <strong>
                    {upcomingCharacter
                      ? `Unlock ${upcomingCharacter.name}`
                      : "All explorers unlocked"}
                  </strong>
                  <span aria-hidden="true">
                    <i style={{ width: `${nextUnlockProgress}%` }} />
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="primaryButton playButton"
                onClick={() => startGame(difficulty)}
              >
                <span>
                  {stats.gamesPlayed > 0
                    ? `Continue journey · Level ${stats.level}`
                    : "Begin the journey"}
                </span>
                <span className="buttonArrow" aria-hidden="true">
                  ↗
                </span>
              </button>
              <div className="playMeta">
                <span>
                  <i className="metaDot mint" />{" "}
                  {memoryDuration}s to memorize
                </span>
                <span>
                  <i className="metaDot amber" /> One true path
                </span>
              </div>
            </div>

            <nav className="menuNav" aria-label="Game menu">
              <button type="button" onClick={() => setScreen("characters")}>
                <span>Characters</span>
                <small>
                  {unlockedCharacterCount} of {CHARACTERS.length} unlocked
                </small>
                <b aria-hidden="true">→</b>
              </button>
              <button type="button" onClick={() => setScreen("statistics")}>
                <span>Statistics</span>
                <small>
                  {stats.gamesPlayed
                    ? `${winRate}% win rate`
                    : "Your journey"}
                </small>
                <b aria-hidden="true">→</b>
              </button>
              <button type="button" onClick={() => setScreen("settings")}>
                <span>Settings</span>
                <small>Sound & controls</small>
                <b aria-hidden="true">→</b>
              </button>
              <button type="button" onClick={() => setScreen("exit")}>
                <span>Exit</span>
                <small>Progress saves locally</small>
                <b aria-hidden="true">→</b>
              </button>
            </nav>
          </div>
        </section>

        <footer className="menuFooter">
          <span>WASD / Arrow keys</span>
          <span className="footerLine" />
          <span>Touch controls ready</span>
        </footer>
      </main>
    );
  }

  if (screen === "characters") {
    return (
      <main className="appShell subpageShell collectionShell">
        <header className="subpageHeader">
          <Brand compact />
          <button className="textButton" type="button" onClick={goToMenu}>
            <span aria-hidden="true">←</span> Main menu
          </button>
        </header>
        <section className="subpageContent collectionContent">
          <div className="sectionIntro">
            <span className="sectionIndex">02 / EXPLORERS</span>
            <h1>Choose your companion</h1>
            <p>
              Every explorer joins your collection at a new milestone. They all
              play fairly—the difference is who you want beside you in the
              maze.
            </p>
          </div>

          <div className="collectionSummary">
            <CharacterPortrait
              character={selectedCharacter}
              className="selectedCharacterPortrait"
            />
            <div>
              <span className="cardLabel">Current explorer</span>
              <h2>{selectedCharacter.name}</h2>
              <p>{selectedCharacter.description}</p>
            </div>
            <div className="unlockProgress">
              <span>Collection progress</span>
              <strong>
                {
                  CHARACTERS.filter((character) =>
                    isCharacterUnlocked(character, stats.level),
                  ).length
                }
                /{CHARACTERS.length}
              </strong>
              <i>
                <b
                  style={{
                    width: `${
                      (CHARACTERS.filter((character) =>
                        isCharacterUnlocked(character, stats.level),
                      ).length /
                        CHARACTERS.length) *
                      100
                    }%`,
                  }}
                />
              </i>
              <small>
                {upcomingCharacter
                  ? `${upcomingCharacter.name} unlocks at level ${upcomingCharacter.unlockLevel}`
                  : "Collection complete"}
              </small>
            </div>
          </div>

          <div className="characterGrid">
            {CHARACTERS.map((character) => {
              const unlocked = isCharacterUnlocked(character, stats.level);
              const selected = settings.character === character.id;
              return (
                <button
                  key={character.id}
                  type="button"
                  className={`characterCard ${selected ? "selected" : ""} ${unlocked ? "" : "locked"}`}
                  aria-pressed={selected}
                  disabled={!unlocked}
                  onClick={() => {
                    setSettings((current) => ({
                      ...current,
                      character: character.id,
                    }));
                    playTone(420, 0.11, 0.016);
                  }}
                >
                  <CharacterPortrait
                    character={character}
                    className="collectionPortrait"
                  />
                  <span className="characterCardCopy">
                    <strong>{character.name}</strong>
                    <small>
                      {unlocked
                        ? selected
                          ? "Selected"
                          : "Select explorer"
                        : `Unlocks at level ${character.unlockLevel}`}
                    </small>
                  </span>
                  {selected && <i aria-hidden="true">✓</i>}
                  {!unlocked && <b aria-hidden="true">Level {character.unlockLevel}</b>}
                </button>
              );
            })}
          </div>

          <div className="worldCollection">
            <div>
              <span className="sectionIndex">WORLD ROTATION</span>
              <h2>A new atmosphere every level.</h2>
            </div>
            <div className="worldCards">
              {Object.values(BIOMES).map((biome) => (
                <article
                  key={biome.id}
                  className={`worldCard world-${biome.id}`}
                >
                  <span className="worldOrb" aria-hidden="true" />
                  <small>{biome.shortName}</small>
                  <strong>{biome.name}</strong>
                  <p>{biome.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (screen === "statistics") {
    return (
      <main className="appShell subpageShell">
        <header className="subpageHeader">
          <Brand compact />
          <button className="textButton" type="button" onClick={goToMenu}>
            <span aria-hidden="true">←</span> Main menu
          </button>
        </header>
        <section className="subpageContent">
          <div className="sectionIntro">
            <span className="sectionIndex">03 / MEMORY LOG</span>
            <h1>Your journey</h1>
            <p>
              Every solved maze leaves a trace. These statistics are stored
              privately on this device.
            </p>
          </div>
          <div className="statsGrid">
            <article className="statCard statCardHero">
              <span className="statNumber">{stats.gamesPlayed}</span>
              <h2>Games played</h2>
              <div className="ringChart" style={{ "--rate": `${winRate}%` } as React.CSSProperties}>
                <span>{winRate}%</span>
                <small>win rate</small>
              </div>
            </article>
            <article className="statCard">
              <span className="statKicker">Fastest solve</span>
              <strong>{stats.fastest ? formatTime(stats.fastest) : "—"}</strong>
              <span className="statNote">Personal record</span>
            </article>
            <article className="statCard">
              <span className="statKicker">Average solve</span>
              <strong>{averageTime ? formatTime(averageTime) : "—"}</strong>
              <span className="statNote">Across completed mazes</span>
            </article>
            <article className="statCard">
              <span className="statKicker">Longest streak</span>
              <strong>{stats.longestStreak}</strong>
              <span className="statNote">Mazes without stopping</span>
            </article>
            <article className="statCard">
              <span className="statKicker">Total steps</span>
              <strong>{stats.totalSteps.toLocaleString()}</strong>
              <span className="statNote">Carefully remembered</span>
            </article>
            <article className="statCard">
              <span className="statKicker">Best score</span>
              <strong>{stats.bestScore || "—"}</strong>
              <span className="statNote">Peak run performance</span>
            </article>
          </div>
        </section>
      </main>
    );
  }

  if (screen === "settings") {
    return (
      <main className="appShell subpageShell">
        <header className="subpageHeader">
          <Brand compact />
          <button className="textButton" type="button" onClick={goToMenu}>
            <span aria-hidden="true">←</span> Main menu
          </button>
        </header>
        <section className="subpageContent settingsLayout">
          <div className="sectionIntro">
            <span className="sectionIndex">04 / PREFERENCES</span>
            <h1>Make it yours</h1>
            <p>
              Tune the atmosphere and movement to the way you like to play.
            </p>
          </div>
          <div className="settingsPanel">
            <div className="settingRow">
              <div>
                <strong>Ambient music</strong>
                <span>A quiet, generative sound bed</span>
              </div>
              <button
                className={`toggle ${settings.music ? "on" : ""}`}
                type="button"
                role="switch"
                aria-checked={settings.music}
                onClick={() =>
                  setSettings((current) => ({
                    ...current,
                    music: !current.music,
                  }))
                }
              >
                <span />
              </button>
            </div>
            <div className="settingRow">
              <div>
                <strong>Sound effects</strong>
                <span>Movement, countdown and victory cues</span>
              </div>
              <button
                className={`toggle ${settings.sound ? "on" : ""}`}
                type="button"
                role="switch"
                aria-checked={settings.sound}
                onClick={() => {
                  setSettings((current) => ({
                    ...current,
                    sound: !current.sound,
                  }));
                  if (!settings.sound) playTone(420);
                }}
              >
                <span />
              </button>
            </div>
            <div className="settingRow rangeRow">
              <div>
                <strong>Movement sensitivity</strong>
                <span>How quickly repeated input is accepted</span>
              </div>
              <div className="rangeControl">
                <input
                  aria-label="Movement sensitivity"
                  type="range"
                  min="10"
                  max="100"
                  value={settings.sensitivity}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      sensitivity: Number(event.target.value),
                    }))
                  }
                />
                <output>{settings.sensitivity}%</output>
              </div>
            </div>
            <div className="settingRow graphicsRow">
              <div>
                <strong>Graphics</strong>
                <span>Adjust view distance for your device</span>
              </div>
              <div className="segmentedControl">
                {(["low", "high"] as const).map((quality) => (
                  <button
                    key={quality}
                    type="button"
                    className={settings.graphics === quality ? "active" : ""}
                    onClick={() =>
                      setSettings((current) => ({
                        ...current,
                        graphics: quality,
                      }))
                    }
                  >
                    {quality === "high" ? "High" : "Low"}
                  </button>
                ))}
              </div>
            </div>
            <div className="settingRow dangerRow">
              <div>
                <strong>Reset progress</strong>
                <span>Erase all local statistics and level progress</span>
              </div>
              {!confirmReset ? (
                <button
                  className="dangerButton"
                  type="button"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset
                </button>
              ) : (
                <div className="confirmButtons">
                  <button type="button" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="confirmDelete"
                    onClick={() => {
                      setStats(DEFAULT_STATS);
                      setConfirmReset(false);
                      setAnnouncement("Progress reset.");
                    }}
                  >
                    Confirm
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (screen === "exit") {
    return (
      <main className="appShell exitShell">
        <div className="exitMotif" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="exitCard">
          <Brand />
          <span className="sectionIndex">SESSION COMPLETE</span>
          <h1>Your path is saved.</h1>
          <p>
            Come back when you are ready to test your memory again. Everything
            stays on this device.
          </p>
          <button className="primaryButton" type="button" onClick={goToMenu}>
            Return to AmazeING
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={`appShell gameShell phase-${phase}`}>
      <div className="srOnly" aria-live="polite">
        {announcement}
      </div>
      <header className="gameHeader">
        <Brand compact />
        <div className="hudStats">
          <StatPill label="Level" value={runLevel.toString().padStart(2, "0")} />
          <StatPill label="Time" value={formatTime(elapsed)} />
          <StatPill label="Attempts" value={attempts} />
        </div>
        <button
          className="pauseButton"
          type="button"
          aria-label="Pause game"
          disabled={phase !== "play"}
          onClick={() => setPhase("paused")}
        >
          <span />
          <span />
        </button>
      </header>

      {maze && (phase === "memory" || phase === "transition") && (
        <section className={`memoryStage theme-${runBiome}`}>
          <div className="memoryCopy">
            <span className="sectionIndex">
              {phase === "transition" ? "MEMORY LOCKED" : "MEMORY PHASE"}
            </span>
            <div className="biomeBadge">
              <span className="worldOrb" aria-hidden="true" />
              <div>
                <small>Entering</small>
                <strong>{activeBiome.name}</strong>
              </div>
            </div>
            <h1>
              {phase === "transition"
                ? "Trust your memory."
                : "Memorize the maze"}
            </h1>
            <p>
              Green is where you begin. Amber is where you need to go. Trace
              the turns—not just the destination.
            </p>
            {phase === "memory" && (
              <button
                className="readyButton"
                type="button"
                onClick={beginTransition}
              >
                I&apos;m ready <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          <div className={`memoryFrame ${phase === "transition" ? "departing" : ""}`}>
            <MemoryMazeCanvas maze={maze} theme={runBiome} />
            <div className="mazeLegend">
              <span>
                <i className="legendDot startDot" /> Entrance
              </span>
              <span>
                <i className="legendDot exitDot" /> Exit
              </span>
              <span>{maze.solutionLength} turn segments</span>
            </div>
          </div>
          <div className="countdown" aria-live="assertive">
            <span>{phase === "memory" ? Math.max(1, Math.ceil(memoryLeft)) : "Go"}</span>
            <small>{phase === "memory" ? "seconds" : "from memory"}</small>
            <i
              style={
                {
                  "--countdown-progress": `${
                    (memoryLeft / memoryDuration) * 360
                  }deg`,
                } as React.CSSProperties
              }
            />
          </div>
          {phase === "transition" && <div className="cinematicShade" />}
        </section>
      )}

      {maze &&
        (phase === "play" || phase === "paused" || phase === "victory") && (
          <section
            className={`playStage theme-${runBiome} ${wallBump ? "wallBump" : ""}`}
          >
            <MazeWorld3D
              character={settings.character}
              facing={facing}
              graphics={settings.graphics}
              maze={maze}
              player={player}
              theme={runBiome}
            />
            <div className="playVignette" aria-hidden="true" />
            <div className="playTopline">
              <span>{activeBiome.name} · Find the amber portal</span>
              <div className="progressPill">
                <span className="progressTrack">
                  <i style={{ width: `${progress}%` }} />
                </span>
                <b>{Math.round(progress)}%</b>
              </div>
            </div>
            <div className="explorerHud">
              <CharacterPortrait
                character={selectedCharacter}
                className="hudCharacterPortrait"
              />
              <span>
                <small>Explorer</small>
                <strong>{selectedCharacter.name}</strong>
              </span>
            </div>
            <div className="runMetrics">
              <span>
                <small>Steps</small>
                <strong>{steps}</strong>
              </span>
              <span>
                <small>Wrong turns</small>
                <strong>{wrongTurns}</strong>
              </span>
              <span className="compassMetric">
                <small>Facing</small>
                <strong>{facing.slice(0, 1).toUpperCase()}</strong>
              </span>
            </div>
            <div className="controlsDock">
              <div className="keyboardHint">
                <span>
                  <kbd>W</kbd>
                </span>
                <span>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd>
                </span>
                <small>Camera-relative movement</small>
              </div>
              <div className="mobileControls">
                <span>Drag or tap to move</span>
                <VirtualJoystick
                  disabled={phase !== "play"}
                  onMove={moveRelative}
                />
              </div>
            </div>
          </section>
        )}

      {phase === "paused" && (
        <div className="modalBackdrop">
          <section className="modalCard pauseModal" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <span className="sectionIndex">RUN PAUSED</span>
            <h2 id="pause-title">Take a breath.</h2>
            <p>The clock is stopped. Your route remains hidden.</p>
            <button className="primaryButton" type="button" onClick={resume}>
              Resume
            </button>
            <button
              className="secondaryButton"
              type="button"
              onClick={() => startGame(difficulty, "retry")}
            >
              Restart maze
            </button>
            <button className="textButton centered" type="button" onClick={goToMenu}>
              Main menu
            </button>
          </section>
        </div>
      )}

      {phase === "victory" && maze && (
        <div className="modalBackdrop victoryBackdrop">
          <section className="modalCard victoryModal" role="dialog" aria-modal="true" aria-labelledby="victory-title">
            <div className="victoryBurst" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <span className="sectionIndex">PATH REMEMBERED</span>
            <h2 id="victory-title">Beautifully done.</h2>
            <div className="stars" aria-label={`${finalStars} out of 3 stars`}>
              {[1, 2, 3].map((star) => (
                <span key={star} className={star <= finalStars ? "earned" : ""}>
                  ★
                </span>
              ))}
            </div>
            <div className="scoreDisplay">
              <span>Score</span>
              <strong>{finalScore}</strong>
              <small>Best {Math.max(stats.bestScore, finalScore)}</small>
            </div>
            <div
              className={`resultFeedback ${isNewBest ? "newBest" : ""}`}
              role="status"
            >
              <strong>
                {isNewBest
                  ? "New personal best"
                  : finalStars === 3
                    ? "Three-star mastery"
                    : `${(finalStars === 1 ? 650 : 850) - finalScore} points to the next star`}
              </strong>
              <span>
                {finalStars === 3
                  ? "Replay the same path to sharpen your time."
                  : "Fewer wrong turns and a quicker route raise your score."}
              </span>
            </div>
            {newUnlock && (
              <div className="unlockReveal">
                <CharacterPortrait
                  character={characterById(newUnlock)}
                  className="unlockPortrait"
                />
                <span>
                  <small>New explorer unlocked</small>
                  <strong>{characterById(newUnlock).name}</strong>
                </span>
              </div>
            )}
            {!newUnlock && upcomingCharacter && (
              <div className="victoryGoal">
                <CharacterPortrait
                  character={upcomingCharacter}
                  className="victoryGoalPortrait"
                />
                <span>
                  <small>Next explorer</small>
                  <strong>{upcomingCharacter.name}</strong>
                </span>
                <b>
                  {levelsUntilUnlock}{" "}
                  {levelsUntilUnlock === 1 ? "level" : "levels"}
                </b>
              </div>
            )}
            <div className="victoryStats">
              <StatPill label="Time" value={formatTime(elapsed)} />
              <StatPill label="Wrong turns" value={wrongTurns} />
              <StatPill label="Steps" value={`${steps} / ${maze.solutionLength}`} />
            </div>
            <div className="victoryActions">
              <button
                className="primaryButton"
                type="button"
                onClick={() => startGame(difficulty, "next")}
              >
                Continue journey <span aria-hidden="true">→</span>
              </button>
              <button
                className="secondaryButton"
                type="button"
                onClick={() => startGame(difficulty, "retry")}
              >
                Replay this maze
              </button>
            </div>
            <button className="textButton centered" type="button" onClick={goToMenu}>
              Main menu
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
