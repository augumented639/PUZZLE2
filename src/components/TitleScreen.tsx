import React, { useState } from 'react';
import { Calendar, Grid3X3, HelpCircle, Play, RotateCcw, Settings } from 'lucide-react';
import { applyMove, getArrowBounds } from '../game/engine';
import { buildTitleShowcaseBoard, TOTAL_LEVELS } from '../game/levels';
import { soundEngine } from '../game/sound';
import { getTotalStars } from '../game/storage';
import type { PlayerProgress, PuzzleBoard } from '../game/types';
import { ArrowBoard, type ExitingArrow, type ParticleDot } from './ArrowBoard';
import { ArrowLogo } from './ArrowLogo';

interface TitleScreenProps {
  progress: PlayerProgress;
  dailyCompleted: boolean;
  onPlay: () => void;
  onOpenDaily: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onOpenHowTo: () => void;
}

const DIR_HEX = {
  up: '#2563EB',
  right: '#059669',
  down: '#D97706',
  left: '#E11D48',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  dailyCompleted,
  onPlay,
  onOpenDaily,
  onOpenLevels,
  onOpenSettings,
  onOpenHowTo,
}) => {
  const [showcase, setShowcase] = useState<PuzzleBoard>(() => buildTitleShowcaseBoard());
  const [exiting, setExiting] = useState<ExitingArrow[]>([]);
  const [bumpedId, setBumpedId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [particles, setParticles] = useState<ParticleDot[]>([]);
  const [combo, setCombo] = useState(0);

  const totalStars = getTotalStars(progress);
  const nextLevel = Math.min(progress.highestUnlockedLevel, TOTAL_LEVELS);
  const completedCount = Object.keys(progress.levels).length;

  const handleShowcaseClick = (arrowId: string) => {
    soundEngine.unlock();
    const res = applyMove(showcase, arrowId);
    if (!res.success) {
      soundEngine.playBlocked();
      setBumpedId(arrowId);
      setFlashId(res.blocker?.id ?? null);
      window.setTimeout(() => {
        setBumpedId(null);
        setFlashId(null);
      }, 340);
      return;
    }

    const removed = res.removedArrow!;
    soundEngine.playArrowExit(combo);
    setCombo((c) => c + 1);
    setExiting((prev) => [...prev, { arrow: removed, startedAt: Date.now() }]);
    setShowcase(res.nextBoard);

    const bounds = getArrowBounds(removed);
    const cx = ((bounds.minCol + bounds.colSpan / 2) / showcase.cols) * 100;
    const cy = ((bounds.minRow + bounds.rowSpan / 2) / showcase.rows) * 100;
    const burst = Array.from({ length: 6 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      xPct: cx,
      yPct: cy,
      dx: (Math.random() - 0.5) * 90,
      dy: (Math.random() - 0.5) * 90,
      rot: Math.random() * 240 - 120,
      color: DIR_HEX[removed.dir],
    }));
    setParticles((prev) => [...prev, ...burst]);

    window.setTimeout(() => {
      setExiting((prev) => prev.filter((item) => item.arrow.id !== removed.id));
    }, 300);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !burst.some((b) => b.id === p.id)));
    }, 620);

    if (res.cleared) {
      window.setTimeout(() => {
        setShowcase(buildTitleShowcaseBoard());
        setCombo(0);
      }, 550);
    }
  };

  const resetShowcase = () => {
    soundEngine.playClick();
    setShowcase(buildTitleShowcaseBoard());
    setExiting([]);
    setCombo(0);
  };

  return (
    <div className="min-h-dvh w-full drafting-canvas flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 lg:px-16">
      {/* Main asymmetric two-column stage */}
      <main className="flex-1 w-full max-w-[1140px] mx-auto flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-16 py-2">
        {/* Left column: Emblem, tagline, primary menu */}
        <section className="w-full lg:w-[44%] flex flex-col items-center lg:items-start text-center lg:text-left">
          <ArrowLogo className="mb-5" />

          <p className="text-base sm:text-[17px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-[38ch] mb-6">
            Clear every arrow with an open exit path. Read the grid, chain removals, and solve 120 handcrafted logic boards.
          </p>

          {/* Primary Play Action */}
          <div className="w-full max-w-[320px] flex flex-col gap-3">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                onPlay();
              }}
              className="w-full h-14 px-6 rounded-2xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold text-lg shadow-[0_6px_0_0_rgba(30,58,138,0.45)] active:translate-y-0.5 active:shadow-[0_3px_0_0_rgba(30,58,138,0.45)] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{completedCount > 0 ? `Play Level ${nextLevel}` : 'Play'}</span>
            </button>

            {/* Secondary menu actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  onOpenDaily();
                }}
                className="h-12 px-3 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{dailyCompleted ? 'Daily Done' : 'Daily Puzzle'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  onOpenLevels();
                }}
                className="h-12 px-3 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Grid3X3 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Levels</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  onOpenHowTo();
                }}
                className="h-11 px-3 rounded-xl bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playClick();
                  onOpenSettings();
                }}
                className="h-11 px-3 rounded-xl bg-transparent hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* Unboxed clean stats line (Zero-pill rule) */}
          <div className="mt-6 flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-muted)] tabular-nums">
            <span>
              <strong className="font-semibold text-[var(--text-primary)]">{completedCount}</strong>/{TOTAL_LEVELS} cleared
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-[var(--text-primary)]">{totalStars}</strong> stars
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-[var(--text-primary)]">{progress.currentStreak}</strong> streak
            </span>
          </div>
        </section>

        {/* Right column: Interactive live showcase puzzle board */}
        <section className="w-full max-w-[380px] sm:max-w-[420px] lg:max-w-[440px] flex flex-col items-center gap-3">
          <ArrowBoard
            board={showcase}
            exitingArrows={exiting}
            bumpedArrowId={bumpedId}
            blockerFlashId={flashId}
            particles={particles}
            compact
            showPathPreview
            onArrowClick={handleShowcaseClick}
            ariaLabel="Interactive preview puzzle board — click clear arrows to test"
          />
          <div className="w-full flex items-center justify-between px-1 text-xs text-[var(--text-muted)]">
            <span>Try tapping an open arrow</span>
            {showcase.arrows.length < 9 && (
              <button
                type="button"
                onClick={resetShowcase}
                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset preview
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Flat quiet control hint line */}
      <footer className="w-full text-center text-xs text-[var(--text-muted)] pt-2">
        Tap or Click Arrow · Z Undo · H Hint · R Restart · Esc Pause
      </footer>
    </div>
  );
};
