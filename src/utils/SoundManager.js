/**
 * Sound Manager for Callbreak
 * Uses Web Audio API for generated sounds (no external files needed)
 */
export class SoundManager {
  constructor() {
    this.enabled = true;
    this.volume = 0.5;
    this.audioContext = null;
    this._initAudioContext();
  }

  _initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
      this.enabled = false;
    }
  }

  setEnabled(enabled) { this.enabled = enabled; }
  setVolume(volume) { this.volume = Math.max(0, Math.min(1, volume)); }

  _playTone(frequency, duration, type = 'sine', volumeMult = 1) {
    if (!this.enabled || !this.audioContext) return;

    const ctx = this.audioContext;
    if (ctx.state === 'suspended') ctx.resume();

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gainNode.gain.value = this.volume * volumeMult;
    gainNode.gain.setValueAtTime(this.volume * volumeMult, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  }

  _playChord(frequencies, duration, type = 'sine') {
    frequencies.forEach(f => this._playTone(f, duration, type, 0.3));
  }

  // Game sounds
  playDeal() {
    // Quick ascending notes for dealing
    [262, 294, 330, 349, 392].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.1, 'sine', 0.3), i * 30);
    });
  }

  playCardPlay() {
    this._playTone(523, 0.1, 'square', 0.2);
  }

  playBid() {
    this._playTone(440, 0.15, 'sine', 0.3);
  }

  playTrickWin() {
    // Major chord
    this._playChord([523, 659, 784], 0.4);
  }

  playTrickLose() {
    // Descending minor
    [392, 349, 311].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.15, 'sine', 0.2), i * 80);
    });
  }

  playRoundWin() {
    // Happy fanfare
    const notes = [523, 587, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.2, 'triangle', 0.25), i * 60);
    });
  }

  playRoundLose() {
    // Sad descending
    [392, 370, 330, 294].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.2, 'sawtooth', 0.2), i * 100);
    });
  }

  playGameWin() {
    // Victory fanfare
    const melody = [
      [523, 0.15], [523, 0.15], [523, 0.15], [659, 0.3],
      [784, 0.15], [659, 0.15], [523, 0.15], [659, 0.15], [784, 0.6]
    ];
    let time = 0;
    melody.forEach(([f, d]) => {
      setTimeout(() => this._playTone(f, d, 'square', 0.3), time);
      time += d * 1000 + 20;
    });
  }

  playGameLose() {
    // Defeat sound
    [262, 247, 233, 220].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.4, 'sawtooth', 0.25), i * 200);
    });
  }

  playError() {
    this._playTone(200, 0.2, 'square', 0.3);
  }

  playClick() {
    this._playTone(800, 0.05, 'sine', 0.15);
  }

  playDragStart() {
    this._playTone(600, 0.05, 'sine', 0.1);
  }

  playDragDrop() {
    this._playTone(800, 0.08, 'sine', 0.15);
  }

  // Cleanup
  destroy() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

// Singleton instance
export const soundManager = new SoundManager();
export default SoundManager;