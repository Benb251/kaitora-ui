// KAITORA Synthesized WebAudio SFX Engine (East Asian pentatonic timber, zero external deps)

class KaitoraAudio {
  private ctx: AudioContext | null = null;
  public masterVolume = 0.8;
  public sfxVolume = 0.85;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private gainVal(base: number): number {
    return Math.max(0.0001, base * this.masterVolume * this.sfxVolume);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol = 0.14,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(this.gainVal(vol), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  hover() {
    // Delicate koto pluck harmonic
    this.playTone(659.25, 0.075, 'sine', 0.06, 0, 783.99);
  }

  click() {
    // Crisp wooden clack + subtle bronze overtone
    this.playTone(220, 0.06, 'triangle', 0.14, 0, 140);
    this.playTone(587.33, 0.09, 'sine', 0.08, 0.01, 659.25);
  }

  back() {
    this.playTone(440, 0.09, 'triangle', 0.11, 0, 293.66);
  }

  tab() {
    this.playTone(523.25, 0.08, 'triangle', 0.1, 0, 659.25);
  }

  error() {
    this.playTone(170, 0.18, 'sawtooth', 0.09, 0, 110);
  }

  upgrade() {
    // Ascending pentatonic chime burst (D5 - E5 - A5 - D6)
    const notes = [587.33, 659.25, 880.0, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.34, 'triangle', 0.12, i * 0.055);
      this.playTone(n * 2, 0.22, 'sine', 0.045, i * 0.055);
    });
  }

  enhanceForge() {
    // Deep taiko impact + shimmering metallic ring
    this.playTone(110, 0.35, 'sine', 0.25, 0, 52);
    this.playTone(440, 0.5, 'triangle', 0.12, 0.04, 880);
    this.playTone(1318.5, 0.65, 'sine', 0.09, 0.09);
    this.playTone(1760, 0.55, 'sine', 0.06, 0.14);
  }

  skillCast(slotIdx = 0) {
    const roots = [392, 523.25, 440, 587.33, 659.25];
    const base = roots[slotIdx % roots.length];
    this.playTone(base * 1.5, 0.18, 'sawtooth', 0.08, 0, base * 0.65);
    this.playTone(base * 2, 0.24, 'triangle', 0.1, 0.02, base * 2.5);
  }

  victory() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, i) => {
      this.playTone(n, 0.8, 'triangle', 0.13, i * 0.09);
      this.playTone(n * 0.5, 0.9, 'sine', 0.08, i * 0.09);
    });
  }

  defeat() {
    const notes = [392, 349.23, 293.66, 220];
    notes.forEach((n, i) => {
      this.playTone(n, 0.7, 'sine', 0.12, i * 0.14, n * 0.92);
    });
  }
}

export const sfx = new KaitoraAudio();
