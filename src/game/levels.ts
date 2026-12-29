import { generatePuzzle, getDifficultyPreset } from './engine';
import { getTodayKey, hashString } from './rng';
import type { Difficulty, LevelDefinition } from './types';

export const TOTAL_LEVELS = 120;
export const LEVELS_PER_DIFFICULTY = 30;

export function getDifficultyForLevel(levelId: number): Difficulty {
  if (levelId <= 30) return 'easy';
  if (levelId <= 60) return 'medium';
  if (levelId <= 90) return 'hard';
  return 'expert';
}

const levelCache = new Map<number, LevelDefinition>();

/**
 * Handcrafted starter board for Level 1 so the player grasps the rule in 2 seconds.
 */
function buildTutorialLevel1(): LevelDefinition {
  const board = {
    rows: 4,
    cols: 4,
    walls: [],
    arrows: [
      { id: 't-0', dir: 'up' as const, cells: [{ row: 0, col: 1 }], length: 1 },
      { id: 't-1', dir: 'right' as const, cells: [{ row: 1, col: 2 }], length: 1 },
      { id: 't-2', dir: 'up' as const, cells: [{ row: 2, col: 1 }], length: 1 },
      { id: 't-3', dir: 'right' as const, cells: [{ row: 1, col: 0 }], length: 1 },
      { id: 't-4', dir: 'down' as const, cells: [{ row: 2, col: 2 }], length: 1 },
      { id: 't-5', dir: 'left' as const, cells: [{ row: 3, col: 1 }], length: 1 },
    ],
  };

  return {
    id: 1,
    title: 'Level 1',
    difficulty: 'easy',
    size: 4,
    parMoves: board.arrows.length,
    parTimeSec: 25,
    maxMistakes: 3,
    seed: 1001,
    board,
  };
}

/**
 * Handcrafted showcase mini-board displayed interactively on the Title Screen.
 */
export function buildTitleShowcaseBoard() {
  return {
    rows: 4,
    cols: 4,
    walls: [],
    arrows: [
      { id: 's-0', dir: 'up' as const, cells: [{ row: 0, col: 1 }], length: 1 },
      { id: 's-1', dir: 'right' as const, cells: [{ row: 0, col: 2 }, { row: 0, col: 3 }], length: 2 },
      { id: 's-2', dir: 'right' as const, cells: [{ row: 1, col: 2 }], length: 1 },
      { id: 's-3', dir: 'up' as const, cells: [{ row: 2, col: 1 }], length: 1 },
      { id: 's-4', dir: 'left' as const, cells: [{ row: 2, col: 0 }], length: 1 },
      { id: 's-5', dir: 'down' as const, cells: [{ row: 2, col: 2 }, { row: 3, col: 2 }], length: 2 },
      { id: 's-6', dir: 'left' as const, cells: [{ row: 3, col: 0 }], length: 1 },
      { id: 's-7', dir: 'right' as const, cells: [{ row: 1, col: 0 }], length: 1 },
      { id: 's-8', dir: 'down' as const, cells: [{ row: 3, col: 3 }], length: 1 },
    ],
  };
}

/**
 * Returns a deterministic, verified-solvable campaign level (1..120).
 */
export function getLevel(levelId: number): LevelDefinition {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelId)));
  const cached = levelCache.get(clamped);
  if (cached) return cached;

  if (clamped === 1) {
    const lvl = buildTutorialLevel1();
    levelCache.set(1, lvl);
    return lvl;
  }

  const difficulty = getDifficultyForLevel(clamped);
  const offset = (clamped - 1) % LEVELS_PER_DIFFICULTY;
  const preset = getDifficultyPreset(difficulty, offset);
  const seed = hashString(`arrow-escape-campaign-v1-${difficulty}-${clamped}`);
  const board = generatePuzzle({
    ...preset,
    seed,
  });

  const parTimePerArrow =
    difficulty === 'easy' ? 3.2 : difficulty === 'medium' ? 3.0 : difficulty === 'hard' ? 2.8 : 2.6;

  const def: LevelDefinition = {
    id: clamped,
    title: `Level ${clamped}`,
    difficulty,
    size: preset.size,
    parMoves: board.arrows.length,
    parTimeSec: Math.max(20, Math.round(board.arrows.length * parTimePerArrow + 8)),
    maxMistakes: 3,
    seed,
    board,
  };

  levelCache.set(clamped, def);
  return def;
}

/**
 * Generates a unique, deterministic daily challenge puzzle for the given YYYY-MM-DD date.
 */
export function getDailyChallenge(dateKey: string = getTodayKey()): LevelDefinition {
  const seed = hashString(`arrow-escape-daily-v1-${dateKey}`);
  const dayNum = seed % 4;
  const difficulty: Difficulty =
    dayNum === 0 ? 'medium' : dayNum === 1 ? 'hard' : dayNum === 2 ? 'medium' : 'hard';
  const preset = getDifficultyPreset(difficulty, 18);
  const board = generatePuzzle({
    ...preset,
    size: 6,
    targetArrows: 24,
    wallCount: 2,
    longArrowChance: 0.34,
    dependencyBias: 0.88,
    seed,
  });

  return {
    id: 0,
    title: `Daily · ${dateKey}`,
    difficulty,
    size: 6,
    parMoves: board.arrows.length,
    parTimeSec: Math.max(45, Math.round(board.arrows.length * 3.0 + 12)),
    maxMistakes: 3,
    seed,
    board,
    isDaily: true,
    dailyDate: dateKey,
  };
}

/**
 * Generates a fresh randomized practice puzzle of the chosen difficulty.
 */
export function createRandomPracticeLevel(
  difficulty: Difficulty,
  seed: number = Date.now()
): LevelDefinition {
  const preset = getDifficultyPreset(difficulty, 14);
  const board = generatePuzzle({ ...preset, seed });
  return {
    id: -1,
    title: `Free Play · ${difficulty[0].toUpperCase()}${difficulty.slice(1)}`,
    difficulty,
    size: preset.size,
    parMoves: board.arrows.length,
    parTimeSec: Math.max(25, Math.round(board.arrows.length * 3.0 + 10)),
    maxMistakes: 3,
    seed,
    board,
  };
}
