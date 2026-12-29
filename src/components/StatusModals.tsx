import React from 'react';
import { ArrowRight, Flame, Home, Play, RotateCcw, Star } from 'lucide-react';
import { getDifficultyLabel } from '../game/engine';
import { TOTAL_LEVELS } from '../game/levels';
import type { RunSummary } from '../game/types';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface PauseModalProps {
  levelTitle: string;
  timeSec: number;
  moves: number;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelTitle,
  timeSec,
  moves,
  onResume,
  onRestart,
  onHome,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <div className="animate-modal-in w-full max-w-[360px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 shadow-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)] mb-1">
          {levelTitle}
        </p>
        <h2 className="text-2xl font-extrabold text-[var(--text-primary)] mb-5">Paused</h2>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-xs text-[var(--text-muted)] mb-0.5">Time</div>
            <div className="text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {formatTime(timeSec)}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-xs text-[var(--text-muted)] mb-0.5">Moves</div>
            <div className="text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {moves}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full h-11 rounded-xl bg-[var(--bg-surface-muted)] hover:opacity-90 text-[var(--text-primary)] font-semibold flex items-center justify-center gap-2 transition-opacity cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Level</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="w-full h-11 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  summary: RunSummary;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  summary,
  onNext,
  onReplay,
  onHome,
}) => {
  const hasNextCampaignLevel =
    summary.mode === 'campaign' && summary.levelId < TOTAL_LEVELS;
  const primaryLabel =
    summary.mode === 'practice'
      ? 'New Puzzle'
      : hasNextCampaignLevel
        ? 'Next Level'
        : summary.mode === 'daily'
          ? 'Play Campaign'
          : 'Back to Levels';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label="Level completed"
    >
      <div className="animate-modal-in w-full max-w-[390px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 sm:p-7 shadow-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 mb-1">
          {summary.title} · {getDifficultyLabel(summary.difficulty)}
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] mb-4">
          {summary.stars === 3 ? 'Flawless Escape!' : 'Level Cleared!'}
        </h2>

        {/* Animated star rating */}
        <div
          className="flex items-center justify-center gap-2.5 mb-5"
          aria-label={`Earned ${summary.stars} out of 3 stars`}
        >
          {[1, 2, 3].map((idx) => {
            const earned = idx <= summary.stars;
            return (
              <div
                key={idx}
                className="animate-star-pop"
                style={{ animationDelay: `${(idx - 1) * 90}ms` }}
              >
                <Star
                  className={`w-11 h-11 ${
                    earned
                      ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400'
                      : 'fill-slate-100 text-slate-300 dark:fill-slate-800 dark:text-slate-600'
                  }`}
                  strokeWidth={2}
                />
              </div>
            );
          })}
        </div>

        {/* Metrics grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Time</div>
            <div className="text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
              {formatTime(summary.timeSec)}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Moves</div>
            <div className="text-lg font-bold font-mono-tabular text-[var(--text-primary)]">
              {summary.moves}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-[11px] font-medium text-[var(--text-muted)] mb-0.5">Streak</div>
            <div className="text-lg font-bold font-mono-tabular text-amber-600 dark:text-amber-400 inline-flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-current" />
              {summary.streak}
            </div>
          </div>
        </div>

        {summary.mistakes === 0 && summary.hintsUsed === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-5">
            Zero mistakes · Zero hints{summary.isNewBest ? ' · New best record' : ''}
          </p>
        ) : (
          <p className="text-xs text-[var(--text-muted)] mb-5">
            {summary.mistakes} {summary.mistakes === 1 ? 'mistake' : 'mistakes'} · {summary.hintsUsed}{' '}
            {summary.hintsUsed === 1 ? 'hint' : 'hints'} used
          </p>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onNext}
            className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{primaryLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="h-11 rounded-xl bg-[var(--bg-surface-muted)] hover:opacity-90 text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="h-11 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  summary: RunSummary;
  onRetry: () => void;
  onSwitchRelaxed: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  onRetry,
  onSwitchRelaxed,
  onHome,
}) => {
  const cleared = summary.totalArrows - summary.arrowsRemaining;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-label="Out of lives"
    >
      <div className="animate-modal-in w-full max-w-[380px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 sm:p-7 shadow-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600 dark:text-rose-400 mb-1">
          {summary.title}
        </p>
        <h2 className="text-2xl font-extrabold text-[var(--text-primary)] mb-2">
          Out of Hearts
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mb-5">
          Three blocked arrows stopped this run. Study exit lanes before tapping.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-xs text-[var(--text-muted)] mb-0.5">Cleared</div>
            <div className="text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {cleared}/{summary.totalArrows}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)] py-3 px-2">
            <div className="text-xs text-[var(--text-muted)] mb-0.5">Time</div>
            <div className="text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
              {formatTime(summary.timeSec)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <button
            type="button"
            onClick={onSwitchRelaxed}
            className="w-full h-11 rounded-xl bg-[var(--bg-surface-muted)] hover:opacity-90 text-[var(--text-primary)] font-semibold text-sm transition-opacity cursor-pointer"
          >
            Continue in Relaxed Mode
          </button>
          <button
            type="button"
            onClick={onHome}
            className="w-full h-11 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
