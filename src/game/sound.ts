/**
 * Lightweight procedural Web Audio API sound & ambient music engine.
 * Zero external audio files required — works offline and on shared hosting.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delaySec = 0
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 0.055, 'triangle', 0.07, 360);
  }

  public playArrowExit(combo = 0): void {
    // Crisp rising pentatonic chime that feels delicious when chaining clears
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const idx = Math.min(combo, scale.length - 1);
    const freq = scale[idx] * (0.98 + Math.random() * 0.04);
    this.playTone(freq, 0.16, 'sine', 0.12, freq * 1.18);
    this.playTone(freq * 1.5, 0.11, 'triangle', 0.045, freq * 1.75, 0.02);
  }

  public playBlocked(): void {
    // Muted wooden knock
    this.playTone(170, 0.09, 'triangle', 0.14, 92);
    this.playTone(135, 0.08, 'sine', 0.08, 74, 0.035);
  }

  public playUndo(): void {
    this.playTone(460, 0.1, 'sine', 0.07, 310);
  }

  public playHint(): void {
    this.playTone(659.25, 0.16, 'sine', 0.08);
    this.playTone(987.77, 0.24, 'triangle', 0.06, undefined, 0.07);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.34, 'sine', 0.11, undefined, i * 0.075);
      this.playTone(n * 0.5, 0.38, 'triangle', 0.04, undefined, i * 0.075);
    });
  }

  public playGameOver(): void {
    const notes = [329.63, 293.66, 246.94];
    notes.forEach((n, i) => {
      this.playTone(n, 0.32, 'triangle', 0.09, n * 0.94, i * 0.12);
    });
  }

  public startMusic(): void {
    if (!this.musicEnabled || typeof window === 'undefined') return;
    if (this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.035;
      this.musicGain.connect(ctx.destination);
    }

    // Gentle lo-fi ambient pentatonic arpeggio loop
    const pattern = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 220.0];
    const playStep = () => {
      if (!this.musicEnabled || !this.ctx || !this.musicGain || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const freq = pattern[this.musicStep % pattern.length];
      this.musicStep++;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.5, now + 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.4);
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 1150);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
