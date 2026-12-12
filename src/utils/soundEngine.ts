const MUTE_KEY = 'math_adventure_3d_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainVal = 0.14,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.tone(620, 0.06, 'triangle', 0, 0.08);
  }

  public playJump() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playStartGame() {
    this.tone(523.25, 0.14, 'triangle', 0, 0.14); // C5
    this.tone(659.25, 0.14, 'triangle', 0.1, 0.14); // E5
    this.tone(783.99, 0.16, 'triangle', 0.2, 0.15); // G5
    this.tone(1046.5, 0.32, 'triangle', 0.3, 0.16); // C6
  }

  public playCoinCollect() {
    this.tone(987.77, 0.09, 'sine', 0, 0.12); // B5
    this.tone(1318.51, 0.2, 'sine', 0.07, 0.13); // E6
  }

  public playCorrect() {
    this.tone(587.33, 0.12, 'triangle', 0, 0.14); // D5
    this.tone(739.99, 0.12, 'triangle', 0.09, 0.14); // F#5
    this.tone(880, 0.24, 'triangle', 0.18, 0.16); // A5
  }

  public playWrong() {
    this.tone(240, 0.16, 'sawtooth', 0, 0.07);
    this.tone(185, 0.25, 'sawtooth', 0.13, 0.07);
  }

  public playUnlockRealm() {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.18, 'triangle', idx * 0.08, 0.13);
    });
  }

  public playBossVictory() {
    const melody = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.24, t: 0.36 },
      { f: 880, d: 0.14, t: 0.56 },
      { f: 1046.5, d: 0.45, t: 0.7 },
    ];
    melody.forEach((m) => this.tone(m.f, m.d, 'triangle', m.t, 0.16));
  }
}

export const soundEngine = new SoundEngine();
