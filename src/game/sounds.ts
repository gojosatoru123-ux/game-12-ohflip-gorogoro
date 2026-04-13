export class SoundManager {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number, slide?: number) {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(slide, this.ctx.currentTime + duration);
    }

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playBounce() {
    // Low thud
    this.playTone(150, 'sine', 0.2, 0.3, 40);
  }

  playFlip() {
    // Short blip
    this.playTone(400 + Math.random() * 100, 'square', 0.05, 0.05, 800);
  }

  playPerfect() {
    // High chime
    this.playTone(880, 'sine', 0.4, 0.2, 1760);
    setTimeout(() => this.playTone(1320, 'sine', 0.4, 0.1, 2640), 50);
  }

  playMiss() {
    // Low buzz
    this.playTone(100, 'sawtooth', 0.5, 0.2, 20);
  }

  playGoal() {
    // Arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.3, 0.15, freq * 1.2), i * 100);
    });
  }
}

export const soundManager = new SoundManager();
