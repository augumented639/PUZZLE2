import React, { useMemo, useState } from 'react';
import { findBlocker, getArrowBounds, getExitRayCells } from '../game/engine';
import type { ArrowTile, Direction, PuzzleBoard } from '../game/types';

export interface ExitingArrow {
  arrow: ArrowTile;
  startedAt: number;
}

export interface ParticleDot {
  id: number;
  xPct: number;
  yPct: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
}

interface ArrowBoardProps {
  board: PuzzleBoard;
  exitingArrows?: ExitingArrow[];
  bumpedArrowId?: string | null;
  blockerFlashId?: string | null;
  hintArrowId?: string | null;
  undoArrowId?: string | null;
  particles?: ParticleDot[];
  showPathPreview?: boolean;
  disabled?: boolean;
  maxWidthClass?: string;
  compact?: boolean;
  onArrowClick: (arrowId: string) => void;
  ariaLabel?: string;
}

const DIR_COLORS: Record<Direction, { bg: string; hoverBg: string; border: string; shadow: string; hex: string }> = {
  up: {
    bg: 'bg-blue-600 dark:bg-blue-500',
    hoverBg: 'hover:bg-blue-700 dark:hover:bg-blue-400',
    border: 'border-blue-800/30 dark:border-blue-300/30',
    shadow: 'shadow-[0_3px_0_0_rgba(29,78,216,0.45)] dark:shadow-[0_3px_0_0_rgba(30,58,138,0.65)]',
    hex: '#2563EB',
  },
  right: {
    bg: 'bg-emerald-600 dark:bg-emerald-500',
    hoverBg: 'hover:bg-emerald-700 dark:hover:bg-emerald-400',
    border: 'border-emerald-800/30 dark:border-emerald-300/30',
    shadow: 'shadow-[0_3px_0_0_rgba(4,120,87,0.45)] dark:shadow-[0_3px_0_0_rgba(6,78,59,0.65)]',
    hex: '#059669',
  },
  down: {
    bg: 'bg-amber-500 dark:bg-amber-500',
    hoverBg: 'hover:bg-amber-600 dark:hover:bg-amber-400',
    border: 'border-amber-700/35 dark:border-amber-300/35',
    shadow: 'shadow-[0_3px_0_0_rgba(180,83,9,0.45)] dark:shadow-[0_3px_0_0_rgba(120,53,15,0.65)]',
    hex: '#D97706',
  },
  left: {
    bg: 'bg-rose-600 dark:bg-rose-500',
    hoverBg: 'hover:bg-rose-700 dark:hover:bg-rose-400',
    border: 'border-rose-800/30 dark:border-rose-300/30',
    shadow: 'shadow-[0_3px_0_0_rgba(190,18,60,0.45)] dark:shadow-[0_3px_0_0_rgba(136,19,55,0.65)]',
    hex: '#E11D48',
  },
};

const DIR_ROTATION: Record<Direction, number> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
};

