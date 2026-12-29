import React, { useState } from 'react';
import { Download, Moon, Music, Sun, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, description, checked, onToggle, icon }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0">
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-[var(--text-secondary)] shrink-0">{icon}</div>
      <div>
        <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
        <div className="text-xs text-[var(--text-muted)] leading-snug">{description}</div>
      </div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={onToggle}
      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
        checked ? 'bg-blue-700 dark:bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="animate-modal-in w-full max-w-[440px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg hover:bg-[var(--bg-surface-muted)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Switch */}
        <div className="mb-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
            Appearance
          </div>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-surface-muted)]">
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'light' })}
              className={`h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'dark' })}
              className={`h-10 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {/* Audio & Gameplay Toggles */}
        <div className="mb-5">
          <ToggleRow
            title="Sound Effects"
            description="Subtle chimes for exits, hints, and bumps"
            checked={settings.soundEnabled}
            onToggle={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
            icon={settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          />
          <ToggleRow
            title="Background Music"
            description="Soft ambient pentatonic loop"
            checked={settings.musicEnabled}
            onToggle={() => onUpdate({ musicEnabled: !settings.musicEnabled })}
            icon={<Music className="w-4 h-4" />}
          />
          <ToggleRow
            title="Relaxed Mode"
            description="Unlimited hearts — practice with zero game overs"
            checked={settings.relaxedMode}
            onToggle={() => onUpdate({ relaxedMode: !settings.relaxedMode })}
            icon={<span className="text-xs font-bold leading-none">∞</span>}
          />
          <ToggleRow
            title="Exit Path Preview"
            description="Show lane guide on hover or keyboard focus"
            checked={settings.showPathPreview}
            onToggle={() => onUpdate({ showPathPreview: !settings.showPathPreview })}
            icon={<span className="text-xs font-bold leading-none">→</span>}
          />
        </div>

        {/* Shared-hosting bundle download & policy links */}
        <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col gap-2.5">
          <a
            href="./arrow-escape-static.zip"
            download="arrow-escape-static.zip"
            className="w-full h-11 rounded-xl bg-[var(--bg-surface-muted)] hover:opacity-90 text-[var(--text-primary)] font-semibold text-sm flex items-center justify-center gap-2 transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>Download Shared-Hosting ZIP</span>
          </a>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full h-10 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Saved Progress</span>
            </button>
          ) : (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                Clear all levels, stars, and streaks?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-2 text-xs text-[var(--text-muted)]">
            <a href="./how-to-play.html" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
              Guide Page
            </a>
            <span aria-hidden="true">·</span>
            <a href="./privacy.html" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
