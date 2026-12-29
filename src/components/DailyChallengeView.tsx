import React from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Flame, Play } from 'lucide-react';
import { getTodayKey } from '../game/rng';
import type { LevelDefinition, PlayerProgress } from '../game/types';

interface DailyChallengeViewProps {
  dailyLevel: LevelDefinition;
  progress: PlayerProgress;
  onPlayDaily: () => void;
  onBack: () => void;
}

export const DailyChallengeView: React.FC<DailyChallengeViewProps> = ({
  dailyLevel,
  progress,
  onPlayDaily,
  onBack,
}) => {
  const todayKey = getTodayKey();
  const isCompletedToday = progress.completedDailyDates.includes(todayKey);

  // Build simple 7-day history strip
  const recentDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const key = getTodayKey(dt);
    const label = dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
    return {
      key,
      label,
      dayNum: dt.getDate(),
      done: progress.completedDailyDates.includes(key),
      isToday: key === todayKey,
    };
  });

  const displayDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-dvh w-full drafting-canvas flex flex-col px-4 py-5 sm:px-8 sm:py-7">
      <div className="w-full max-w-[560px] mx-auto flex flex-col flex-1">
        <header className="flex items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <span className="text-sm font-mono-tabular text-[var(--text-muted)]">
            {todayKey}
          </span>
        </header>

        <main className="my-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 sm:p-8 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.18)] text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-600/12 dark:bg-emerald-500/18 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            {isCompletedToday ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <Calendar className="w-7 h-7" />
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] mb-1">
            Daily Challenge
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6">{displayDate}</p>

          <div className="grid grid-cols-3 gap-2.5 mb-6">
            <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Board</div>
              <div className="text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
                {dailyLevel.size}×{dailyLevel.size}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Arrows</div>
              <div className="text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
                {dailyLevel.board.arrows.length}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Streak</div>
              <div className="text-lg font-bold font-mono-tabular text-amber-600 dark:text-amber-400 inline-flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 fill-current" />
                {progress.dailyStreak}
              </div>
            </div>
          </div>

          {/* 7-day completion tracker */}
          <div className="grid grid-cols-7 gap-1.5 mb-7" aria-label="Last 7 days completion">
            {recentDays.map((day) => (
              <div
                key={day.key}
                className={`rounded-xl py-2 flex flex-col items-center gap-0.5 border ${
                  day.done
                    ? 'bg-emerald-600 border-emerald-700/30 text-white'
                    : day.isToday
                      ? 'bg-[var(--bg-surface-muted)] border-blue-600 text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface-muted)]/60 border-transparent text-[var(--text-muted)]'
                }`}
              >
                <span className="text-[10px] font-medium uppercase">{day.label}</span>
                <span className="text-sm font-bold font-mono-tabular">{day.dayNum}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onPlayDaily}
            className="w-full h-13 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white font-bold text-base shadow-[0_5px_0_0_rgba(4,120,87,0.4)] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{isCompletedToday ? 'Replay Today’s Puzzle' : 'Play Daily Puzzle'}</span>
          </button>

          <p className="text-xs text-[var(--text-muted)] mt-4">
            A fresh guaranteed-solvable puzzle unlocks every day at midnight local time.
          </p>
        </main>
      </div>
    </div>
  );
};
