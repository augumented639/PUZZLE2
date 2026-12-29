import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove,
  computeStars,
  findBlocker,
  generatePuzzle,
  getClearArrows,
  isArrowClear,
  isSolvable,
  pickHintArrowId,
  solveBoard,
} from './engine';
import {
  TOTAL_LEVELS,
  buildTitleShowcaseBoard,
  createRandomPracticeLevel,
  getDailyChallenge,
  getLevel,
} from './levels';
import { getDefaultProgress, recordCampaignWin, recordDailyWin, recordLoss } from './storage';
import type { PuzzleBoard } from './types';

test('collision detection works in all four directions', () => {
  const board: PuzzleBoard = {
    rows: 4,
    cols: 4,
    walls: [{ id: 'w0', row: 0, col: 2 }],
    arrows: [
      { id: 'u-clear', dir: 'up', cells: [{ row: 1, col: 0 }], length: 1 },
      { id: 'u-wall', dir: 'up', cells: [{ row: 2, col: 2 }], length: 1 },
      { id: 'r-block', dir: 'right', cells: [{ row: 2, col: 0 }], length: 1 },
      { id: 'd-clear', dir: 'down', cells: [{ row: 3, col: 3 }], length: 1 },
      { id: 'l-block', dir: 'left', cells: [{ row: 2, col: 3 }], length: 1 },
    ],
  };

  assert.equal(isArrowClear(board, 'u-clear'), true);
  assert.equal(isArrowClear(board, 'd-clear'), true);

  assert.equal(findBlocker(board, 'u-wall')?.type, 'wall');
  assert.equal(findBlocker(board, 'u-wall')?.id, 'w0');

  assert.equal(findBlocker(board, 'r-block')?.type, 'arrow');
  assert.equal(findBlocker(board, 'r-block')?.id, 'u-wall');

  assert.equal(findBlocker(board, 'l-block')?.type, 'arrow');
  assert.equal(findBlocker(board, 'l-block')?.id, 'u-wall');
});

test('multi-cell arrow uses leading head cell for ray exit check', () => {
  const board: PuzzleBoard = {
    rows: 4,
    cols: 4,
    walls: [],
    arrows: [
      {
        id: 'long-r',
        dir: 'right',
        cells: [
          { row: 1, col: 1 },
          { row: 1, col: 2 },
        ],
        length: 2,
      },
      { id: 'blocker', dir: 'down', cells: [{ row: 1, col: 3 }], length: 1 },
    ],
  };

  assert.equal(isArrowClear(board, 'long-r'), false);
  assert.equal(findBlocker(board, 'long-r')?.id, 'blocker');

  const after = applyMove(board, 'blocker');
  assert.equal(after.success, true);
  assert.equal(isArrowClear(after.nextBoard, 'long-r'), true);
  const done = applyMove(after.nextBoard, 'long-r');
  assert.equal(done.success, true);
  assert.equal(done.cleared, true);
});

test('title showcase board is solvable', () => {
  const showcase = buildTitleShowcaseBoard();
  assert.equal(isSolvable(showcase), true);
  assert.ok(getClearArrows(showcase).length >= 2);
});

test('all 120 campaign levels are guaranteed solvable', () => {
  assert.ok(TOTAL_LEVELS >= 100);
  for (let id = 1; id <= TOTAL_LEVELS; id++) {
    const level = getLevel(id);
    assert.ok(level.board.arrows.length >= 4, `Level ${id} should have arrows`);
    const order = solveBoard(level.board);
    assert.ok(order !== null, `Level ${id} (${level.difficulty}) must be solvable`);
    assert.equal(order.length, level.board.arrows.length, `Level ${id} solution length mismatch`);

    // Actually execute the full solution step-by-step
    let current = level.board;
    for (const arrowId of order) {
      const res = applyMove(current, arrowId);
      assert.equal(res.success, true, `Move ${arrowId} failed in level ${id}`);
      current = res.nextBoard;
    }
    assert.equal(current.arrows.length, 0, `Level ${id} should end empty`);
  }
});

