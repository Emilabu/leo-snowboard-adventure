export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private musicTimer = 0;
  private musicStep = 0;
  private lastSwish = 0;
  sfxOn = true;
  musicOn = true;
  unlocked = false;

  unlock(): void {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
    this.unlocked = true;
    if (this.musicOn) this.startMusic();
  }

  setSfx(on: boolean): void {
    this.sfxOn = on;
    if (this.sfxGain) this.sfxGain.gain.value = on ? 0.9 : 0;
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (this.musicGain) this.musicGain.gain.value = on ? 0.16 : 0;
    if (on && this.unlocked) this.startMusic();
  }

  swish(intensity: number): void {
    if (!this.sfxOn || intensity < 0.18) return;
    const now = performance.now();
    if (now - this.lastSwish < 90) return;
    this.lastSwish = now;
    this.noiseBurst(0.12, 900 + intensity * 1400, 0.08 + intensity * 0.08, "bandpass");
  }

  chime(combo: number): void {
    const base = 620 + Math.min(combo, 12) * 38;
    this.tone(base, 0.12, "sine", 0.18);
    this.tone(base * 1.5, 0.16, "triangle", 0.08, 0.04);
  }

  whoosh(): void {
    this.noiseBurst(0.28, 500, 0.16, "lowpass", 1800);
    this.tone(240, 0.22, "sawtooth", 0.05);
  }

  fanfare(): void {
    this.tone(523, 0.12, "square", 0.08);
    this.tone(659, 0.12, "square", 0.08, 0.1);
    this.tone(784, 0.18, "square", 0.1, 0.2);
    this.tone(1046, 0.28, "triangle", 0.1, 0.32);
  }

  boost(): void {
    this.noiseBurst(0.35, 400, 0.18, "highpass");
    this.slide(220, 880, 0.32, 0.1);
  }

  boing(): void {
    this.slide(420, 140, 0.28, 0.16);
    this.tone(180, 0.18, "sine", 0.1, 0.08);
  }

  success(): void {
    this.tone(523, 0.1, "triangle", 0.12);
    this.tone(659, 0.1, "triangle", 0.12, 0.08);
    this.tone(784, 0.12, "triangle", 0.12, 0.16);
    this.tone(1046, 0.22, "sine", 0.14, 0.24);
  }

  miss(): void {
    this.tone(330, 0.16, "sine", 0.1);
    this.tone(262, 0.2, "sine", 0.08, 0.12);
  }

  fireworks(): void {
    for (let i = 0; i < 7; i++) {
      this.noiseBurst(0.18, 800 + i * 200, 0.1, "bandpass", 0, i * 0.12);
      this.tone(500 + i * 80, 0.16, "triangle", 0.07, i * 0.12);
    }
  }

  tick(): void {
    if (!this.musicOn || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    if (ctx.currentTime < this.musicTimer) return;
    const melody = [523, 659, 784, 659, 587, 698, 880, 698, 523, 587, 659, 784, 880, 784, 659, 587];
    const note = melody[this.musicStep % melody.length] ?? 523;
    this.musicStep += 1;
    this.musicTimer = ctx.currentTime + 0.28;
    this.musicNote(note, 0.22);
    if (this.musicStep % 4 === 0) this.musicNote(note / 2, 0.26, 0.05);
  }

  private startMusic(): void {
    const ctx = this.ensure();
    this.musicTimer = ctx.currentTime + 0.05;
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(ctx.destination);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = this.sfxOn ? 0.9 : 0;
      this.sfxGain.connect(this.master);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.16 : 0;
      this.musicGain.connect(this.master);
      this.noise = this.makeNoise(ctx);
    }
    return this.ctx;
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    if (!this.sfxOn) return;
    const ctx = this.ensure();
    if (!this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private slide(from: number, to: number, dur: number, vol: number): void {
    if (!this.sfxOn) return;
    const ctx = this.ensure();
    if (!this.sfxGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(
    dur: number,
    freq: number,
    vol: number,
    type: BiquadFilterType,
    freqEnd = 0,
    delay = 0,
  ): void {
    if (!this.sfxOn || !this.noise) {
      if (!this.sfxOn) return;
    }
    const ctx = this.ensure();
    if (!this.sfxGain || !this.noise) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private musicNote(freq: number, dur: number, vol = 0.09): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
