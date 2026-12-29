import React from 'react';
import {
  Heart,
  Home,
  Lightbulb,
  Pause,
  RotateCcw,
  Shuffle,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getDifficultyLabel } from '../game/engine';
import type { LevelDefinition, PlayStatus, PuzzleBoard } from '../game/types';
import { ArrowBoard, type ExitingArrow, type ParticleDot } from './ArrowBoard';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface GameplayViewProps {
  level: LevelDefinition;
  board: PuzzleBoard;
  status: PlayStatus;
  moves: number;
  mistakes: number;
  timeSec: number;
  canUndo: boolean;
  soundEnabled: boolean;
  relaxedMode: boolean;
  showPathPreview: boolean;
  isPractice: boolean;
  exitingArrows: ExitingArrow[];
  bumpedArrowId: string | null;
  blockerFlashId: string | null;
  hintArrowId: string | null;
  undoArrowId: string | null;
  particles: ParticleDot[];
  feedbackText: string | null;
  onArrowClick: (arrowId: string) => void;
  onUndo: () => void;
  onHint: () => void;
  onRestart: () => void;
  onNewPractice: () => void;
  onToggleSound: () => void;
  onPause: () => void;
  onHome: () => void;
}

export const GameplayView: React.FC<GameplayViewProps> = ({
  level,
  board,
  status,
  moves,
  mistakes,
  timeSec,
  canUndo,
  soundEnabled,
  relaxedMode,
  showPathPreview,
  isPractice,
  exitingArrows,
  bumpedArrowId,
  blockerFlashId,
  hintArrowId,
  undoArrowId,
  particles,
  feedbackText,
  onArrowClick,
  onUndo,
  onHint,
  onRestart,
  onNewPractice,
  onToggleSound,
  onPause,
  onHome,
}) => {
  const heartsRemaining = Math.max(0, level.maxMistakes - mistakes);
  const totalArrows = level.board.arrows.length;
  const remaining = board.arrows.length;

  return (
    <div className="h-dvh w-full drafting-canvas flex flex-col justify-between overflow-hidden px-3 py-3 sm:px-6 sm:py-4">
      {/* Top Perimeter HUD Dock */}
      <header className="w-full max-w-[760px] mx-auto flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onHome();
            }}
            aria-label="Back to main menu"
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Home className="w-[18px] h-[18px]" />
          </button>

          <div className="min-w-0 leading-tight">
            <div className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
              {level.title}
            </div>
            <div className="text-[11px] sm:text-xs text-[var(--text-muted)] flex items-center gap-1.5 whitespace-nowrap">
              <span>{getDifficultyLabel(level.difficulty)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{remaining}/{totalArrows} left</span>
            </div>
          </div>
        </div>

        {/* Center/Right Metrics & Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Hearts / Lives */}
          {!relaxedMode ? (
            <div
              className="hidden sm:flex items-center gap-0.5 px-2.5 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              aria-label={`${heartsRemaining} of ${level.maxMistakes} hearts remaining`}
            >
              {Array.from({ length: level.maxMistakes }).map((_, i) => {
                const active = i < heartsRemaining;
                return (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition-all ${
                      active
                        ? 'fill-rose-500 text-rose-500'
                        : 'fill-transparent text-slate-300 dark:text-slate-600'
                    }`}
                  />
                );
              })}
            </div>
          ) : null}

          <div className="flex items-center gap-2.5 px-2.5 sm:px-3.5 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono-tabular text-xs sm:text-sm">
            <span className="text-[var(--text-primary)] font-bold" aria-label={`Time ${formatTime(timeSec)}`}>
              {formatTime(timeSec)}
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">|</span>
            <span className="text-[var(--text-secondary)] font-semibold" aria-label={`${moves} moves`}>
              {moves} <span className="hidden sm:inline font-sans font-normal text-[var(--text-muted)]">moves</span>
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? <Volume2 className="w-[18px] h-[18px]" /> : <VolumeX className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Pause className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Mobile hearts strip + quiet warning feedback */}
      <div className="w-full max-w-[600px] mx-auto flex items-center justify-center min-h-[26px] gap-3 mt-1 shrink-0">
        {!relaxedMode && (
          <div className="flex sm:hidden items-center gap-0.5" aria-label={`${heartsRemaining} hearts left`}>
            {Array.from({ length: level.maxMistakes }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < heartsRemaining
                    ? 'fill-rose-500 text-rose-500'
                    : 'fill-transparent text-slate-300 dark:text-slate-600'
                }`}
              />
            ))}
          </div>
        )}
        <p
          className={`text-xs font-medium text-center transition-opacity ${
            feedbackText
              ? 'text-rose-600 dark:text-rose-400 opacity-100'
              : 'text-[var(--text-muted)] opacity-85'
          }`}
          role="status"
          aria-live="polite"
        >
          {feedbackText ?? (remaining === 1 ? 'One arrow left to escape!' : 'Tap any arrow with a clear exit lane')}
        </p>
      </div>

      {/* Central Unobstructed Puzzle Board */}
      <main className="flex-1 min-h-0 w-full flex items-center justify-center py-2">
        <div className="w-full max-w-[min(560px,calc(100dvh-210px))] mx-auto">
          <ArrowBoard
            board={board}
            exitingArrows={exitingArrows}
            bumpedArrowId={bumpedArrowId}
            blockerFlashId={blockerFlashId}
            hintArrowId={hintArrowId}
            undoArrowId={undoArrowId}
            particles={particles}
            showPathPreview={showPathPreview}
            disabled={status !== 'playing'}
            maxWidthClass="max-w-full"
            onArrowClick={onArrowClick}
            ariaLabel={`${level.title} puzzle board, ${remaining} arrows remaining`}
          />
        </div>
      </main>

      {/* Bottom Action Controls */}
      <footer className="w-full max-w-[560px] mx-auto flex items-center justify-center gap-2 sm:gap-3 pt-1 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          disabled={!canUndo || status !== 'playing'}
          onClick={(e) => {
            e.currentTarget.blur();
            onUndo();
          }}
          className="flex-1 max-w-[140px] h-11 px-3 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Undo2 className="w-4 h-4 shrink-0" />
          <span>Undo</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={status !== 'playing' || remaining === 0}
          onClick={(e) => {
            e.currentTarget.blur();
            onHint();
          }}
          className="flex-1 max-w-[140px] h-11 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-sm shadow-[0_3px_0_0_rgba(180,83,9,0.45)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Lightbulb className="w-4 h-4 shrink-0" />
          <span>Hint</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          className="flex-1 max-w-[140px] h-11 px-3 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>Restart</span>
        </button>

        {isPractice && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onNewPractice();
            }}
            aria-label="Generate new random puzzle"
            className="h-11 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">New</span>
          </button>
        )}
      </footer>

      {/*
        Monetization Integration Point (optional, disabled by default):
        Insert a non-intrusive ad container here if desired after deployment.
        Zero ads are required to play Arrow Escape.
      */}
    </div>
  );
};
