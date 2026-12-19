import { GameAudio } from "./audio";
import {
  drawObject,
  drawParticles,
  drawPenguin,
  drawRider,
  drawSky,
  drawSlope,
  drawSnowfall,
  drawSpeedLines,
  project,
  type View,
} from "./draw";
import { THEMES } from "./themes";
import type {
  BoardId,
  GateTask,
  HudState,
  Particle,
  RidePhase,
  RunResult,
  SaveData,
  SpeedId,
  ThemeId,
  TrailId,
  TrickId,
  WorldObj,
} from "./types";

const GATE_COUNT = 9;
const TRICKS: TrickId[] = ["spin", "grab", "flip"];
const TRICK_NAMES: Record<TrickId, string> = {
  spin: "360 Spin!",
  grab: "Cool Grab!",
  flip: "Backflip!",
};

function speedValue(id: SpeedId): number {
  switch (id) {
    case "chill":
      return 16.5;
    case "fast":
      return 23.2;
    case "turbo":
      return 30.5;
    default: {
      const _never: never = id;
      return _never;
    }
  }
}

function gateApproach(id: SpeedId): number {
  switch (id) {
    case "chill":
      return 4.3;
    case "fast":
      return 3.15;
    case "turbo":
      return 2.45;
    default: {
      const _never: never = id;
      return _never;
    }
  }
}

