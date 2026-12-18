// Lightweight Web Audio API synthesizer for soft hospital ambient background music.
// Zero external audio network requests; activates strictly on user interaction.

const CHORD_FREQS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [196.0, 246.94, 293.66, 329.63], // G6
];

class AmbientCinemaAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private chordIndex = 0;
  private active = false;

  public isPlaying(): boolean {
    return this.active;
  }

  public start(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.06, now, 0.7);

    if (!this.active) {
      this.active = true;
      this.playNextChord();
      this.timerId = window.setInterval(() => {
        if (this.active) this.playNextChord();
      }, 4200);
    }

    return true;
  }

  public stop(): void {
    this.active = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.35);
    }
  }

  private playNextChord(): void {
    if (!this.ctx || !this.masterGain || !this.active) return;

    const notes = CHORD_FREQS[this.chordIndex % CHORD_FREQS.length];
    this.chordIndex += 1;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.connect(this.masterGain);

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const startOffset = idx * 0.14;
      noteGain.gain.setValueAtTime(0.0001, now + startOffset);
      noteGain.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.18, now + startOffset + 1.1);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 4.3);

      osc.connect(noteGain);
      noteGain.connect(filter);

      osc.start(now + startOffset);
      osc.stop(now + 4.4);
    });
  }
}

export const ambientCinemaAudio = new AmbientCinemaAudio();