const ArrowGlyph: React.FC<{ dir: Direction; isLong: boolean }> = ({ dir, isLong }) => {
  const color = dir === 'down' ? '#1E1B18' : '#FFFFFF';
  if (isLong) {
    const isHorizontal = dir === 'left' || dir === 'right';
    const rot = dir === 'up' ? 0 : dir === 'down' ? 180 : dir === 'right' ? 90 : 270;
    return (
      <svg
        viewBox={isHorizontal ? '0 0 80 36' : '0 0 36 80'}
        className={
          isHorizontal
            ? 'w-[76%] h-[56%] max-w-[96px] max-h-[38px] pointer-events-none'
            : 'w-[56%] h-[76%] max-w-[38px] max-h-[96px] pointer-events-none'
        }
        aria-hidden="true"
      >
        <g
          transform={
            isHorizontal
              ? `translate(40 18) rotate(${rot}) translate(-18 -40)`
              : `translate(18 40) rotate(${rot}) translate(-18 -40)`
          }
        >
          <line x1="18" y1="68" x2="18" y2="12" stroke={color} strokeWidth="4.6" strokeLinecap="round" />
          <path
            d="M8 22L18 11L28 22"
            fill="none"
            stroke={color}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  const rotation = DIR_ROTATION[dir];
  return (
    <svg
      viewBox="0 0 36 36"
      className="w-[62%] h-[62%] max-w-[44px] max-h-[44px] pointer-events-none"
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden="true"
    >
      <line x1="18" y1="27" x2="18" y2="10" stroke={color} strokeWidth="4.2" strokeLinecap="round" />
      <path
        d="M10 17L18 9L26 17"
        fill="none"
        stroke={color}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const ArrowBoard: React.FC<ArrowBoardProps> = ({
  board,
  exitingArrows = [],
  bumpedArrowId = null,
  blockerFlashId = null,
  hintArrowId = null,
  undoArrowId = null,
  particles = [],
  showPathPreview = true,
  disabled = false,
  maxWidthClass = 'max-w-[540px]',
  compact = false,
  onArrowClick,
  ariaLabel = 'Arrow Escape puzzle board',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const previewInfo = useMemo(() => {
    if (!showPathPreview || disabled || !hoveredId) return null;
    const arrow = board.arrows.find((a) => a.id === hoveredId);
    if (!arrow) return null;
    const blocker = findBlocker(board, arrow.id);
    const fullRay = getExitRayCells(board, arrow);
    const rayCells: Array<{ row: number; col: number }> = [];
    for (const c of fullRay) {
      if (blocker && c.row === blocker.row && c.col === blocker.col) break;
      rayCells.push(c);
    }
    return {
      arrowId: arrow.id,
      blocked: blocker !== null,
      rayCells,
    };
  }, [board, hoveredId, showPathPreview, disabled]);

  const gapPx = compact ? 8 : board.cols >= 8 ? 5 : board.cols >= 7 ? 6 : 8;
  const paddingPx = compact ? 14 : board.cols >= 8 ? 12 : 16;
  const radiusClass = board.cols >= 7 ? 'rounded-lg' : 'rounded-xl';

  const renderTile = (arrow: ArrowTile, isExiting: boolean) => {
    const bounds = getArrowBounds(arrow);
    const style = DIR_COLORS[arrow.dir];
    const isBumped = bumpedArrowId === arrow.id;
    const isBlocker = blockerFlashId === arrow.id;
    const isHint = hintArrowId === arrow.id && !isExiting;
    const isUndo = undoArrowId === arrow.id && !isExiting;

    const animClass = isExiting
      ? `animate-exit-${arrow.dir}`
      : isBumped
        ? `animate-bump-${arrow.dir}`
        : isBlocker
          ? 'animate-blocker-flash'
          : isHint
            ? 'animate-hint-pulse ring-4 ring-sky-400 dark:ring-sky-300 ring-offset-2 ring-offset-[var(--board-bg)]'
            : isUndo
              ? 'animate-undo-pop'
              : '';

    const gridStyle: React.CSSProperties = {
      gridRow: `${bounds.minRow + 1} / span ${bounds.rowSpan}`,
      gridColumn: `${bounds.minCol + 1} / span ${bounds.colSpan}`,
    };

    const dirLabel = arrow.dir[0].toUpperCase() + arrow.dir.slice(1);
    const lengthLabel = arrow.length > 1 ? ' long' : '';

    return (
      <button
        key={isExiting ? `exit-${arrow.id}` : arrow.id}
        type="button"
        disabled={disabled || isExiting}
        style={gridStyle}
        aria-label={`${dirLabel}${lengthLabel} arrow at row ${bounds.minRow + 1}, column ${bounds.minCol + 1}`}
        data-arrow-id={arrow.id}
        data-arrow-dir={arrow.dir}
        onClick={(e) => {
          e.currentTarget.blur();
          onArrowClick(arrow.id);
        }}
        onMouseEnter={() => setHoveredId(arrow.id)}
        onMouseLeave={() => setHoveredId((prev) => (prev === arrow.id ? null : prev))}
        onFocus={() => setHoveredId(arrow.id)}
        onBlur={() => setHoveredId((prev) => (prev === arrow.id ? null : prev))}
        className={`arrow-tile relative flex items-center justify-center ${radiusClass} border ${style.bg} ${style.hoverBg} ${style.border} ${style.shadow} ${animClass} cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:ring-blue-500 select-none overflow-hidden`}
      >
        {/* Subtle top bevel specular highlight for crafted tile feel */}
        <span
          aria-hidden="true"
          className="absolute inset-x-1 top-1 h-[2px] rounded-full bg-white/30 pointer-events-none"
        />
        <ArrowGlyph dir={arrow.dir} isLong={arrow.length > 1} />
        {isHint && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-white border-2 border-blue-700"
          />
        )}
      </button>
    );
  };

  return (
    <div
      className={`relative w-full ${maxWidthClass} aspect-square mx-auto select-none`}
      data-testid="puzzle-board"
      data-rows={board.rows}
      data-cols={board.cols}
      data-arrows-remaining={board.arrows.length}
      role="group"
      aria-label={ariaLabel}
    >
      <div
        className="relative w-full h-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--board-bg)] shadow-[0_14px_38px_-14px_rgba(15,23,42,0.22)] dark:shadow-[0_18px_46px_-14px_rgba(0,0,0,0.65)] overflow-visible"
        style={{ padding: `${paddingPx}px` }}
      >
        {/* Background recessed grid cells */}
        <div
          className="absolute grid pointer-events-none"
          style={{
            inset: `${paddingPx}px`,
            gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${board.rows}, minmax(0, 1fr))`,
            gap: `${gapPx}px`,
          }}
        >
          {Array.from({ length: board.rows * board.cols }).map((_, idx) => {
            const r = Math.floor(idx / board.cols);
            const c = idx % board.cols;
            const isRay =
              previewInfo?.rayCells.some((rc) => rc.row === r && rc.col === c) ?? false;
            return (
              <div
                key={idx}
                className={`${radiusClass} transition-colors duration-150 ${
                  isRay
                    ? previewInfo?.blocked
                      ? 'bg-rose-500/20 dark:bg-rose-400/20'
                      : 'bg-emerald-500/22 dark:bg-emerald-400/20'
                    : 'bg-[var(--board-cell)]'
                }`}
              />
            );
          })}
        </div>

        {/* Active interactive layer (walls + arrows + exiting arrows) */}
        <div
          className="relative w-full h-full grid"
          style={{
            gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${board.rows}, minmax(0, 1fr))`,
            gap: `${gapPx}px`,
          }}
        >
          {board.walls.map((wall) => {
            const isFlashed = blockerFlashId === wall.id;
            return (
              <div
                key={wall.id}
                style={{ gridRow: wall.row + 1, gridColumn: wall.col + 1 }}
                aria-label={`Fixed stone blocker at row ${wall.row + 1}, column ${wall.col + 1}`}
                className={`relative ${radiusClass} bg-slate-500/90 dark:bg-slate-600 border border-slate-700/40 dark:border-slate-400/25 flex items-center justify-center shadow-inner ${
                  isFlashed ? 'animate-blocker-flash' : ''
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-[46%] h-[46%] text-slate-200/75" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M8 8L16 16M16 8L8 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
            );
          })}

          {board.arrows.map((arrow) => renderTile(arrow, false))}
          {exitingArrows.map((ex) => renderTile(ex.arrow, true))}
        </div>

        {/* Lightweight exit burst particles */}
        {particles.length > 0 && (
          <div className="absolute inset-0 overflow-visible pointer-events-none z-40">
            {particles.map((p) => (
              <span
                key={p.id}
                className="particle-burst absolute w-2.5 h-2.5 rounded-sm"
                style={
                  {
                    left: `${p.xPct}%`,
                    top: `${p.yPct}%`,
                    backgroundColor: p.color,
                    '--dx': `${p.dx}px`,
                    '--dy': `${p.dy}px`,
                    '--rot': `${p.rot}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
