import type { ThemeId } from "./types";

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  snow: string;
  snowShade: string;
  slope: string;
  mountain: string;
  mountainDark: string;
  mountainSnow: string;
  tree: string;
  treeLit: string;
  sun: string;
  fog: string;
  night: boolean;
}

export const THEMES: Record<ThemeId, Theme> = {
  sunny: {
    id: "sunny",
    name: "Sunny Powder Peak",
    emoji: "☀️",
    skyTop: "#1d8eef",
    skyMid: "#7ad8ff",
    skyBot: "#e9fbff",
    snow: "#f4fcff",
    snowShade: "#c9e8f6",
    slope: "#ffffff",
    mountain: "#6eb6e8",
    mountainDark: "#3d86c8",
    mountainSnow: "#f7ffff",
    tree: "#0f6a86",
    treeLit: "#1ea0a8",
    sun: "#fff4a8",
    fog: "#ffffffaa",
    night: false,
  },
  sunset: {
    id: "sunset",
    name: "Sunset Ridge",
    emoji: "🌅",
    skyTop: "#ff6a3d",
    skyMid: "#ffb15a",
    skyBot: "#ffe3b0",
    snow: "#fff4ea",
    snowShade: "#f0c9b0",
    slope: "#fff8f1",
    mountain: "#c46a8a",
    mountainDark: "#7a3d6e",
    mountainSnow: "#ffe9d2",
    tree: "#5a3a62",
    treeLit: "#8a4e72",
    sun: "#ffd36a",
    fog: "#ffd8b0aa",
    night: false,
  },
  aurora: {
    id: "aurora",
    name: "Aurora Night",
    emoji: "🌌",
    skyTop: "#071433",
    skyMid: "#12305c",
    skyBot: "#1d4d6e",
    snow: "#d7eef8",
    snowShade: "#8fb8cc",
    slope: "#eaf7ff",
    mountain: "#2a4d78",
    mountainDark: "#163154",
    mountainSnow: "#d9f3ff",
    tree: "#0d3a4a",
    treeLit: "#1a6a72",
    sun: "#dfe9ff",
    fog: "#9ad0ff55",
    night: true,
  },
};

export const THEME_ORDER: ThemeId[] = ["sunny", "sunset", "aurora"];
