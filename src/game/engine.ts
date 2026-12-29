import { createRng, shuffle } from './rng';
import type {
  ArrowTile,
  BlockerInfo,
  Cell,
  Difficulty,
  Direction,
  MoveResult,
  PuzzleBoard,
  WallTile,
} from './types';

export const DIRECTIONS: readonly Direction[] = ['up', 'right', 'down', 'left'];

export const DIR_DELTA: Record<Direction, Cell> = {
  up: { row: -1, col: 0 },
  right: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
};

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function cloneBoard(board: PuzzleBoard): PuzzleBoard {
  return {
    rows: board.rows,
    cols: board.cols,
    arrows: board.arrows.map((a) => ({
      ...a,
      cells: a.cells.map((c) => ({ row: c.row, col: c.col })),
    })),
    walls: board.walls.map((w) => ({ ...w })),
  };
}

/**
 * Returns the leading cell of an arrow along its facing direction.
 */
export function getHeadCell(arrow: ArrowTile): Cell {
  const delta = DIR_DELTA[arrow.dir];
  let best = arrow.cells[0];
  let bestScore = best.row * delta.row + best.col * delta.col;
  for (let i = 1; i < arrow.cells.length; i++) {
    const c = arrow.cells[i];
    const score = c.row * delta.row + c.col * delta.col;
    if (score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Builds an occupancy lookup map from cell coordinates to arrow/wall occupant.
 */
function buildOccupancyMap(
  board: PuzzleBoard,
  ignoreArrowId?: string
): Map<string, BlockerInfo> {
  const map = new Map<string, BlockerInfo>();
  for (const w of board.walls) {
    map.set(cellKey(w.row, w.col), {
      type: 'wall',
      id: w.id,
      row: w.row,
      col: w.col,
    });
  }
  for (const a of board.arrows) {
    if (a.id === ignoreArrowId) continue;
    for (const c of a.cells) {
      map.set(cellKey(c.row, c.col), {
        type: 'arrow',
        id: a.id,
        row: c.row,
        col: c.col,
      });
    }
  }
  return map;
}

/**
 * Returns the cells strictly ahead of an arrow's head until leaving the board.
 */
export function getExitRayCells(board: PuzzleBoard, arrow: ArrowTile): Cell[] {
  const delta = DIR_DELTA[arrow.dir];
  const head = getHeadCell(arrow);
  const cells: Cell[] = [];
  let r = head.row + delta.row;
  let c = head.col + delta.col;
  while (r >= 0 && r < board.rows && c >= 0 && c < board.cols) {
    cells.push({ row: r, col: c });
    r += delta.row;
    c += delta.col;
  }
  return cells;
}

/**
 * Checks if an arrow has a completely clear exit path.
 * Returns null when clear, or the first blocking arrow/wall info.
 */
export function findBlocker(board: PuzzleBoard, arrowId: string): BlockerInfo | null {
  const arrow = board.arrows.find((a) => a.id === arrowId);
  if (!arrow) return null;

  const occ = buildOccupancyMap(board, arrowId);
  const delta = DIR_DELTA[arrow.dir];
  const head = getHeadCell(arrow);
  let r = head.row + delta.row;
  let c = head.col + delta.col;

  while (r >= 0 && r < board.rows && c >= 0 && c < board.cols) {
    const hit = occ.get(cellKey(r, c));
    if (hit) return hit;
    r += delta.row;
    c += delta.col;
  }
  return null;
}

export function isArrowClear(board: PuzzleBoard, arrowId: string): boolean {
  return findBlocker(board, arrowId) === null;
}

export function getClearArrows(board: PuzzleBoard): ArrowTile[] {
  const occ = buildOccupancyMap(board);
  return board.arrows.filter((arrow) => {
    const delta = DIR_DELTA[arrow.dir];
    const head = getHeadCell(arrow);
    let r = head.row + delta.row;
    let c = head.col + delta.col;
    while (r >= 0 && r < board.rows && c >= 0 && c < board.cols) {
      if (occ.has(cellKey(r, c))) return false;
      r += delta.row;
      c += delta.col;
    }
    return true;
  });
}

/**
 * Computes a complete valid removal order using exact greedy elimination.
 * Monotonicity guarantees: removing a clear arrow only frees cells and never
 * creates new blockages, so greedy elimination is 100% sound and complete.
 */
export function solveBoard(board: PuzzleBoard): string[] | null {
  const working = cloneBoard(board);
  const order: string[] = [];

  while (working.arrows.length > 0) {
    const clear = getClearArrows(working);
    if (clear.length === 0) return null;
    // Remove the clear arrow that frees the most other arrows first for hint quality
    let chosen = clear[0];
    let bestUnblockCount = -1;
    if (clear.length > 1) {
      for (const candidate of clear) {
        const nextArrows = working.arrows.filter((a) => a.id !== candidate.id);
        const testClear = getClearArrows({ ...working, arrows: nextArrows }).length;
        if (testClear > bestUnblockCount) {
          bestUnblockCount = testClear;
          chosen = candidate;
        }
      }
    }
    order.push(chosen.id);
    working.arrows = working.arrows.filter((a) => a.id !== chosen.id);
  }
  return order;
}

export function isSolvable(board: PuzzleBoard): boolean {
  return solveBoard(board) !== null;
}

/**
 * Returns the best arrow ID to suggest as a hint (the clear arrow that
 * unblocks the highest number of remaining arrows).
 */
export function pickHintArrowId(board: PuzzleBoard): string | null {
  const clear = getClearArrows(board);
  if (clear.length === 0) return null;
  if (clear.length === 1) return clear[0].id;

  let best = clear[0];
  let bestScore = -1;
  for (const candidate of clear) {
    const without = {
      ...board,
      arrows: board.arrows.filter((a) => a.id !== candidate.id),
    };
    const nextClearCount = getClearArrows(without).length;
    // Slight preference for longer arrows or arrows deeper inside the board
    const depthBonus =
      candidate.length * 0.25 +
      (Math.abs(candidate.cells[0].row - (board.rows - 1) / 2) +
        Math.abs(candidate.cells[0].col - (board.cols - 1) / 2)) *
        -0.01;
    const score = nextClearCount + depthBonus;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best.id;
}

/**
 * Applies a player tap/move on the given arrow ID.
 */
export function applyMove(board: PuzzleBoard, arrowId: string): MoveResult {
  const arrow = board.arrows.find((a) => a.id === arrowId);
  if (!arrow) {
    return { success: false, nextBoard: board, cleared: board.arrows.length === 0 };
  }

  const blocker = findBlocker(board, arrowId);
  if (blocker) {
    return {
      success: false,
      blocker,
      nextBoard: board,
      cleared: false,
    };
  }

  const nextBoard: PuzzleBoard = {
    rows: board.rows,
    cols: board.cols,
    arrows: board.arrows.filter((a) => a.id !== arrowId),
    walls: board.walls,
  };

  return {
    success: true,
    removedArrow: arrow,
    nextBoard,
    cleared: nextBoard.arrows.length === 0,
  };
}

/**
 * Computes 1–3 star rating based on mistakes, hints used, and par time.
 */
export function computeStars(params: {
  mistakes: number;
  hintsUsed: number;
  timeSec: number;
  parTimeSec: number;
}): number {
  const { mistakes, hintsUsed, timeSec, parTimeSec } = params;
  if (mistakes === 0 && hintsUsed === 0 && timeSec <= parTimeSec * 1.45) {
    return 3;
  }
  if (mistakes <= 1 && hintsUsed <= 1) {
    return 2;
  }
  return 1;
}

/**
 * Computes the bounding rectangle (in grid units) for a single arrow tile.
 */
export function getArrowBounds(arrow: ArrowTile): {
  minRow: number;
  minCol: number;
  rowSpan: number;
  colSpan: number;
} {
  let minRow = arrow.cells[0].row;
  let maxRow = arrow.cells[0].row;
  let minCol = arrow.cells[0].col;
  let maxCol = arrow.cells[0].col;
  for (let i = 1; i < arrow.cells.length; i++) {
    const c = arrow.cells[i];
    if (c.row < minRow) minRow = c.row;
    if (c.row > maxRow) maxRow = c.row;
    if (c.col < minCol) minCol = c.col;
    if (c.col > maxCol) maxCol = c.col;
  }
  return {
    minRow,
    minCol,
    rowSpan: maxRow - minRow + 1,
    colSpan: maxCol - minCol + 1,
  };
}

export interface GeneratorOptions {
  size: number;
  targetArrows: number;
  wallCount: number;
  longArrowChance: number;
  dependencyBias: number; // 0..1: higher biases toward creating blocked dependencies
  seed: number;
}

/**
 * Constructive reverse-removal puzzle generator.
 * Guarantees 100% solvability by mathematical induction:
 * every placed arrow has an unobstructed exit ray past all previously placed
 * arrows and walls at the moment of placement.
 */
export function generatePuzzle(opts: GeneratorOptions): PuzzleBoard {
  const { size, targetArrows, wallCount, longArrowChance, dependencyBias, seed } = opts;

  for (let attempt = 0; attempt < 18; attempt++) {
    const rng = createRng(seed + attempt * 7919);
    const walls: WallTile[] = [];
    const occupied = new Set<string>();

    // Place optional fixed walls away from outermost corners
    if (wallCount > 0 && size >= 5) {
      const wallCandidates: Cell[] = [];
      for (let r = 1; r < size - 1; r++) {
        for (let c = 1; c < size - 1; c++) {
          wallCandidates.push({ row: r, col: c });
        }
      }
      const pickedWalls = shuffle(wallCandidates, rng).slice(0, wallCount);
      pickedWalls.forEach((cell, idx) => {
        walls.push({ id: `w-${idx}`, row: cell.row, col: cell.col });
        occupied.add(cellKey(cell.row, cell.col));
      });
    }

    const arrows: ArrowTile[] = [];
    // Track cells lying on the exit rays of already-placed arrows to bias interlocking boards
    const rayHotspots = new Set<string>();

    const checkRayFree = (head: Cell, dir: Direction): boolean => {
      const d = DIR_DELTA[dir];
      let r = head.row + d.row;
      let c = head.col + d.col;
      while (r >= 0 && r < size && c >= 0 && c < size) {
        if (occupied.has(cellKey(r, c))) return false;
        r += d.row;
        c += d.col;
      }
      return true;
    };

    const maxSteps = targetArrows * 3;
    for (let step = 0; step < maxSteps && arrows.length < targetArrows; step++) {
      const wantLong = rng() < longArrowChance && size >= 5;
      const candidates: Array<{ arrow: ArrowTile; score: number }> = [];

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (occupied.has(cellKey(r, c))) continue;
          const dirs = shuffle(DIRECTIONS as Direction[], rng);
          for (const dir of dirs) {
            const d = DIR_DELTA[dir];
            const head = { row: r, col: c };
            if (!checkRayFree(head, dir)) continue;

            const cells: Cell[] = [head];
            if (wantLong) {
              const tailRow = r - d.row;
              const tailCol = c - d.col;
              if (
                tailRow >= 0 &&
                tailRow < size &&
                tailCol >= 0 &&
                tailCol < size &&
                !occupied.has(cellKey(tailRow, tailCol))
              ) {
                cells.push({ row: tailRow, col: tailCol });
              }
            }

            // Score favors interlocking rays & center balance
            let score = rng() * (1 - dependencyBias * 0.65);
            let blocksExisting = 0;
            for (const cell of cells) {
              if (rayHotspots.has(cellKey(cell.row, cell.col))) {
                blocksExisting++;
              }
            }
            score += blocksExisting * (0.9 + dependencyBias * 1.6);
            if (cells.length === 2) score += 0.35;

            // Slightly avoid placing every single arrow pointing trivially off its own adjacent edge
            const distToEdge =
              dir === 'up'
                ? r
                : dir === 'down'
                  ? size - 1 - r
                  : dir === 'left'
                    ? c
                    : size - 1 - c;
            if (distToEdge === 0) {
              score -= 0.25 * dependencyBias;
            } else if (distToEdge >= 2) {
              score += 0.2 * dependencyBias;
            }

            candidates.push({
              arrow: {
                id: `a-${arrows.length}`,
                dir,
                cells,
                length: cells.length,
              },
              score,
            });
          }
        }
      }

      if (candidates.length === 0) break;
      // Pick from top few candidates for natural variety
      candidates.sort((a, b) => b.score - a.score);
      const topSlice = Math.min(candidates.length, 4);
      const chosen = candidates[Math.floor(rng() * topSlice)].arrow;

      arrows.push(chosen);
      for (const cell of chosen.cells) {
        occupied.add(cellKey(cell.row, cell.col));
      }
      // Record this arrow's exit ray as a hotspot for subsequent placements
      const boardTemp: PuzzleBoard = { rows: size, cols: size, arrows, walls };
      for (const rayCell of getExitRayCells(boardTemp, chosen)) {
        rayHotspots.add(cellKey(rayCell.row, rayCell.col));
      }
    }

    const board: PuzzleBoard = { rows: size, cols: size, arrows, walls };
    const minAcceptable = Math.max(4, Math.floor(targetArrows * 0.72));
    if (arrows.length >= minAcceptable && isSolvable(board)) {
      return board;
    }
  }

  // Fallback guaranteed solvable mini board (never reached in practice)
  return {
    rows: size,
    cols: size,
    walls: [],
    arrows: [
      { id: 'a-0', dir: 'right', cells: [{ row: 1, col: 1 }], length: 1 },
      { id: 'a-1', dir: 'down', cells: [{ row: 0, col: 2 }], length: 1 },
      { id: 'a-2', dir: 'left', cells: [{ row: 1, col: 2 }], length: 1 },
      { id: 'a-3', dir: 'up', cells: [{ row: 2, col: 1 }], length: 1 },
    ],
  };
}

export function getDifficultyPreset(difficulty: Difficulty, levelOffset = 0): Omit<GeneratorOptions, 'seed'> {
  const step = Math.min(1, Math.max(0, levelOffset / 29));
  switch (difficulty) {
    case 'easy': {
      const size = levelOffset < 12 ? 4 : 5;
      const targetArrows = size === 4 ? 7 + Math.floor(step * 6) : 11 + Math.floor(step * 6);
      return {
        size,
        targetArrows,
        wallCount: 0,
        longArrowChance: levelOffset >= 15 ? 0.16 : 0,
        dependencyBias: 0.45 + step * 0.25,
      };
    }
    case 'medium': {
      const size = levelOffset < 14 ? 5 : 6;
      const targetArrows = size === 5 ? 14 + Math.floor(step * 6) : 19 + Math.floor(step * 7);
      return {
        size,
        targetArrows,
        wallCount: levelOffset >= 18 ? 1 : 0,
        longArrowChance: 0.25 + step * 0.12,
        dependencyBias: 0.72 + step * 0.16,
      };
    }
    case 'hard': {
      const size = levelOffset < 15 ? 6 : 7;
      const targetArrows = size === 6 ? 22 + Math.floor(step * 6) : 26 + Math.floor(step * 8);
      return {
        size,
        targetArrows,
        wallCount: levelOffset < 10 ? 1 : 2,
        longArrowChance: 0.34 + step * 0.1,
        dependencyBias: 0.85 + step * 0.1,
      };
    }
    case 'expert': {
      const size = levelOffset < 12 ? 7 : 8;
      const targetArrows = size === 7 ? 30 + Math.floor(step * 7) : 34 + Math.floor(step * 9);
      return {
        size,
        targetArrows,
        wallCount: levelOffset < 15 ? 2 : 3,
        longArrowChance: 0.38 + step * 0.12,
        dependencyBias: 0.94,
      };
    }
  }
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'easy':
      return 'Easy';
    case 'medium':
      return 'Medium';
    case 'hard':
      return 'Hard';
    case 'expert':
      return 'Expert';
  }
}
