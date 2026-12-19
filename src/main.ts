import "./style.css";
import { GameAudio } from "./audio";
import { buildRun } from "./education";
import { SnowboardGame } from "./game";
import { DEFAULT_SAVE, loadSave, nextSticker, writeSave } from "./save";
import { BOARDS, TRAILS } from "./shop";
import { Speech } from "./speech";
import type { BoardId, Mode, RunResult, SaveData, ThemeId, TrailId } from "./types";
import { GameUi } from "./ui";

const canvas = document.getElementById("scene") as HTMLCanvasElement;
const uiRoot = document.getElementById("ui") as HTMLElement;
const audio = new GameAudio();
const speech = new Speech();
const game = new SnowboardGame(canvas, audio);
let save = loadSave();
audio.setSfx(save.sfx);
audio.setMusic(save.music);
speech.enabled = save.voice;

function persist(): void {
  writeSave(save);
  audio.setSfx(save.sfx);
  audio.setMusic(save.music);
  speech.enabled = save.voice;
  if (!save.voice) speech.stop();
  game.applySave(save);
}

function speak(text: string): void {
  if (save.voice) speech.speak(text);
}

function unlock(): void {
  audio.unlock();
  speech.unlock();
}

function goHome(): void {
  if (ui.screen === "ride" && game.starsRun > 0) {
    save.stars += game.starsRun;
    persist();
  }
  game.stopRun();
  speech.stop();
  ui.showHome(save);
  speak(`Hi ${save.name}! Tap play to ride.`);
}

function startRide(): void {
  unlock();
  const tasks = buildRun(save.mode, save.difficulty, save.runs);
  ui.showRide();
  game.startRun(save, tasks);
}

function buyBoard(id: BoardId): void {
  const item = BOARDS.find((b) => b.id === id);
  if (!item) return;
  if (save.unlockedBoards.includes(id)) {
    save.board = id;
  } else if (save.stars >= item.cost) {
    save.stars -= item.cost;
    save.unlockedBoards.push(id);
    save.board = id;
    speak(`${item.name} unlocked!`);
  } else {
    speak("Collect more stars to unlock that board!");
  }
  persist();
  ui.showGarage(save);
}

function buyTrail(id: TrailId): void {
  const item = TRAILS.find((t) => t.id === id);
  if (!item) return;
  if (save.unlockedTrails.includes(id)) {
    save.trail = id;
  } else if (save.stars >= item.cost) {
    save.stars -= item.cost;
    save.unlockedTrails.push(id);
    save.trail = id;
    speak(`${item.name} unlocked!`);
  } else {
    speak("Collect more stars to unlock that trail!");
  }
  persist();
  ui.showGarage(save);
}

const ui = new GameUi(uiRoot, {
  onPlay: () => startRide(),
  onHome: () => goHome(),
  onHear: () => {
    const state = game.debugState();
    const current = state.current as { speak?: string } | null;
    speak(current?.speak ?? "Slide your finger to carve. Tap in the air for tricks!");
  },
  onMode: (mode: Mode) => {
    save.mode = mode;
    persist();
    ui.showHome(save);
    speak(ui.modeSpeech(mode));
  },
  onTheme: (theme: ThemeId) => {
    save.theme = theme;
    persist();
    ui.showHome(save);
    speak(theme === "sunny" ? "Sunny Powder Peak!" : theme === "sunset" ? "Sunset Ridge!" : "Aurora Night!");
  },
  onGarage: () => {
    game.stopRun();
    ui.showGarage(save);
    speak("This is the garage. Spend stars on boards and trails!");
  },
  onStickers: () => {
    game.stopRun();
    ui.showStickers(save);
    speak("Your stickers!");
  },
  onGrownups: () => {
    game.stopRun();
    ui.showGrownups(save);
  },
  onBuyBoard: (id) => buyBoard(id),
  onBuyTrail: (id) => buyTrail(id),
  onSaveGrownups: (patch) => {
    if ("reset" in patch && (patch as { reset?: boolean }).reset) {
      save = { ...DEFAULT_SAVE, unlockedBoards: ["classic"], unlockedTrails: ["spray"], stickers: [] };
      persist();
      goHome();
      return;
    }
    save = { ...save, ...patch };
    persist();
    goHome();
  },
  onReset: () => ui.showResetAsk(),
  onUnlockAudio: () => unlock(),
});

game.onHud = (hud) => ui.updateHud(hud);
game.onSpeak = (text) => speak(text);
game.onFinish = (partial) => {
  const sticker = nextSticker(save.runs);
  save.runs += 1;
  save.stars += partial.starsEarned;
  save.stickers.push(sticker);
  persist();
  const result: RunResult = { ...partial, sticker };
  ui.showCelebrate(save, result);
  speak(`Great riding, ${save.name}! You earned a sticker!`);
};

function resize(): void {
  game.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", resize);
resize();

let dragId: number | null = null;
let dragY = 0;
let lastTap = 0;

function isUiTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest("button, input, .panel, .card, .chip"));
}

window.addEventListener("pointerdown", (e) => {
  unlock();
  if (ui.screen !== "ride" || isUiTarget(e.target)) return;
  dragId = e.pointerId;
  dragY = e.clientY;
  game.setDest(e.clientX / window.innerWidth);
});

window.addEventListener("pointermove", (e) => {
  if (e.pointerId !== dragId || ui.screen !== "ride") return;
  game.setDest(e.clientX / window.innerWidth);
});

window.addEventListener("pointerup", (e) => {
  if (e.pointerId !== dragId) return;
  const dy = dragY - e.clientY;
  const now = performance.now();
  if (dy > 36 || now - lastTap < 280) game.tryTrick();
  else if (Math.abs(dy) < 12) game.tryTrick();
  lastTap = now;
  dragId = null;
});

for (const ev of ["touchstart", "touchend", "click", "keydown"] as const) {
  window.addEventListener(ev, () => unlock(), { passive: true, capture: true });
}

window.addEventListener("pointercancel", () => {
  dragId = null;
});

window.addEventListener("keydown", (e) => {
  if (ui.screen !== "ride") return;
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") game.nudge(-1);
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") game.nudge(1);
  if (e.key === " " || e.key === "ArrowUp") {
    e.preventDefault();
    game.tryTrick();
  }
});

uiRoot.addEventListener("pointerdown", (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  if (target.closest("#steer-l")) game.nudge(-1);
  if (target.closest("#steer-r")) game.nudge(1);
});

document.addEventListener("gesturestart", (e) => e.preventDefault());
document.addEventListener(
  "touchmove",
  (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(".panel, input")) e.preventDefault();
  },
  { passive: false },
);

let prev = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.033, (now - prev) / 1000);
  prev = now;
  game.update(dt);
  if (ui.screen === "ride" || ui.screen === "celebrate") game.renderRide();
  else game.renderHome(save);
  requestAnimationFrame(frame);
}

ui.showHome(save);
requestAnimationFrame(frame);

declare global {
  interface Window {
    leoDebug?: {
      save: () => SaveData;
      state: () => Record<string, unknown>;
      steer: (x: number) => void;
      trick: () => void;
      start: () => void;
      home: () => void;
    };
  }
}

window.leoDebug = {
  save: () => save,
  state: () => game.debugState(),
  steer: (x) => game.setDest(x),
  trick: () => game.tryTrick(),
  start: () => startRide(),
  home: () => goHome(),
};
