import type { Difficulty, GateTask, Mode } from "./types";

const WORDS: Array<{ word: string; face: string }> = [
  { word: "CAT", face: "🐱" },
  { word: "DOG", face: "🐶" },
  { word: "SUN", face: "☀️" },
  { word: "HAT", face: "🎩" },
  { word: "BUS", face: "🚌" },
  { word: "FOX", face: "🦊" },
  { word: "PIG", face: "🐷" },
  { word: "BED", face: "🛏️" },
  { word: "CUP", face: "🥤" },
  { word: "ANT", face: "🐜" },
  { word: "BAG", face: "🎒" },
  { word: "CAR", face: "🚗" },
  { word: "BAT", face: "🦇" },
  { word: "EGG", face: "🥚" },
  { word: "MAP", face: "🗺️" },
  { word: "PEN", face: "🖊️" },
  { word: "OWL", face: "🦉" },
  { word: "BEE", face: "🐝" },
  { word: "HEN", face: "🐔" },
  { word: "JAM", face: "🍓" },
];

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function pick<T>(list: T[], i: number): T {
  return list[i % list.length]!;
}

function otherLetter(letter: string): string {
  let next = letter;
  while (next === letter) {
    next = LETTERS[Math.floor(Math.random() * LETTERS.length)] ?? "A";
  }
  return next;
}

function otherNumber(n: number, max: number): number {
  const delta = Math.random() < 0.5 ? 1 : 2;
  const candidate = n + (Math.random() < 0.5 ? -delta : delta);
  if (candidate < 1) return Math.min(max, n + delta);
  if (candidate > max) return Math.max(1, n - delta);
  return candidate === n ? Math.min(max, n + 1) : candidate;
}

function gate(answer: string, other: string, face: string, prompt: string, speak: string, word = "", filled = 0): GateTask {
  const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
  const choices: [string, string] = lane === 0 ? [answer, other] : [other, answer];
  return { prompt, speak, face, word, filled, choices, answer, lane };
}

function letterFind(run: number, i: number): GateTask {
  const item = pick(WORDS, run * 3 + i);
  const letter = item.word[0] ?? "C";
  return gate(
    letter,
    otherLetter(letter),
    item.face,
    `Find ${letter}!`,
    `Find ${letter}, for ${item.word.toLowerCase()}.`,
  );
}

function letterSpell(run: number, wordIndex: number, k: number): GateTask {
  const item = pick(WORDS, run * 2 + wordIndex + 4);
  const letter = item.word[k] ?? "A";
  const shown = item.word
    .split("")
    .map((ch, idx) => (idx < k ? ch : idx === k ? "?" : "_"))
    .join(" ");
  return gate(
    letter,
    otherLetter(letter),
    item.face,
    shown,
    k === 0 ? `Spell ${item.word.toLowerCase()}. Ride to ${letter}.` : `Ride to ${letter}.`,
    item.word,
    k,
  );
}

function numberRide(n: number, max: number): GateTask {
  return gate(String(n), String(otherNumber(n, max)), "🏂", `Ride to ${n}!`, `Ride to number ${n}.`);
}

function countStars(n: number, max: number): GateTask {
  return gate(
    String(n),
    String(otherNumber(n, max)),
    "⭐".repeat(n),
    "How many stars?",
    "Count the stars. Ride to that number.",
  );
}

function addStars(a: number, b: number, max: number): GateTask {
  const n = a + b;
  return gate(
    String(n),
    String(otherNumber(n, max)),
    `${"⭐".repeat(a)} + ${"⭐".repeat(b)}`,
    `${a} + ${b} = ?`,
    `${a} plus ${b}. How many stars altogether?`,
  );
}

function lettersRun(run: number, difficulty: Difficulty): GateTask[] {
  const tasks: GateTask[] = [];
  if (difficulty === "age45") {
    for (let i = 0; i < 9; i++) tasks.push(letterFind(run, i));
    return tasks;
  }
  tasks.push(letterFind(run, 0), letterFind(run, 1), letterFind(run, 2));
  for (let k = 0; k < 3; k++) tasks.push(letterSpell(run, 0, k));
  for (let k = 0; k < 3; k++) tasks.push(letterSpell(run, 1, k));
  return tasks;
}

function numbersRun(run: number, difficulty: Difficulty): GateTask[] {
  const max = difficulty === "age45" ? 10 : 20;
  const tasks: GateTask[] = [];
  for (let i = 0; i < 9; i++) {
    const kind = i % 3;
    if (kind === 0) {
      const n = difficulty === "age45" ? 1 + ((run + i) % 10) : 1 + ((run * 2 + i * 2) % 20);
      tasks.push(numberRide(n, max));
    } else if (kind === 1) {
      const n = difficulty === "age45" ? 2 + (i % 5) : 3 + (i % 8);
      tasks.push(countStars(n, Math.max(max, n + 2)));
    } else {
      const a = difficulty === "age45" ? 1 + (i % 3) : 2 + (i % 4);
      const b = difficulty === "age45" ? 1 + ((run + i) % 3) : 2 + ((run + i) % 4);
      tasks.push(addStars(a, b, Math.max(max, a + b + 2)));
    }
  }
  return tasks;
}

export function buildRun(mode: Mode, difficulty: Difficulty, run: number): GateTask[] {
  switch (mode) {
    case "letters":
      return lettersRun(run, difficulty);
    case "numbers":
      return numbersRun(run, difficulty);
    case "mix": {
      const letters = lettersRun(run, difficulty);
      const numbers = numbersRun(run, difficulty);
      const mixed: GateTask[] = [];
      for (let i = 0; i < 9; i++) mixed.push(i % 2 === 0 ? letters[i]! : numbers[i]!);
      return mixed;
    }
    default: {
      const _never: never = mode;
      return _never;
    }
  }
}

export function modeLabel(mode: Mode): string {
  switch (mode) {
    case "mix":
      return "Adventure Mix";
    case "letters":
      return "Letters & Words";
    case "numbers":
      return "Numbers & Counting";
    default: {
      const _never: never = mode;
      return _never;
    }
  }
}

export function modeSpeak(mode: Mode): string {
  switch (mode) {
    case "mix":
      return "Adventure mix! Letters and numbers.";
    case "letters":
      return "Letters and words!";
    case "numbers":
      return "Numbers and counting!";
    default: {
      const _never: never = mode;
      return _never;
    }
  }
}