export class SnowboardGame {
  view: View = { w: 800, h: 600, horizon: 210, playerY: 470, maxZ: 78 };
  time = 0;
  riding = false;
  phase: RidePhase = "intro";
  playerX = 0.5;
  destX = 0.5;
  vx = 0;
  lean = 0;
  air = 0;
  vy = 0;
  trick: TrickId | null = null;
  trickT = 0;
  trickIndex = 0;
  boostT = 0;
  wobbleT = 0;
  invuln = 0;
  distance = 0;
  speed = 23.2;
  baseSpeed = 23.2;
  objects: WorldObj[] = [];
  particles: Particle[] = [];
  tasks: GateTask[] = [];
  gateIndex = 0;
  phaseTimer = 0;
  actionLeft = 0;
  spawnAcc = 0;
  starsRun = 0;
  combo = 0;
  collected = 0;
  tricksDone = 0;
  gatesCorrect = 0;
  cheer = "";
  trickName = "";
  prompt = "";
  face = "";
  word = "";
  filled = 0;
  currentGate: GateTask | null = null;
  finishArmed = false;
  megaT = 0;
  shake = 0;
  nextId = 1;
  themeId: ThemeId = "sunny";
  board: BoardId = "classic";
  trail: TrailId = "spray";
  onHud: ((hud: HudState) => void) | null = null;
  onFinish: ((result: Omit<RunResult, "sticker">) => void) | null = null;
  onSpeak: ((text: string) => void) | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private audio: GameAudio,
  ) {}

  resize(w: number, h: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    const g = this.canvas.getContext("2d");
    if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.view.w = w;
    this.view.h = h;
    this.view.horizon = Math.max(120, h * (w > h ? 0.28 : 0.24));
    this.view.playerY = h * (w > h ? 0.78 : 0.74);
    this.view.maxZ = 78;
  }

  applySave(save: SaveData): void {
    this.themeId = save.theme;
    this.board = save.board;
    this.trail = save.trail;
    this.baseSpeed = speedValue(save.speed);
    this.speed = this.baseSpeed;
  }

  startRun(save: SaveData, tasks: GateTask[]): void {
    this.applySave(save);
    this.riding = true;
    this.phase = "intro";
    this.playerX = 0.5;
    this.destX = 0.5;
    this.vx = 0;
    this.lean = 0;
    this.air = 0;
    this.vy = 0;
    this.trick = null;
    this.boostT = 0;
    this.wobbleT = 0;
    this.distance = 0;
    this.objects = [];
    this.particles = [];
    this.tasks = tasks;
    this.gateIndex = 0;
    this.phaseTimer = 1.4;
    this.actionLeft = 0;
    this.starsRun = 0;
    this.combo = 0;
    this.collected = 0;
    this.tricksDone = 0;
    this.gatesCorrect = 0;
    this.cheer = "Let's ride!";
    this.trickName = "";
    this.currentGate = null;
    this.finishArmed = false;
    this.megaT = 0;
    this.prompt = "Collect stars and hit the ramps!";
    this.face = "⭐";
    this.word = "";
    this.filled = 0;
    this.spawnStarCurve(0.35, 10);
    this.emitHud();
    this.onSpeak?.("Let's ride! Collect stars, jump the ramps, and zoom through the gates!");
  }

  stopRun(): void {
    this.riding = false;
    this.objects = [];
    this.currentGate = null;
  }

  setDest(x: number): void {
    this.destX = Math.min(0.86, Math.max(0.14, x));
  }

  nudge(dir: -1 | 1): void {
    this.setDest(this.playerX + dir * 0.22);
  }

  tryTrick(): void {
    if (!this.riding) return;
    if (this.air > 8 || this.phase === "mega") {
      if (this.trick && this.trickT < 0.85) return;
      const trick = TRICKS[this.trickIndex % TRICKS.length] ?? "spin";
      this.trickIndex += 1;
      this.trick = trick;
      this.trickT = 0;
      this.trickName = TRICK_NAMES[trick];
      this.tricksDone += 1;
      this.combo += 1;
      this.starsRun += 2;
      this.audio.fanfare();
      this.burstStars(this.screenX(), this.view.playerY - this.air - 40, 14);
      this.cheer = this.trickName;
      this.emitHud();
    }
  }

  update(dt: number): void {
    this.time += dt;
    this.audio.tick();
    if (!this.riding) {
      this.updateParticles(dt);
      return;
    }

    const boosting = this.boostT > 0;
    this.speed = this.baseSpeed * (boosting ? 1.62 : 1) * (this.wobbleT > 0.45 ? 0.72 : 1);
    if (this.phase !== "mega" && this.phase !== "done") this.distance += this.speed * dt;

    this.vx += (this.destX - this.playerX) * 18 * dt;
    this.vx *= Math.exp(-dt * 8);
    this.playerX += this.vx * dt * 6.5;
    this.playerX = Math.min(0.88, Math.max(0.12, this.playerX));
    this.lean += ((this.destX - this.playerX) * 2.4 + this.vx * 0.8 - this.lean) * Math.min(1, dt * 10);

    if (this.air > 0 || this.vy > 0) {
      this.vy -= 980 * dt * 0.085;
      this.air += this.vy * dt * 18;
      if (this.air <= 0) {
        this.air = 0;
        this.vy = 0;
        this.trick = null;
        this.puff(this.screenX(), this.view.playerY, 10);
      }
    }
    if (this.trick) {
      this.trickT += dt * 1.35;
      if (this.trickT >= 1) this.trick = null;
    }
    if (this.boostT > 0) this.boostT -= dt;
    if (this.wobbleT > 0) this.wobbleT -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.trickName && this.trickT === 0 && !this.trick) this.trickName = "";

    this.audio.swish(Math.abs(this.lean) + Math.abs(this.vx));
    if (Math.abs(this.lean) > 0.18 && this.air <= 0) this.carveSpray();

    this.direct(dt);
    this.moveObjects(dt);
    this.collide();
    this.updateParticles(dt);
    this.emitHud();
  }

  renderHome(save: SaveData): void {
    const g = this.canvas.getContext("2d");
    if (!g) return;
    const theme = THEMES[save.theme];
    drawSky(g, this.view, theme, this.time, 0.5);
    drawSlope(g, this.view, theme, this.time, 8, 0.5);
    drawSnowfall(g, this.view, this.time, theme.night);
    const portrait = this.view.w <= this.view.h;
    const homeY = this.view.h * (portrait ? 0.54 : 0.57);
    const m = Math.min(this.view.w, this.view.h);
    drawRider(g, this.view.w * (portrait ? 0.2 : 0.27), homeY, m * (portrait ? 0.3 : 0.36), 0.08, 0, null, 0, save.board, 0, save.trail, this.time);
    drawPenguin(g, this.view.w * (portrait ? 0.8 : 0.74), homeY + 6, m / (portrait ? 240 : 200), this.time);
    drawParticles(g, this.particles);
  }

  renderRide(): void {
    const g = this.canvas.getContext("2d");
    if (!g) return;
    const theme = THEMES[this.themeId];
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
    drawSky(g, this.view, theme, this.time, this.playerX);
    drawSlope(g, this.view, theme, this.time, this.speed, this.playerX);
    const sorted = [...this.objects].sort((a, b) => b.z - a.z);
    for (const obj of sorted) drawObject(g, this.view, obj, this.time);
    const size = Math.min(this.view.h * 0.36, this.view.w * 0.42);
    drawRider(
      g,
      this.screenX(),
      this.view.playerY,
      size,
      this.lean,
      this.air,
      this.trick,
      this.trickT,
      this.board,
      this.wobbleT,
      this.trail,
      this.time,
    );
    if (this.boostT > 0) drawSpeedLines(g, this.view, this.time);
    drawSnowfall(g, this.view, this.time, theme.night);
    drawParticles(g, this.particles);
    g.restore();
  }

  debugState(): Record<string, unknown> {
    return {
      riding: this.riding,
      phase: this.phase,
      playerX: this.playerX,
      air: this.air,
      gateIndex: this.gateIndex,
      starsRun: this.starsRun,
      combo: this.combo,
      objects: this.objects.map((o) => ({ kind: o.kind, x: o.x, z: o.z, taken: o.taken, answer: o.gate?.answer })),
      current: this.currentGate,
    };
  }

  private direct(dt: number): void {
    switch (this.phase) {
      case "intro":
        this.phaseTimer -= dt;
        this.spawnAcc += dt;
        if (this.spawnAcc > 0.28) {
          this.spawnAcc = 0;
          this.spawnStarCurve(0.5 + Math.sin(this.time * 1.4) * 0.18, 1);
        }
        if (this.phaseTimer <= 0) this.beginAction();
        break;
      case "action":
        this.actionLeft -= dt;
        this.spawnAcc += dt;
        if (this.spawnAcc > 0.22) {
          this.spawnAcc = 0;
          this.spawnActionBit();
        }
        if (this.actionLeft <= 0) this.beginGate(false);
        break;
      case "gate":
      case "retry":
        break;
      case "finish":
        break;
      case "mega":
        this.megaT += dt;
        if (this.megaT > 0.2 && this.megaT < 1.6 && Math.random() < 0.4) {
          this.confetti();
        }
        if (this.megaT > 2.3) {
          this.phase = "done";
          this.riding = false;
          this.onFinish?.({
            starsEarned: this.starsRun + 12,
            gatesCorrect: this.gatesCorrect,
            gatesTotal: this.tasks.length,
            tricks: this.tricksDone,
            collected: this.collected,
          });
        }
        break;
      case "done":
        break;
      default: {
        const _never: never = this.phase;
        return _never;
      }
    }
  }

  private beginAction(): void {
    this.phase = "action";
    this.actionLeft = this.gateIndex === 0 ? 3.4 : 4.1;
    this.spawnAcc = 0;
    this.prompt = "Carve the stars!";
    this.face = "⭐";
    this.word = "";
    this.cheer = this.combo > 1 ? `Combo x${this.combo}!` : "Woohoo!";
  }

  private beginGate(retry: boolean): void {
    const task = this.tasks[this.gateIndex];
    if (!task) {
      this.beginFinish();
      return;
    }
    this.currentGate = task;
    this.phase = retry ? "retry" : "gate";
    const z = this.baseSpeed * (retry ? 2.35 : gateApproach(this.speedId()));
    this.objects.push({
      id: this.nextId++,
      kind: "gate",
      x: 0.5,
      z,
      taken: false,
      spin: 0,
      gate: task,
    });
    this.prompt = task.prompt;
    this.face = task.face;
    this.word = task.word;
    this.filled = task.filled;
    this.cheer = retry ? "Try again!" : "";
    this.onSpeak?.(retry ? `Almost! Try again. Look for ${task.answer}.` : task.speak);
    this.emitHud();
  }

  private beginFinish(): void {
    this.phase = "finish";
    this.finishArmed = true;
    this.prompt = "Finish line! Mega jump!";
    this.face = "🏁";
    this.objects.push({
      id: this.nextId++,
      kind: "finish",
      x: 0.5,
      z: this.baseSpeed * 3.2,
      taken: false,
      spin: 0,
    });
    this.onSpeak?.("Finish line! Get ready for a mega jump!");
  }

  private spawnActionBit(): void {
    const wave = 0.5 + Math.sin(this.distance * 0.09) * 0.22;
    this.objects.push({
      id: this.nextId++,
      kind: Math.random() < 0.78 ? "star" : "flake",
      x: wave,
      z: this.view.maxZ,
      taken: false,
      spin: Math.random() * 6,
    });
    if (Math.random() < 0.08) {
      this.objects.push({
        id: this.nextId++,
        kind: "ramp",
        x: 0.5 + (Math.random() - 0.5) * 0.28,
        z: this.view.maxZ,
        taken: false,
        spin: 0,
      });
    }
    if (Math.random() < 0.05) {
      this.objects.push({
        id: this.nextId++,
        kind: "boost",
        x: 0.5 + (Math.random() - 0.5) * 0.3,
        z: this.view.maxZ,
        taken: false,
        spin: 0,
      });
    }
    if (Math.random() < 0.045) {
      this.objects.push({
        id: this.nextId++,
        kind: Math.random() < 0.5 ? "snowman" : "snowball",
        x: 0.28 + Math.random() * 0.44,
        z: this.view.maxZ,
        taken: false,
        spin: Math.random() * 4,
      });
    }
  }

  private spawnStarCurve(center: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.objects.push({
        id: this.nextId++,
        kind: "star",
        x: center + Math.sin(i * 0.7) * 0.16,
        z: 18 + i * 6,
        taken: false,
        spin: i,
      });
    }
  }

  private moveObjects(dt: number): void {
    for (const obj of this.objects) {
      obj.z -= this.speed * dt;
      if (obj.kind === "snowball") obj.x += Math.sin(this.time * 2 + obj.spin) * dt * 0.08;
    }
    this.objects = this.objects.filter((o) => o.z > -8);
  }

  private collide(): void {
    for (const obj of this.objects) {
      if (obj.taken) continue;
      const dx = Math.abs(this.playerX - obj.x);
      switch (obj.kind) {
        case "gate":
          if (obj.z <= 1.4 && obj.z > -1.5) this.resolveGate(obj);
          break;
        case "finish":
          if (obj.z <= 1.6 && this.finishArmed) this.hitFinish(obj);
          break;
        case "star":
        case "flake":
          if (obj.z <= 3.2 && obj.z >= -1 && dx < 0.09 && this.air < 40) this.collect(obj);
          break;
        case "ramp":
          if (obj.z <= 3.2 && obj.z >= -1 && dx < 0.14 && this.air <= 1) this.hitRamp(obj);
          break;
        case "boost":
          if (obj.z <= 3.2 && obj.z >= -1 && dx < 0.16) this.hitBoost(obj);
          break;
        case "snowman":
        case "snowball":
          if (obj.z <= 3.2 && obj.z >= -1 && dx < 0.12 && this.air < 18 && this.invuln <= 0) this.hitObstacle(obj);
          break;
        default: {
          const _never: never = obj.kind;
          return _never;
        }
      }
    }
  }

  private collect(obj: WorldObj): void {
    obj.taken = true;
    this.collected += 1;
    this.combo += 1;
    this.starsRun += 1;
    this.audio.chime(this.combo);
    const p = project(this.view, obj.x, Math.max(0, obj.z));
    this.burstStars(p.x, p.y - 20, 6);
  }

  private hitRamp(obj: WorldObj): void {
    obj.taken = true;
    this.vy = 11.5;
    this.air = 2;
    this.audio.whoosh();
    this.cheer = "Tap for a trick!";
    this.puff(this.screenX(), this.view.playerY, 12);
    this.emitHud();
  }

  private hitBoost(obj: WorldObj): void {
    obj.taken = true;
    this.boostT = 1.45;
    this.shake = 0.25;
    this.audio.boost();
    this.cheer = "ZOOM!";
    this.starsRun += 2;
  }

  private hitObstacle(obj: WorldObj): void {
    obj.taken = true;
    this.wobbleT = 0.85;
    this.invuln = 1;
    this.combo = 0;
    this.audio.boing();
    this.cheer = "Boing!";
    this.puff(this.screenX(), this.view.playerY, 16);
    this.shake = 0.2;
  }

  private resolveGate(obj: WorldObj): void {
    const task = obj.gate;
    if (!task || obj.taken) return;
    obj.taken = true;
    const left = Math.abs(this.playerX - 0.28);
    const right = Math.abs(this.playerX - 0.72);
    const hitLane = left < right ? 0 : 1;
    const close = Math.min(left, right) < 0.22;
    const correct = close && hitLane === task.lane;
    if (correct) {
      this.gatesCorrect += 1;
      this.combo += 2;
      this.starsRun += 5;
      this.boostT = 1.35;
      this.vy = 9.5;
      this.air = 2;
      this.audio.success();
      this.burstStars(this.screenX(), this.view.playerY - 50, 22);
      this.cheer = this.combo >= 6 ? `Streak x${this.combo}!` : "Great riding!";
      if (task.word) this.filled = task.filled + 1;
      this.onSpeak?.(task.word && task.filled === 2 ? `${task.word.toLowerCase()}! Well done!` : "Yes! Turbo boost!");
      this.gateIndex += 1;
      this.currentGate = null;
      this.objects = this.objects.filter((o) => o.kind !== "gate");
      if (this.gateIndex >= this.tasks.length) this.beginFinish();
      else this.beginAction();
    } else {
      this.combo = 0;
      this.wobbleT = 0.7;
      this.audio.miss();
      this.cheer = `Almost! Look for ${task.answer}!`;
      this.objects = this.objects.filter((o) => o.kind !== "gate");
      this.beginGate(true);
    }
  }

  private hitFinish(obj: WorldObj): void {
    obj.taken = true;
    this.finishArmed = false;
    this.phase = "mega";
    this.megaT = 0;
    this.vy = 16;
    this.air = 4;
    this.trick = "flip";
    this.trickT = 0;
    this.boostT = 1.8;
    this.audio.fireworks();
    this.audio.fanfare();
    this.confetti();
    this.cheer = "MEGA JUMP!";
    this.onSpeak?.("Mega jump! You did it!");
  }

  private speedId(): SpeedId {
    if (this.baseSpeed < 20) return "chill";
    if (this.baseSpeed > 27) return "turbo";
    return "fast";
  }

  private screenX(): number {
    return project(this.view, this.playerX, 0).x;
  }

  private carveSpray(): void {
    if (this.particles.length > 180) return;
    const x = this.screenX();
    this.particles.push({
      x: x - this.lean * 30,
      y: this.view.playerY + 28,
      vx: -this.lean * 80 + (Math.random() - 0.5) * 40,
      vy: -20 - Math.random() * 40,
      life: 0.35,
      max: 0.35,
      size: 3 + Math.random() * 4,
      color: "#ffffffdd",
      kind: "puff",
      rot: 0,
    });
  }

  private puff(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 160,
        vy: -Math.random() * 80,
        life: 0.45,
        max: 0.45,
        size: 4 + Math.random() * 6,
        color: "#ffffffee",
        kind: "puff",
        rot: 0,
      });
    }
  }

  private burstStars(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * (60 + Math.random() * 80),
        vy: Math.sin(a) * (60 + Math.random() * 80) - 30,
        life: 0.7,
        max: 0.7,
        size: 8,
        color: "#ffd23a",
        kind: "star",
        rot: Math.random(),
      });
    }
  }

  private confetti(): void {
    const colors = ["#ff4d6d", "#ffd23a", "#4cc9f0", "#8ac926", "#9b5de5", "#ffffff"];
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: Math.random() * this.view.w,
        y: -10,
        vx: (Math.random() - 0.5) * 40,
        vy: 80 + Math.random() * 80,
        life: 1.6,
        max: 1.6,
        size: 5,
        color: colors[i % colors.length] ?? "#fff",
        kind: "confetti",
        rot: Math.random() * 3,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      p.rot += dt * 4;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private emitHud(): void {
    this.onHud?.({
      prompt: this.prompt,
      face: this.face,
      word: this.word,
      filled: this.filled,
      gateIndex: this.gateIndex,
      gateTotal: GATE_COUNT,
      stars: this.starsRun,
      combo: this.combo,
      cheer: this.cheer,
      trickName: this.trickName,
      boosting: this.boostT > 0,
    });
  }
}
