export type Screen =
  | "home"
  | "ride"
  | "garage"
  | "stickers"
  | "grownups"
  | "reset"
  | "celebrate";

export type Mode = "mix" | "letters" | "numbers";
export type SpeedId = "chill" | "fast" | "turbo";
export type Difficulty = "age45" | "age56";
export type ThemeId = "sunny" | "sunset" | "aurora";
export type BoardId = "classic" | "rocket" | "dino" | "rainbow" | "penguin";
export type TrailId = "spray" | "sparkles" | "rainbow" | "fire";
export type TrickId = "spin" | "grab" | "flip";
export type ObjKind =
  | "star"
  | "flake"
  | "ramp"
  | "boost"
  | "snowman"
  | "snowball"
  | "gate"
  | "finish";
export type RidePhase =
  | "intro"
  | "action"
  | "gate"
  | "retry"
  | "finish"
  | "mega"
  | "done";

export interface SaveData {
  name: string;
  speed: SpeedId;
  difficulty: Difficulty;
  voice: boolean;
  sfx: boolean;
  music: boolean;
  stars: number;
  runs: number;
  stickers: string[];
  unlockedBoards: BoardId[];
  unlockedTrails: TrailId[];
  board: BoardId;
  trail: TrailId;
  mode: Mode;
  theme: ThemeId;
}

export interface GateTask {
  prompt: string;
  speak: string;
  face: string;
  word: string;
  filled: number;
  choices: [string, string];
  answer: string;
  lane: 0 | 1;
}

export interface WorldObj {
  id: number;
  kind: ObjKind;
  x: number;
  z: number;
  taken: boolean;
  spin: number;
  gate?: GateTask;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: "puff" | "star" | "confetti" | "spark" | "line";
  rot: number;
}

export interface HudState {
  prompt: string;
  face: string;
  word: string;
  filled: number;
  gateIndex: number;
  gateTotal: number;
  stars: number;
  combo: number;
  cheer: string;
  trickName: string;
  boosting: boolean;
}

export interface RunResult {
  starsEarned: number;
  sticker: string;
  gatesCorrect: number;
  gatesTotal: number;
  tricks: number;
  collected: number;
}
