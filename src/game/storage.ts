import { getTodayKey } from './rng';
import type { GameSettings, LevelRecord, PlayerProgress } from './types';

const PROGRESS_KEY = 'arrow_escape_progress_v1';
const SETTINGS_KEY = 'arrow_escape_settings_v1';

export function getDefaultSettings(): GameSettings {
  let prefersDark = false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return {
    theme: prefersDark ? 'dark' : 'light',
    soundEnabled: true,
    musicEnabled: false,
    relaxedMode: false,
    showPathPreview: true,
    reducedMotion: false,
  };
}

export function getDefaultProgress(): PlayerProgress {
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

export function loadSettings(): GameSettings {
  const fallback = getDefaultSettings();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallback.theme,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : fallback.soundEnabled,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : fallback.musicEnabled,
      relaxedMode: typeof parsed.relaxedMode === 'boolean' ? parsed.relaxedMode : fallback.relaxedMode,
      showPathPreview:
        typeof parsed.showPathPreview === 'boolean' ? parsed.showPathPreview : fallback.showPathPreview,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : fallback.reducedMotion,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function loadProgress(): PlayerProgress {
  const fallback = getDefaultProgress();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      highestUnlockedLevel:
        typeof parsed.highestUnlockedLevel === 'number' && parsed.highestUnlockedLevel >= 1
          ? Math.floor(parsed.highestUnlockedLevel)
          : 1,
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : null,
      completedDailyDates: Array.isArray(parsed.completedDailyDates)
        ? parsed.completedDailyDates.filter((d): d is string => typeof d === 'string')
        : [],
      totalArrowsCleared:
        typeof parsed.totalArrowsCleared === 'number' ? parsed.totalArrowsCleared : 0,
      totalLevelsWon: typeof parsed.totalLevelsWon === 'number' ? parsed.totalLevelsWon : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearProgress(): PlayerProgress {
  const fresh = getDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getTodayKey(dt);
}

/**
 * Pure helper to apply a completed campaign level run to PlayerProgress.
 */
export function recordCampaignWin(
  prev: PlayerProgress,
  params: {
    levelId: number;
    stars: number;
    timeSec: number;
    moves: number;
    arrowsCleared: number;
    totalLevels: number;
  }
): { next: PlayerProgress; isNewBest: boolean } {
  const { levelId, stars, timeSec, moves, arrowsCleared, totalLevels } = params;
  const existing: LevelRecord | undefined = prev.levels[levelId];
  const isNewBest =
    !existing ||
    stars > existing.stars ||
    (stars === existing.stars && timeSec < existing.bestTimeSec);

  const updatedRecord: LevelRecord = {
    stars: existing ? Math.max(existing.stars, stars) : stars,
    bestTimeSec: existing ? Math.min(existing.bestTimeSec, timeSec) : timeSec,
    bestMoves: existing ? Math.min(existing.bestMoves, moves) : moves,
    completedAt: new Date().toISOString(),
  };

  const nextStreak = prev.currentStreak + 1;
  const next: PlayerProgress = {
    ...prev,
    highestUnlockedLevel: Math.min(totalLevels, Math.max(prev.highestUnlockedLevel, levelId + 1)),
    levels: {
      ...prev.levels,
      [levelId]: updatedRecord,
    },
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalArrowsCleared: prev.totalArrowsCleared + arrowsCleared,
    totalLevelsWon: prev.totalLevelsWon + 1,
  };
  return { next, isNewBest };
}

/**
 * Pure helper to apply a completed Daily Challenge run to PlayerProgress.
 */
export function recordDailyWin(
  prev: PlayerProgress,
  params: { dateKey: string; arrowsCleared: number }
): PlayerProgress {
  const { dateKey, arrowsCleared } = params;
  const alreadyDone = prev.completedDailyDates.includes(dateKey);
  const yesterday = getYesterdayKey(dateKey);
  let nextDailyStreak = prev.dailyStreak;
  if (!alreadyDone) {
    nextDailyStreak = prev.lastDailyDate === yesterday ? prev.dailyStreak + 1 : 1;
  }
  const nextStreak = prev.currentStreak + 1;

  return {
    ...prev,
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    dailyStreak: nextDailyStreak,
    lastDailyDate: dateKey,
    completedDailyDates: alreadyDone
      ? prev.completedDailyDates
      : [...prev.completedDailyDates, dateKey].slice(-60),
    totalArrowsCleared: prev.totalArrowsCleared + arrowsCleared,
    totalLevelsWon: prev.totalLevelsWon + 1,
  };
}

/**
 * Pure helper to reset the current winning streak on a loss.
 */
export function recordLoss(prev: PlayerProgress): PlayerProgress {
  return {
    ...prev,
    currentStreak: 0,
  };
}

export function getTotalStars(progress: PlayerProgress): number {
  let sum = 0;
  for (const key of Object.keys(progress.levels)) {
    const rec = progress.levels[Number(key)];
    if (rec && typeof rec.stars === 'number') {
      sum += rec.stars;
    }
  }
  return sum;
}
