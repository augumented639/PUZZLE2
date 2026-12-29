(function () {
  'use strict';

  var Storage = window.ArrowStorage;
  var Sound = window.ArrowSound;
  var Levels = window.ArrowLevels;

  var appEl = document.getElementById('app');
  var settings = Storage.loadSettings();
  var progress = Storage.loadProgress();

  var state = {
    screen: 'title',
    levelTab: 'easy',
    mode: 'campaign',
    level: null,
    board: null,
    history: [],
    moves: 0,
    mistakes: 0,
    hints: 0,
    timeSec: 0,
    combo: 0,
    paused: false,
    victory: false,
    gameover: false,
    hintId: null,
    feedback: '',
    warn: false,
    modal: null,
    timerId: null,
  };

  var GLYPH = { up: '↑', right: '→', down: '↓', left: '←' };

  function applyTheme() {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    Storage.saveSettings(settings);
    Sound.setSound(settings.soundEnabled);
    Sound.setMusic(settings.musicEnabled);
  }

  function formatTime(s) {
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(function () {
      if (state.screen === 'playing' && !state.paused && !state.victory && !state.gameover) {
        state.timeSec++;
        var tEl = document.getElementById('hud-time');
        if (tEl) tEl.textContent = formatTime(state.timeSec);
      }
    }, 1000);
  }

  function startLevel(lvl, mode) {
    state.mode = mode;
    state.level = lvl;
    state.board = Levels.cloneBoard(lvl.board);
    state.history = [];
    state.moves = 0;
    state.mistakes = 0;
    state.hints = 0;
    state.timeSec = 0;
    state.combo = 0;
    state.paused = false;
    state.victory = false;
    state.gameover = false;
    state.hintId = null;
    state.feedback = 'Tap any arrow with a clear exit lane';
    state.warn = false;
    state.screen = 'playing';
    state.modal = null;
    startTimer();
    render();
  }

  function logoSvg() {
    return (
      '<svg width="260" height="64" viewBox="0 0 260 64" fill="none" aria-label="Arrow Escape">' +
      '<rect x="2" y="4" width="56" height="56" rx="14" fill="#1D4ED8"/>' +
      '<path d="M18 42L39 21M39 21H26M39 21V34" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="72" y="33" font-family="system-ui,sans-serif" font-weight="800" font-size="27" fill="currentColor">ARROW</text>' +
      '<text x="72" y="55" font-family="system-ui,sans-serif" font-weight="700" font-size="20" letter-spacing="3" fill="#2563EB">ESCAPE</text>' +
      '</svg>'
    );
  }

  function renderBoardHtml(board, InteractiveId) {
    var cols = board.cols;
    var rows = board.rows;
    var cells = '';
    for (var i = 0; i < rows * cols; i++) cells += '<div class="cell-bg"></div>';

    var items = '';
    board.walls.forEach(function (w) {
      items +=
        '<div class="tile-wall" data-id="' + w.id + '" style="grid-row:' + (w.row + 1) + ';grid-column:' + (w.col + 1) + '">×</div>';
    });

    board.arrows.forEach(function (a) {
      var minR = a.cells[0].row, maxR = a.cells[0].row;
      var minC = a.cells[0].col, maxC = a.cells[0].col;
      a.cells.forEach(function (c) {
        if (c.row < minR) minR = c.row;
        if (c.row > maxR) maxR = c.row;
        if (c.col < minC) minC = c.col;
        if (c.col > maxC) maxC = c.col;
      });
      var hintCls = state.hintId === a.id ? ' tile-hint' : '';
      items +=
        '<button type="button" class="tile tile-' + a.dir + hintCls + '" data-arrow="' + a.id + '" ' +
        'style="grid-row:' + (minR + 1) + ' / span ' + (maxR - minR + 1) + ';grid-column:' + (minC + 1) + ' / span ' + (maxC - minC + 1) + ';font-size:' + (cols >= 7 ? 20 : 26) + 'px" ' +
        'aria-label="' + a.dir + ' arrow">' + GLYPH[a.dir] + '</button>';
    });

    return (
      '<div class="board-wrap"><div class="board-frame">' +
      '<div class="board-cells" style="grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)">' + cells + '</div>' +
      '<div class="board-grid" id="' + InteractiveId + '" style="grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)">' + items + '</div>' +
      '</div></div>'
    );
  }

  function handleArrowTap(id) {
    if (state.paused || state.victory || state.gameover) return;
    Sound.unlock();
    var arrow = state.board.arrows.find(function (a) { return a.id === id; });
    if (!arrow) return;
    var blocker = Levels.findBlocker(state.board, id);
    var btn = appEl.querySelector('[data-arrow="' + id + '"]');

    if (blocker) {
      Sound.blocked();
      state.combo = 0;
      state.mistakes++;
      state.warn = true;
      state.feedback = blocker.type === 'wall' ? 'Blocked by a stone wall' : 'Path blocked — clear the arrow ahead';
      if (btn) {
        btn.classList.remove('bump-' + arrow.dir);
        void btn.offsetWidth;
        btn.classList.add('bump-' + arrow.dir);
      }
      var bEl = appEl.querySelector('[data-arrow="' + blocker.id + '"], [data-id="' + blocker.id + '"]');
      if (bEl) {
        bEl.classList.add('tile-flash');
        setTimeout(function () { bEl.classList.remove('tile-flash'); }, 380);
      }
      if (!settings.relaxedMode && state.mistakes >= state.level.maxMistakes) {
        Sound.gameOver();
        progress.currentStreak = 0;
        Storage.saveProgress(progress);
        setTimeout(function () {
          state.gameover = true;
          render();
        }, 250);
      } else {
        var statusEl = document.getElementById('play-status');
        if (statusEl) {
          statusEl.textContent = state.feedback;
          statusEl.classList.add('warn');
        }
        var heartsEl = document.getElementById('hud-hearts');
        if (heartsEl && !settings.relaxedMode) {
          heartsEl.textContent = '♥'.repeat(Math.max(0, state.level.maxMistakes - state.mistakes));
        }
      }
      return;
    }

    Sound.exit(state.combo);
    state.combo++;
    state.history.push(Levels.cloneBoard(state.board));
    state.moves++;
    state.hintId = null;
    state.board.arrows = state.board.arrows.filter(function (a) { return a.id !== id; });

    if (btn) btn.classList.add('exit-' + arrow.dir);
    setTimeout(function () {
      if (state.board.arrows.length === 0) {
        Sound.victory();
        var stars = state.mistakes === 0 && state.hints === 0 && state.timeSec <= state.level.parTimeSec * 1.45
          ? 3 : (state.mistakes <= 1 && state.hints <= 1 ? 2 : 1);
        progress.currentStreak++;
        progress.bestStreak = Math.max(progress.bestStreak, progress.currentStreak);
        progress.totalArrowsCleared += state.level.board.arrows.length;
        progress.totalLevelsWon++;
        if (state.mode === 'campaign') {
          var prev = progress.levels[state.level.id];
          progress.levels[state.level.id] = {
            stars: prev ? Math.max(prev.stars, stars) : stars,
            bestTimeSec: prev ? Math.min(prev.bestTimeSec, state.timeSec) : state.timeSec,
            bestMoves: prev ? Math.min(prev.bestMoves, state.moves) : state.moves,
          };
          progress.highestUnlockedLevel = Math.min(Levels.TOTAL_LEVELS, Math.max(progress.highestUnlockedLevel, state.level.id + 1));
        } else if (state.mode === 'daily') {
          var tk = state.level.dailyDate;
          if (progress.completedDailyDates.indexOf(tk) === -1) {
            progress.completedDailyDates.push(tk);
            progress.dailyStreak++;
            progress.lastDailyDate = tk;
          }
        }
        Storage.saveProgress(progress);
        state.victory = stars;
      }
      render();
    }, 240);
  }

  function render() {
    var html = '';
    if (state.screen === 'title') {
      var cleared = Object.keys(progress.levels).length;
      var nextLvl = Math.min(progress.highestUnlockedLevel, Levels.TOTAL_LEVELS);
      var today = Storage.todayKey();
      var dailyDone = progress.completedDailyDates.indexOf(today) !== -1;
      html =
        '<div class="screen"><main class="title-main">' +
        '<section class="title-copy">' + logoSvg() +
        '<p>Clear every arrow with an open exit path across 120 solvable levels, daily puzzles, and streaks.</p>' +
        '<div class="menu-stack">' +
        '<button type="button" class="btn btn-primary" id="btn-play">' + (cleared > 0 ? 'Play Level ' + nextLvl : 'Play') + '</button>' +
        '<div class="menu-row">' +
        '<button type="button" class="btn" id="btn-daily">' + (dailyDone ? 'Daily Done' : 'Daily Challenge') + '</button>' +
        '<button type="button" class="btn" id="btn-levels">Levels</button>' +
        '</div><div class="menu-row">' +
        '<a class="btn" href="./how-to-play.html">How to Play</a>' +
        '<button type="button" class="btn" id="btn-settings">Settings</button>' +
        '</div></div>' +
        '<div class="meta-line tabular"><strong>' + cleared + '</strong>/' + Levels.TOTAL_LEVELS + ' cleared · <strong>' + Storage.totalStars(progress) + '</strong> stars · <strong>' + progress.currentStreak + '</strong> streak</div>' +
        '</section>' +
        '<section style="flex:1 1 320px;max-width:380px">' + renderBoardHtml(Levels.getLevel(1).board, 'title-board') + '</section>' +
        '</main><footer class="footer-hint">Tap Arrow · Z Undo · H Hint · R Restart · Esc Pause · <a href="./privacy.html" style="color:inherit">Privacy</a></footer></div>';
    } else if (state.screen === 'levels') {
      var startId = { easy: 1, medium: 31, hard: 61, expert: 91 }[state.levelTab];
      var cards = '';
      for (var i = 0; i < 30; i++) {
        var id = startId + i;
        var rec = progress.levels[id];
        var unlocked = id <= progress.highestUnlockedLevel || !!rec;
        cards +=
          '<button type="button" class="level-card' + (id === progress.highestUnlockedLevel ? ' current' : '') + '" data-lvl="' + id + '"' + (unlocked ? '' : ' disabled') + '>' +
          '<span>' + (unlocked ? id : '🔒') + '</span>' +
          (unlocked ? '<span class="level-stars">' + '★'.repeat(rec ? rec.stars : 0) + '☆'.repeat(3 - (rec ? rec.stars : 0)) + '</span>' : '') +
          '</button>';
      }
      html =
        '<div class="screen"><div class="levels-container">' +
        '<div class="hud"><button type="button" class="btn" id="btn-back">← Menu</button><strong>Select Level</strong><span class="tabular">★ ' + Storage.totalStars(progress) + '</span></div>' +
        '<div class="tabs">' +
        ['easy', 'medium', 'hard', 'expert'].map(function (d) {
          return '<button type="button" class="tab' + (state.levelTab === d ? ' active' : '') + '" data-tab="' + d + '">' + d[0].toUpperCase() + d.slice(1) + '</button>';
        }).join('') +
        '</div><div class="level-grid">' + cards + '</div></div></div>';
    } else if (state.screen === 'playing') {
      var hearts = settings.relaxedMode ? '∞' : '♥'.repeat(Math.max(0, state.level.maxMistakes - state.mistakes));
      html =
        '<div class="screen">' +
        '<header class="hud">' +
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<button type="button" class="btn btn-icon" id="btn-home" aria-label="Home">⌂</button>' +
        '<div><div style="font-weight:800;font-size:15px">' + state.level.title + '</div><div style="font-size:11px;color:var(--text-muted)">' + state.level.difficulty.toUpperCase() + ' · ' + state.board.arrows.length + ' left</div></div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
        '<span class="hud-pill" id="hud-hearts" style="color:#e11d48">' + hearts + '</span>' +
        '<span class="hud-pill tabular"><span id="hud-time">' + formatTime(state.timeSec) + '</span> | ' + state.moves + '</span>' +
        '<button type="button" class="btn btn-icon" id="btn-mute" aria-label="Mute">' + (settings.soundEnabled ? '♪' : '✕') + '</button>' +
        '<button type="button" class="btn btn-icon" id="btn-pause" aria-label="Pause">❚❚</button>' +
        '</div></header>' +
        '<div class="play-status' + (state.warn ? ' warn' : '') + '" id="play-status">' + state.feedback + '</div>' +
        '<div class="play-center">' + renderBoardHtml(state.board, 'game-board') + '</div>' +
        '<footer class="play-actions">' +
        '<button type="button" class="btn" id="btn-undo"' + (state.history.length ? '' : ' disabled') + '>Undo</button>' +
        '<button type="button" class="btn btn-hint" id="btn-hint">Hint</button>' +
        '<button type="button" class="btn" id="btn-restart">Restart</button>' +
        '</footer></div>';
    }

    if (state.paused) {
      html +=
        '<div class="modal-backdrop"><div class="modal-card"><h2>Paused</h2>' +
        '<div class="modal-stats" style="grid-template-columns:1fr 1fr"><div class="stat-box"><small>Time</small><strong>' + formatTime(state.timeSec) + '</strong></div><div class="stat-box"><small>Moves</small><strong>' + state.moves + '</strong></div></div>' +
        '<div class="menu-stack" style="max-width:100%">' +
        '<button type="button" class="btn btn-primary" id="btn-resume">Resume</button>' +
        '<button type="button" class="btn" id="btn-restart-modal">Restart</button>' +
        '<button type="button" class="btn" id="btn-home-modal">Main Menu</button>' +
        '</div></div></div>';
    }

    if (state.victory) {
      html +=
        '<div class="modal-backdrop"><div class="modal-card"><h2>Level Cleared!</h2>' +
        '<div style="font-size:34px;color:#f59e0b;letter-spacing:4px">' + '★'.repeat(state.victory) + '☆'.repeat(3 - state.victory) + '</div>' +
        '<div class="modal-stats"><div class="stat-box"><small>Time</small><strong>' + formatTime(state.timeSec) + '</strong></div><div class="stat-box"><small>Moves</small><strong>' + state.moves + '</strong></div><div class="stat-box"><small>Streak</small><strong>' + progress.currentStreak + '</strong></div></div>' +
        '<div class="menu-stack" style="max-width:100%">' +
        '<button type="button" class="btn btn-primary" id="btn-next">Next Level →</button>' +
        '<button type="button" class="btn" id="btn-replay">Replay</button>' +
        '<button type="button" class="btn" id="btn-home-modal">Main Menu</button>' +
        '</div></div></div>';
    }

    if (state.gameover) {
      html +=
        '<div class="modal-backdrop"><div class="modal-card"><h2>Out of Hearts</h2><p style="color:var(--text-secondary)">Three blocked arrows ended this attempt.</p>' +
        '<div class="menu-stack" style="max-width:100%">' +
        '<button type="button" class="btn btn-primary" id="btn-replay">Try Again</button>' +
        '<button type="button" class="btn" id="btn-home-modal">Main Menu</button>' +
        '</div></div></div>';
    }

    if (state.modal === 'settings') {
      html +=
        '<div class="modal-backdrop"><div class="modal-card"><h2>Settings</h2>' +
        '<div class="toggle-row"><span>Dark Theme</span><button type="button" class="btn" id="tgl-theme">' + (settings.theme === 'dark' ? 'Dark' : 'Light') + '</button></div>' +
        '<div class="toggle-row"><span>Sound Effects</span><button type="button" class="btn" id="tgl-sound">' + (settings.soundEnabled ? 'On' : 'Off') + '</button></div>' +
        '<div class="toggle-row"><span>Background Music</span><button type="button" class="btn" id="tgl-music">' + (settings.musicEnabled ? 'On' : 'Off') + '</button></div>' +
        '<div class="toggle-row" style="border-bottom:none"><span>Relaxed Mode</span><button type="button" class="btn" id="tgl-relaxed">' + (settings.relaxedMode ? 'On' : 'Off') + '</button></div>' +
        '<button type="button" class="btn btn-primary" style="width:100%;margin-top:12px" id="btn-close-modal">Done</button>' +
        '</div></div>';
    }

    appEl.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    var byId = function (id) { return document.getElementById(id); };
    var on = function (id, fn) { var el = byId(id); if (el) el.addEventListener('click', fn); };

    on('btn-play', function () {
      Sound.unlock(); Sound.click();
      startLevel(Levels.getLevel(Math.min(progress.highestUnlockedLevel, Levels.TOTAL_LEVELS)), 'campaign');
    });
    on('btn-daily', function () {
      Sound.unlock(); Sound.click();
      startLevel(Levels.getDailyChallenge(Storage.todayKey()), 'daily');
    });
    on('btn-levels', function () { Sound.click(); state.screen = 'levels'; render(); });
    on('btn-settings', function () { Sound.click(); state.modal = 'settings'; render(); });
    on('btn-close-modal', function () { Sound.click(); state.modal = null; render(); });
    on('btn-back', function () { Sound.click(); state.screen = 'title'; render(); });
    on('btn-home', function () { Sound.click(); stopTimer(); state.screen = 'title'; render(); });
    on('btn-home-modal', function () { Sound.click(); stopTimer(); state.screen = 'title'; state.paused = false; state.victory = false; state.gameover = false; render(); });
    on('btn-pause', function () { Sound.click(); state.paused = true; render(); });
    on('btn-resume', function () { Sound.click(); state.paused = false; render(); });
    on('btn-restart', function () { Sound.click(); startLevel(state.level, state.mode); });
    on('btn-restart-modal', function () { Sound.click(); startLevel(state.level, state.mode); });
    on('btn-replay', function () { Sound.click(); startLevel(state.level, state.mode); });
    on('btn-next', function () {
      Sound.click();
      var nextId = state.mode === 'campaign' ? Math.min(Levels.TOTAL_LEVELS, state.level.id + 1) : Math.min(progress.highestUnlockedLevel, Levels.TOTAL_LEVELS);
      startLevel(Levels.getLevel(nextId), 'campaign');
    });
    on('btn-mute', function () { settings.soundEnabled = !settings.soundEnabled; applyTheme(); render(); });
    on('btn-undo', function () {
      if (!state.history.length || state.paused || state.victory) return;
      Sound.undo();
      state.board = state.history.pop();
      state.moves = Math.max(0, state.moves - 1);
      state.hintId = null;
      render();
    });
    on('btn-hint', function () {
      var clear = Levels.getClearArrows(state.board);
      if (!clear.length) return;
      Sound.hint();
      state.hints++;
      state.hintId = clear[0].id;
      state.feedback = 'Highlighted arrow has a clear exit';
      state.warn = false;
      render();
    });
    on('tgl-theme', function () { settings.theme = settings.theme === 'dark' ? 'light' : 'dark'; applyTheme(); render(); });
    on('tgl-sound', function () { settings.soundEnabled = !settings.soundEnabled; applyTheme(); render(); });
    on('tgl-music', function () { settings.musicEnabled = !settings.musicEnabled; applyTheme(); render(); });
    on('tgl-relaxed', function () { settings.relaxedMode = !settings.relaxedMode; applyTheme(); render(); });

    appEl.querySelectorAll('[data-tab]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.levelTab = el.getAttribute('data-tab');
        render();
      });
    });
    appEl.querySelectorAll('[data-lvl]').forEach(function (el) {
      el.addEventListener('click', function () {
        var id = Number(el.getAttribute('data-lvl'));
        startLevel(Levels.getLevel(id), 'campaign');
      });
    });
    appEl.querySelectorAll('#game-board [data-arrow]').forEach(function (el) {
      el.addEventListener('click', function () {
        handleArrowTap(el.getAttribute('data-arrow'));
      });
    });
  }

  window.addEventListener('keydown', function (e) {
    if (state.screen !== 'playing') return;
    var k = e.key.toLowerCase();
    if (k === 'escape' || k === 'p') {
      state.paused = !state.paused;
      render();
    } else if (k === 'z' && state.history.length && !state.paused) {
      Sound.undo();
      state.board = state.history.pop();
      state.moves = Math.max(0, state.moves - 1);
      render();
    } else if (k === 'h' && !state.paused) {
      var clear = Levels.getClearArrows(state.board);
      if (clear.length) {
        Sound.hint();
        state.hints++;
        state.hintId = clear[0].id;
        render();
      }
    } else if (k === 'r') {
      startLevel(state.level, state.mode);
    } else if (k === 'm') {
      settings.soundEnabled = !settings.soundEnabled;
      applyTheme();
      render();
    }
  });

  applyTheme();
  render();
})();
