(function (global) {
  'use strict';

  var TOTAL_LEVELS = 120;
  var DIRS = ['up', 'right', 'down', 'left'];
  var DELTA = {
    up: { row: -1, col: 0 },
    right: { row: 0, col: 1 },
    down: { row: 1, col: 0 },
    left: { row: 0, col: -1 },
  };

  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function key(r, c) {
    return r + ',' + c;
  }

  function getHead(arrow) {
    var d = DELTA[arrow.dir];
    var best = arrow.cells[0];
    var score = best.row * d.row + best.col * d.col;
    for (var i = 1; i < arrow.cells.length; i++) {
      var c = arrow.cells[i];
      var sc = c.row * d.row + c.col * d.col;
      if (sc > score) {
        best = c;
        score = sc;
      }
    }
    return best;
  }

  function findBlocker(board, arrowId) {
    var arrow = board.arrows.find(function (a) { return a.id === arrowId; });
    if (!arrow) return null;
    var occ = {};
    board.walls.forEach(function (w) { occ[key(w.row, w.col)] = { type: 'wall', id: w.id }; });
    board.arrows.forEach(function (a) {
      if (a.id === arrowId) return;
      a.cells.forEach(function (c) { occ[key(c.row, c.col)] = { type: 'arrow', id: a.id }; });
    });
    var d = DELTA[arrow.dir];
    var head = getHead(arrow);
    var r = head.row + d.row;
    var c = head.col + d.col;
    while (r >= 0 && r < board.rows && c >= 0 && c < board.cols) {
      if (occ[key(r, c)]) return occ[key(r, c)];
      r += d.row;
      c += d.col;
    }
    return null;
  }

  function getClearArrows(board) {
    return board.arrows.filter(function (a) { return !findBlocker(board, a.id); });
  }

  function generatePuzzle(opts) {
    var size = opts.size;
    var rng = createRng(opts.seed);
    var walls = [];
    var occ = {};

    if (opts.wallCount > 0 && size >= 5) {
      var cands = [];
      for (var r = 1; r < size - 1; r++) {
        for (var c = 1; c < size - 1; c++) cands.push({ row: r, col: c });
      }
      shuffle(cands, rng).slice(0, opts.wallCount).forEach(function (cell, i) {
        walls.push({ id: 'w-' + i, row: cell.row, col: cell.col });
        occ[key(cell.row, cell.col)] = true;
      });
    }

    var arrows = [];
    var hotspots = {};

    function rayFree(head, dir) {
      var d = DELTA[dir];
      var r = head.row + d.row;
      var c = head.col + d.col;
      while (r >= 0 && r < size && c >= 0 && c < size) {
        if (occ[key(r, c)]) return false;
        r += d.row;
        c += d.col;
      }
      return true;
    }

    for (var step = 0; step < opts.targetArrows * 3 && arrows.length < opts.targetArrows; step++) {
      var wantLong = rng() < opts.longArrowChance && size >= 5;
      var candidates = [];
      for (var r2 = 0; r2 < size; r2++) {
        for (var c2 = 0; c2 < size; c2++) {
          if (occ[key(r2, c2)]) continue;
          shuffle(DIRS, rng).forEach(function (dir) {
            if (!rayFree({ row: r2, col: c2 }, dir)) return;
            var d = DELTA[dir];
            var cells = [{ row: r2, col: c2 }];
            if (wantLong) {
              var tr = r2 - d.row;
              var tc = c2 - d.col;
              if (tr >= 0 && tr < size && tc >= 0 && tc < size && !occ[key(tr, tc)]) {
                cells.push({ row: tr, col: tc });
              }
            }
            var score = rng() * (1 - opts.bias * 0.6);
            cells.forEach(function (cell) {
              if (hotspots[key(cell.row, cell.col)]) score += 1.4 * opts.bias + 0.6;
            });
            candidates.push({ arrow: { id: 'a-' + arrows.length, dir: dir, cells: cells, length: cells.length }, score: score });
          });
        }
      }
      if (!candidates.length) break;
      candidates.sort(function (a, b) { return b.score - a.score; });
      var chosen = candidates[Math.floor(rng() * Math.min(4, candidates.length))].arrow;
      arrows.push(chosen);
      chosen.cells.forEach(function (cell) { occ[key(cell.row, cell.col)] = true; });
      var h = getHead(chosen);
      var dd = DELTA[chosen.dir];
      var rr = h.row + dd.row;
      var cc = h.col + dd.col;
      while (rr >= 0 && rr < size && cc >= 0 && cc < size) {
        hotspots[key(rr, cc)] = true;
        rr += dd.row;
        cc += dd.col;
      }
    }

    return { rows: size, cols: size, arrows: arrows, walls: walls };
  }

  function difficultyFor(id) {
    if (id <= 30) return 'easy';
    if (id <= 60) return 'medium';
    if (id <= 90) return 'hard';
    return 'expert';
  }

  function getLevel(id) {
    var clamped = Math.max(1, Math.min(TOTAL_LEVELS, id));
    var diff = difficultyFor(clamped);
    var offset = (clamped - 1) % 30;
    var opts = {
      easy: { size: offset < 12 ? 4 : 5, targetArrows: 7 + Math.floor(offset / 3), wallCount: 0, longArrowChance: offset >= 15 ? 0.16 : 0, bias: 0.5 },
      medium: { size: offset < 14 ? 5 : 6, targetArrows: 14 + Math.floor(offset / 3), wallCount: offset >= 18 ? 1 : 0, longArrowChance: 0.28, bias: 0.78 },
      hard: { size: offset < 15 ? 6 : 7, targetArrows: 21 + Math.floor(offset / 3), wallCount: offset < 10 ? 1 : 2, longArrowChance: 0.34, bias: 0.88 },
      expert: { size: offset < 12 ? 7 : 8, targetArrows: 29 + Math.floor(offset / 3), wallCount: offset < 15 ? 2 : 3, longArrowChance: 0.38, bias: 0.94 },
    }[diff];
    opts.seed = hashString('arrow-escape-campaign-v1-' + diff + '-' + clamped);
    var board = generatePuzzle(opts);
    return {
      id: clamped,
      title: 'Level ' + clamped,
      difficulty: diff,
      size: opts.size,
      parTimeSec: Math.max(20, Math.round(board.arrows.length * 3 + 8)),
      maxMistakes: 3,
      board: board,
    };
  }

  function getDailyChallenge(dateStr) {
    var seed = hashString('arrow-escape-daily-v1-' + dateStr);
    var board = generatePuzzle({ size: 6, targetArrows: 22, wallCount: 2, longArrowChance: 0.32, bias: 0.86, seed: seed });
    return {
      id: 0,
      title: 'Daily · ' + dateStr,
      difficulty: 'medium',
      size: 6,
      parTimeSec: Math.max(45, Math.round(board.arrows.length * 3 + 12)),
      maxMistakes: 3,
      board: board,
      isDaily: true,
      dailyDate: dateStr,
    };
  }

  function cloneBoard(b) {
    return {
      rows: b.rows,
      cols: b.cols,
      walls: b.walls.map(function (w) { return Object.assign({}, w); }),
      arrows: b.arrows.map(function (a) {
        return Object.assign({}, a, { cells: a.cells.map(function (c) { return { row: c.row, col: c.col }; }) });
      }),
    };
  }

  global.ArrowLevels = {
    TOTAL_LEVELS: TOTAL_LEVELS,
    difficultyFor: difficultyFor,
    getLevel: getLevel,
    getDailyChallenge: getDailyChallenge,
    findBlocker: findBlocker,
    getClearArrows: getClearArrows,
    cloneBoard: cloneBoard,
  };
})(window);
