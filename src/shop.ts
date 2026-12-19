import type { BoardId, TrailId } from "./types";

export interface BoardItem {
  id: BoardId;
  name: string;
  cost: number;
  color: string;
  accent: string;
}

export interface TrailItem {
  id: TrailId;
  name: string;
  cost: number;
  emoji: string;
}

export const BOARDS: BoardItem[] = [
  { id: "classic", name: "Classic Teal", cost: 0, color: "#00cdd0", accent: "#ffffff" },
  { id: "rocket", name: "Rocket Board", cost: 20, color: "#ff3d4a", accent: "#ffd23a" },
  { id: "dino", name: "Dino Board", cost: 35, color: "#3dcc55", accent: "#1f7a32" },
  { id: "rainbow", name: "Rainbow Board", cost: 50, color: "#ff5ad5", accent: "#5ad0ff" },
  { id: "penguin", name: "Penguin Board", cost: 70, color: "#1b2a44", accent: "#ffb020" },
];

export const TRAILS: TrailItem[] = [
  { id: "spray", name: "Snow Spray", cost: 0, emoji: "❄️" },
  { id: "sparkles", name: "Sparkles", cost: 15, emoji: "✨" },
  { id: "rainbow", name: "Rainbow", cost: 30, emoji: "🌈" },
  { id: "fire", name: "Fire", cost: 45, emoji: "🔥" },
];

export function boardById(id: BoardId): BoardItem {
  return BOARDS.find((b) => b.id === id) ?? BOARDS[0]!;
}