test('30 consecutive daily challenges are unique and solvable', () => {
  const seenSeeds = new Set<number>();
  for (let day = 1; day <= 30; day++) {
    const dateKey = `2026-12-${String(day).padStart(2, '0')}`;
    const daily = getDailyChallenge(dateKey);
    assert.equal(isSolvable(daily.board), true, `Daily ${dateKey} must be solvable`);
    assert.equal(seenSeeds.has(daily.seed), false, `Daily ${dateKey} should have unique seed`);
    seenSeeds.add(daily.seed);
  }
});

test('randomized puzzle generator produces solvable boards across all difficulties', () => {
  const diffs = ['easy', 'medium', 'hard', 'expert'] as const;
  for (const diff of diffs) {
    for (let i = 0; i < 12; i++) {
      const lvl = createRandomPracticeLevel(diff, 9000 + i * 137 + diff.length * 31);
      assert.equal(isSolvable(lvl.board), true, `Random ${diff} #${i} must be solvable`);
      const hint = pickHintArrowId(lvl.board);
      assert.ok(hint !== null, `Random ${diff} #${i} must provide a valid hint`);
      assert.equal(isArrowClear(lvl.board, hint), true, `Hint arrow must be clear`);
    }
  }
});

test('impossible deadlocked board is accurately detected as unsolvable', () => {
  const cycle: PuzzleBoard = {
    rows: 2,
    cols: 2,
    walls: [],
    arrows: [
      { id: 'a', dir: 'right', cells: [{ row: 0, col: 0 }], length: 1 },
      { id: 'b', dir: 'down', cells: [{ row: 0, col: 1 }], length: 1 },
      { id: 'c', dir: 'left', cells: [{ row: 1, col: 1 }], length: 1 },
      { id: 'd', dir: 'up', cells: [{ row: 1, col: 0 }], length: 1 },
    ],
  };
  assert.equal(isSolvable(cycle), false);
  assert.equal(getClearArrows(cycle).length, 0);
  assert.equal(pickHintArrowId(cycle), null);
});

test('star rating rewards clean fast clears', () => {
  assert.equal(computeStars({ mistakes: 0, hintsUsed: 0, timeSec: 20, parTimeSec: 30 }), 3);
  assert.equal(computeStars({ mistakes: 1, hintsUsed: 0, timeSec: 20, parTimeSec: 30 }), 2);
  assert.equal(computeStars({ mistakes: 0, hintsUsed: 1, timeSec: 20, parTimeSec: 30 }), 2);
  assert.equal(computeStars({ mistakes: 0, hintsUsed: 0, timeSec: 90, parTimeSec: 30 }), 2);
  assert.equal(computeStars({ mistakes: 2, hintsUsed: 1, timeSec: 50, parTimeSec: 30 }), 1);
});

test('progress tracking unlocks next level, updates stars, and tracks streaks', () => {
  let p = getDefaultProgress();
  const win1 = recordCampaignWin(p, {
    levelId: 1,
    stars: 2,
    timeSec: 35,
    moves: 6,
    arrowsCleared: 6,
    totalLevels: TOTAL_LEVELS,
  });
  p = win1.next;
  assert.equal(win1.isNewBest, true);
  assert.equal(p.highestUnlockedLevel, 2);
  assert.equal(p.currentStreak, 1);
  assert.equal(p.bestStreak, 1);

  const win1Better = recordCampaignWin(p, {
    levelId: 1,
    stars: 3,
    timeSec: 18,
    moves: 6,
    arrowsCleared: 6,
    totalLevels: TOTAL_LEVELS,
  });
  p = win1Better.next;
  assert.equal(p.levels[1].stars, 3);
  assert.equal(p.levels[1].bestTimeSec, 18);
  assert.equal(p.currentStreak, 2);

  p = recordLoss(p);
  assert.equal(p.currentStreak, 0);
  assert.equal(p.bestStreak, 2);

  p = recordDailyWin(p, { dateKey: '2026-12-28', arrowsCleared: 20 });
  assert.equal(p.dailyStreak, 1);
  p = recordDailyWin(p, { dateKey: '2026-12-29', arrowsCleared: 20 });
  assert.equal(p.dailyStreak, 2);
});
