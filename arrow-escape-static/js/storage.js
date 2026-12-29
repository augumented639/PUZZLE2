(function (global) {
  'use strict';

  var PROGRESS_KEY = 'arrow_escape_progress_v1';
  var SETTINGS_KEY = 'arrow_escape_settings_v1';

  function todayKey(date) {
    var d = date || new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function defaultSettings() {
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return {
      theme: dark ? 'dark' : 'light',
      soundEnabled: true,
      musicEnabled: false,
      relaxedMode: false,
    };
  }

  function defaultProgress() {
    return {
      highestUnlockedLevel: 1,
      levels: {},
      currentStreak: 0,
      bestStreak: 0,
      dailyStreak: 0,
      lastDailyDate: null,
      completedDailyDates: [],
      totalArrowsCleared: 0,
      totalLevelsWon: 0,
    };
  }

  function loadSettings() {
    var fallback = defaultSettings();
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return Object.assign({}, fallback, parsed);
    } catch (e) {
      return fallback;
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  function loadProgress() {
    var fallback = defaultProgress();
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return Object.assign({}, fallback, parsed);
    } catch (e) {
      return fallback;
    }
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch (e) {}
  }

  function totalStars(progress) {
    return Object.keys(progress.levels || {}).reduce(function (sum, k) {
      return sum + (progress.levels[k].stars || 0);
    }, 0);
  }

  global.ArrowStorage = {
    todayKey: todayKey,
    defaultProgress: defaultProgress,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    totalStars: totalStars,
  };
})(window);
