import type { BoardId, Difficulty, Mode, SaveData, SpeedId, ThemeId, TrailId } from "./types";

const KEY = "leoPowder2";

export const STICKERS = ["🐻‍❄️", "🏅", "🦊", "🏆", "⛄", "🚀", "🦉", "🌈", "🐳", "🦖", "🌟", "🐯", "🐧", "🎿", "❄️", "🦁"];

export const DEFAULT_SAVE: SaveData = {
  name: "Leo",
  speed: "fast",
  difficulty: "age45",
  voice: true,
  sfx: true,
  music: true,
  stars: 0,
  runs: 0,
  stickers: [],
  unlockedBoards: ["classic"],
  unlockedTrails: ["spray"],
  board: "classic",
  trail: "spray",
  mode: "mix",
  theme: "sunny",
};

function isSpeed(v: unknown): v is SpeedId {
  return v === "chill" || v === "fast" || v === "turbo";
}
function isDiff(v: unknown): v is Difficulty {
  return v === "age45" || v === "age56";
}
function isMode(v: unknown): v is Mode {
  return v === "mix" || v === "letters" || v === "numbers";
}
function isTheme(v: unknown): v is ThemeId {
  return v === "sunny" || v === "sunset" || v === "aurora";
}
function isBoard(v: unknown): v is BoardId {
  return v === "classic" || v === "rocket" || v === "dino" || v === "rainbow" || v === "penguin";
}
function isTrail(v: unknown): v is TrailId {
  return v === "spray" || v === "sparkles" || v === "rainbow" || v === "fire";
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE, unlockedBoards: ["classic"], unlockedTrails: ["spray"], stickers: [] };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const data: SaveData = {
      ...DEFAULT_SAVE,
      ...parsed,
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 12) : "Leo",
      speed: isSpeed(parsed.speed) ? parsed.speed : "fast",
      difficulty: isDiff(parsed.difficulty) ? parsed.difficulty : "age45",
      voice: parsed.voice !== false,
      sfx: parsed.sfx !== false,
      music: parsed.music !== false,
      stars: Math.max(0, Math.floor(Number(parsed.stars) || 0)),
      runs: Math.max(0, Math.floor(Number(parsed.runs) || 0)),
      stickers: Array.isArray(parsed.stickers) ? parsed.stickers.filter((s) => typeof s === "string") : [],
      unlockedBoards: Array.isArray(parsed.unlockedBoards)
        ? parsed.unlockedBoards.filter(isBoard)
        : ["classic"],
      unlockedTrails: Array.isArray(parsed.unlockedTrails)
        ? parsed.unlockedTrails.filter(isTrail)
        : ["spray"],
      board: isBoard(parsed.board) ? parsed.board : "classic",
      trail: isTrail(parsed.trail) ? parsed.trail : "spray",
      mode: isMode(parsed.mode) ? parsed.mode : "mix",
      theme: isTheme(parsed.theme) ? parsed.theme : "sunny",
    };
    if (!data.unlockedBoards.includes("classic")) data.unlockedBoards.unshift("classic");
    if (!data.unlockedTrails.includes("spray")) data.unlockedTrails.unshift("spray");
    if (!data.unlockedBoards.includes(data.board)) data.board = "classic";
    if (!data.unlockedTrails.includes(data.trail)) data.trail = "spray";
    return data;
  } catch {
    return { ...DEFAULT_SAVE, unlockedBoards: ["classic"], unlockedTrails: ["spray"], stickers: [] };
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode */
  }
}

export function nextSticker(runs: number): string {
  return STICKERS[runs % STICKERS.length] ?? "🌟";
}
