import React from 'react';
import { X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
  onStartPlaying: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  onClose,
  onStartPlaying,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label="How to play Arrow Escape"
    >
      <div className="animate-modal-in w-full max-w-[460px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="w-9 h-9 rounded-lg hover:bg-[var(--bg-surface-muted)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[var(--text-secondary)] mb-5 leading-relaxed">
          Clear every arrow tile from the grid. An arrow can escape only when no other arrow or stone block sits in front of it along its direction.
        </p>

        {/* Visual rule examples */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3.5 text-center">
            <svg viewBox="0 0 110 56" className="w-full h-14 mx-auto mb-2" aria-hidden="true">
              <rect x="6" y="10" width="36" height="36" rx="8" fill="#059669" />
              <path d="M16 28H31M25 22L31 28L25 34" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <line x1="48" y1="28" x2="98" y2="28" stroke="#059669" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
              <path d="M93 23L99 28L93 33" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Clear Path</div>
            <div className="text-[11px] text-[var(--text-muted)]">Exits smoothly off the board</div>
          </div>

          <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3.5 text-center">
            <svg viewBox="0 0 110 56" className="w-full h-14 mx-auto mb-2" aria-hidden="true">
              <rect x="6" y="10" width="36" height="36" rx="8" fill="#2563EB" />
              <path d="M16 28H31M25 22L31 28L25 34" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <line x1="46" y1="28" x2="62" y2="28" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="4 4" strokeLinecap="round" />
              <rect x="66" y="10" width="36" height="36" rx="8" fill="#64748B" />
              <path d="M76 20L92 36M92 20L76 36" stroke="#E2E8F0" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400">Blocked Path</div>
            <div className="text-[11px] text-[var(--text-muted)]">Clear the blocker first</div>
          </div>
        </div>

        <ul className="space-y-2.5 text-sm text-[var(--text-secondary)] mb-6">
          <li className="flex gap-2.5">
            <span className="font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">01.</span>
            <span>Every puzzle is guaranteed solvable. Start with open outer arrows to open lanes inside.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">02.</span>
            <span>Long 2-cell arrows move along their pointing direction just like single tiles.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">03.</span>
            <span>Fixed stone blocks never move—route arrows around them.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">04.</span>
            <span>Earn 3 stars with zero blocked taps, zero hints, and a brisk clear time.</span>
          </li>
        </ul>

        <div className="rounded-xl bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] mb-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span><strong className="text-[var(--text-primary)]">Z</strong> Undo</span>
          <span aria-hidden="true">·</span>
          <span><strong className="text-[var(--text-primary)]">H</strong> Hint</span>
          <span aria-hidden="true">·</span>
          <span><strong className="text-[var(--text-primary)]">R</strong> Restart</span>
          <span aria-hidden="true">·</span>
          <span><strong className="text-[var(--text-primary)]">M</strong> Mute</span>
          <span aria-hidden="true">·</span>
          <span><strong className="text-[var(--text-primary)]">Esc</strong> Pause</span>
        </div>

        <button
          type="button"
          onClick={onStartPlaying}
          className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold transition-colors cursor-pointer"
        >
          Got It — Let’s Play
        </button>
      </div>
    </div>
  );
};
