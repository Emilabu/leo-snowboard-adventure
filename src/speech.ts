import { VOICE_CLIPS } from "./voiceManifest";

type AudioContextCtor = typeof AudioContext;

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Resolve spoken text to a clip filename. */
export function resolveVoiceClip(text: string): string | null {
  const t = normalize(text);
  const exact = VOICE_CLIPS[t];
  if (exact) return exact;
  // Lines that include the player's name: use the Leo clip for Leo (any case),
  // otherwise a friendly generic clip.
  let m = /^Hi (.+)! Tap play to ride\.$/i.exec(t);
  if (m) {
    const isLeo = m[1]!.trim().toLowerCase() === "leo";
    return VOICE_CLIPS[isLeo ? "Hi Leo! Tap play to ride." : "Hi! Tap play to ride."] ?? null;
  }
  m = /^Great riding, (.+)! You earned a sticker!$/i.exec(t);
  if (m) {
    const isLeo = m[1]!.trim().toLowerCase() === "leo";
    return VOICE_CLIPS[isLeo ? "Great riding, Leo! You earned a sticker!" : "Great riding! You earned a sticker!"] ?? null;
  }
  return null;
}

/**
 * Plays pre-recorded neural voice clips through the Web Audio API.
 * The AudioContext is created/resumed inside the first user gesture (unlock),
 * after which clips triggered asynchronously from the game loop play reliably
 * on iPad Safari.
 */
export class Speech {
  enabled = true;
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private current: AudioBufferSourceNode | null = null;
  private token = 0;
  private pending: string | null = null;

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 1;
      this.gain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Call from a user gesture (pointerdown / touchstart / click). Safe to call repeatedly. */
  unlock(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state !== "running") {
      void ctx.resume().then(() => this.flushPending()).catch(() => undefined);
    }
    // Playing a silent buffer inside the gesture fully unlocks iOS audio.
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
    this.preloadAll();
  }

  private load(file: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(file);
    if (!p) {
      const ctx = this.ensure();
      if (!ctx) return Promise.resolve(null);
      p = fetch(`./audio/${file}`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => {
          this.buffers.delete(file);
          return null;
        });
      this.buffers.set(file, p);
    }
    return p;
  }

  private preloaded = false;
  private preloadAll(): void {
    if (this.preloaded) return;
    this.preloaded = true;
    const files = Array.from(new Set(Object.values(VOICE_CLIPS)));
    let i = 0;
    const next = (): void => {
      if (i >= files.length) return;
      const f = files[i++]!;
      void this.load(f).then(next, next);
    };
    for (let w = 0; w < 4; w++) next();
  }

  private flushPending(): void {
    if (this.pending && this.ctx?.state === "running") {
      const text = this.pending;
      this.pending = null;
      this.speak(text);
    }
  }

  speak(text: string): void {
    if (!this.enabled) return;
    const file = resolveVoiceClip(text);
    if (!file) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.stopCurrent();
    const myToken = ++this.token;
    if (ctx.state !== "running") {
      // Not unlocked yet (e.g. greeting before first tap): remember and play once unlocked.
      this.pending = text;
      void ctx.resume().then(() => this.flushPending()).catch(() => undefined);
      void this.load(file);
      return;
    }
    this.pending = null;
    void this.load(file).then((buffer) => {
      if (!buffer || myToken !== this.token || !this.enabled || !this.gain) return;
      if (ctx.state !== "running") {
        this.pending = text;
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.gain);
      src.onended = () => {
        if (this.current === src) this.current = null;
      };
      this.current = src;
      src.start(0);
    });
  }

  private stopCurrent(): void {
    if (this.current) {
      try {
        this.current.stop();
      } catch {
        /* already stopped */
      }
      this.current = null;
    }
  }

  stop(): void {
    this.token++;
    this.pending = null;
    this.stopCurrent();
  }
}
