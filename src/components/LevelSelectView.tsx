import React, { useMemo, useState } from 'react';
import { ArrowLeft, Lock, Shuffle, Star } from 'lucide-react';
import { getDifficultyLabel } from '../game/engine';
import { LEVELS_PER_DIFFICULTY, TOTAL_LEVELS, getDifficultyForLevel } from '../game/levels';
import { getTotalStars } from '../game/storage';
import type { Difficulty, PlayerProgress } from '../game/types';

interface LevelSelectViewProps {
  progress: PlayerProgress;
  onSelectLevel: (levelId: number) => void;
  onStartRandom: (difficulty: Difficulty) => void;
  onBack: () => void;
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

const DIFF_META: Record<Difficulty, { range: string; startId: number; gridLabel: string }> = {
  easy: { range: 'Levels 1–30', startId: 1, gridLabel: '4×4 to 5×5' },
  medium: { range: 'Levels 31–60', startId: 31, gridLabel: '5×5 to 6×6 · Long arrows' },
  hard: { range: 'Levels 61–90', startId: 61, gridLabel: '6×6 to 7×7 · Stone walls' },
  expert: { range: 'Levels 91–120', startId: 91, gridLabel: '7×7 to 8×8 · Dense grids' },
};

export const LevelSelectView: React.FC<LevelSelectViewProps> = ({
  progress,
  onSelectLevel,
  onStartRandom,
  onBack,
}) => {
  const initialTab = useMemo<Difficulty>(() => {
    const clamped = Math.min(progress.highestUnlockedLevel, TOTAL_LEVELS);
    return getDifficultyForLevel(clamped);
  }, [progress.highestUnlockedLevel]);

  const [tab, setTab] = useState<Difficulty>(initialTab);
  const totalStars = getTotalStars(progress);
  const maxStars = TOTAL_LEVELS * 3;
  const meta = DIFF_META[tab];

  const levelIds = useMemo(() => {
    return Array.from({ length: LEVELS_PER_DIFFICULTY }, (_, i) => meta.startId + i);
  }, [meta.startId]);

  const tabCleared = levelIds.filter((id) => Boolean(progress.levels[id])).length;

  return (
    <div className="min-h-dvh w-full drafting-canvas flex flex-col px-4 py-5 sm:px-8 sm:py-7">
      <div className="w-full max-w-[920px] mx-auto flex flex-col flex-1">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] truncate">
            Select Level
          </h1>

          <div className="text-sm font-mono-tabular text-[var(--text-secondary)] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span className="font-bold text-[var(--text-primary)]">{totalStars}</span>
            <span className="text-[var(--text-muted)]">/{maxStars}</span>
          </div>
        </header>

        {/* Segmented difficulty control */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
            role="tablist"
            aria-label="Difficulty tiers"
          >
            {DIFFICULTIES.map((d) => {
              const active = d === tab;
              return (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(d)}
                  className={`h-9 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {getDifficultyLabel(d)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onStartRandom(tab)}
            className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            <span>Random {getDifficultyLabel(tab)}</span>
          </button>
        </div>

        {/* Clean unboxed meta line */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mb-4">
          <span>{meta.range}</span>
          <span aria-hidden="true">·</span>
          <span>{meta.gridLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {tabCleared}/{LEVELS_PER_DIFFICULTY} cleared
          </span>
        </div>

        {/* 30-level grid */}
        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 sm:gap-3">
          {levelIds.map((levelId) => {
            const record = progress.levels[levelId];
            const unlocked = levelId <= progress.highestUnlockedLevel || Boolean(record);
            const isCurrent = levelId === progress.highestUnlockedLevel;

            return (
              <button
                key={levelId}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(levelId)}
                aria-label={
                  unlocked
                    ? `Level ${levelId}${record ? `, ${record.stars} stars earned` : ''}`
                    : `Level ${levelId}, locked`
                }
                className={`relative h-[68px] sm:h-[82px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  unlocked
                    ? isCurrent
                      ? 'bg-blue-700 dark:bg-blue-600 border-blue-800/40 text-white shadow-[0_4px_0_0_rgba(30,58,138,0.4)] cursor-pointer hover:bg-blue-800 dark:hover:bg-blue-500'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-blue-500/60 hover:-translate-y-0.5 cursor-pointer shadow-sm'
                    : 'bg-[var(--bg-surface-muted)]/70 border-transparent text-[var(--text-muted)]/60 cursor-not-allowed'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="text-base sm:text-lg font-extrabold font-mono-tabular leading-none">
                      {levelId}
                    </span>
                    <div className="flex items-center gap-0.5" aria-hidden="true">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            record && s <= record.stars
                              ? isCurrent
                                ? 'fill-amber-300 text-amber-300'
                                : 'fill-amber-400 text-amber-500'
                              : isCurrent
                                ? 'fill-transparent text-white/35'
                                : 'fill-transparent text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mb-0.5" aria-hidden="true" />
                    <span className="text-[11px] font-mono-tabular">{levelId}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
