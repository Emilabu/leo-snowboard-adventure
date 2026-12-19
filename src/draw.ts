import { boardById } from "./shop";
import type { Theme } from "./themes";
import type { BoardId, Particle, TrailId, TrickId, WorldObj } from "./types";

export interface View {
  w: number;
  h: number;
  horizon: number;
  playerY: number;
  maxZ: number;
}

export interface Projected {
  x: number;
  y: number;
  scale: number;
  persp: number;
}

export function project(view: View, wx: number, wz: number): Projected {
  const t = 1 - Math.min(1, Math.max(0, wz) / view.maxZ);
  const persp = t * t * (3 - 2 * t);
  const y = view.horizon + (view.playerY - view.horizon) * (0.08 + 0.92 * persp);
  const half = view.w * (0.12 + 0.4 * persp);
  const x = view.w * 0.5 + (wx - 0.5) * 2 * half;
  const scale = 0.16 + 0.84 * persp;
  return { x, y, scale, persp };
}

export function oval(
  g: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
): void {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

export function poly(g: CanvasRenderingContext2D, color: string, pts: number[]): void {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0] ?? 0, pts[1] ?? 0);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  g.closePath();
  g.fill();
}

export function drawSky(g: CanvasRenderingContext2D, view: View, theme: Theme, time: number, playerX: number): void {
  const sky = g.createLinearGradient(0, 0, 0, view.horizon + 40);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.7, theme.skyMid);
  sky.addColorStop(1, theme.skyBot);
  g.fillStyle = sky;
  g.fillRect(0, 0, view.w, view.h);

  if (theme.night) {
    g.fillStyle = "#ffffffcc";
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 97) % view.w) + Math.sin(time + i) * 2;
      const sy = ((i * 53) % (view.horizon * 0.85));
      oval(g, i % 5 === 0 ? "#fff6c8" : "#ffffffcc", sx, sy, 1 + (i % 3), 1 + (i % 2));
    }
    for (let band = 0; band < 3; band++) {
      g.beginPath();
      const y0 = view.horizon * (0.18 + band * 0.12);
      g.moveTo(0, y0);
      for (let x = 0; x <= view.w; x += 18) {
        const y = y0 + Math.sin(x * 0.012 + time * 0.7 + band) * 16 + Math.sin(x * 0.03 + time) * 6;
        g.lineTo(x, y);
      }
      g.strokeStyle = band === 1 ? "#7dffb0aa" : band === 2 ? "#c58bff99" : "#6ad7ff88";
      g.lineWidth = 18 - band * 3;
      g.stroke();
    }
    oval(g, theme.sun, view.w * 0.82, view.h * 0.14, Math.min(view.w, view.h) * 0.045);
  } else {
    const sunX = view.w * (theme.id === "sunset" ? 0.72 : 0.82);
    const sunY = view.h * (theme.id === "sunset" ? 0.28 : 0.16);
    const r = Math.min(view.w, view.h) * (theme.id === "sunset" ? 0.09 : 0.07);
    oval(g, theme.sun + "55", sunX, sunY, r * 1.8);
    oval(g, theme.sun, sunX, sunY, r);
    g.fillStyle = theme.night ? "#ffffffaa" : "#ffffffcc";
    for (const [cx, cy, s] of [
      [0.12, 0.18, 1],
      [0.34, 0.12, 0.8],
      [0.58, 0.2, 1.1],
    ] as const) {
      const x = view.w * cx + Math.sin(time * 0.15 + cx) * 10 - playerX * 12;
      const y = view.h * cy;
      oval(g, "#ffffffcc", x, y, 34 * s, 16 * s);
      oval(g, "#ffffffcc", x + 22 * s, y + 2, 26 * s, 14 * s);
      oval(g, "#ffffffcc", x - 20 * s, y + 3, 22 * s, 12 * s);
    }
  }

  drawMountains(g, view, theme, time, playerX, 0.42, 0.55, 18);
  drawMountains(g, view, theme, time, playerX, 0.5, 0.72, 8);
}

function drawMountains(
  g: CanvasRenderingContext2D,
  view: View,
  theme: Theme,
  time: number,
  playerX: number,
  base: number,
  height: number,
  drift: number,
): void {
  const yBase = view.h * base;
  const shift = Math.sin(time * 0.05) * drift - (playerX - 0.5) * drift * 2;
  g.save();
  g.translate(shift, 0);
  const peaks = [-0.1, 0.12, 0.32, 0.52, 0.74, 0.94, 1.12];
  for (let i = 0; i < peaks.length; i++) {
    const px = view.w * (peaks[i] ?? 0);
    const peakH = view.h * height * (0.28 + ((i * 17) % 7) * 0.018);
    poly(g, i % 2 ? theme.mountain : theme.mountainDark, [
      px - view.w * 0.18,
      yBase,
      px,
      yBase - peakH,
      px + view.w * 0.2,
      yBase,
    ]);
    poly(g, theme.mountainSnow, [
      px - view.w * 0.05,
      yBase - peakH * 0.62,
      px,
      yBase - peakH,
      px + view.w * 0.06,
      yBase - peakH * 0.58,
      px + view.w * 0.02,
      yBase - peakH * 0.5,
      px - view.w * 0.015,
      yBase - peakH * 0.54,
    ]);
  }
  g.restore();
}

export function drawSlope(
  g: CanvasRenderingContext2D,
  view: View,
  theme: Theme,
  time: number,
  speed: number,
  playerX: number,
): void {
  g.fillStyle = theme.snowShade;
  g.beginPath();
  g.moveTo(0, view.horizon);
  g.lineTo(view.w, view.horizon);
  g.lineTo(view.w, view.h);
  g.lineTo(0, view.h);
  g.fill();

  const leftNear = project(view, 0.02, 0);
  const rightNear = project(view, 0.98, 0);
  const leftFar = project(view, 0.38, view.maxZ);
  const rightFar = project(view, 0.62, view.maxZ);
  poly(g, theme.slope, [leftFar.x, leftFar.y, rightFar.x, rightFar.y, rightNear.x + view.w * 0.2, view.h, leftNear.x - view.w * 0.2, view.h]);

  g.strokeStyle = theme.snowShade;
  g.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const z = ((i / 10) * view.maxZ + (time * speed * 0.55) % (view.maxZ / 10)) % view.maxZ;
    const a = project(view, 0.08, z);
    const b = project(view, 0.92, z);
    g.globalAlpha = 0.18 + a.persp * 0.2;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.globalAlpha = 1;

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 11; i++) {
      const z = ((i / 11) * view.maxZ + time * speed * 0.7) % view.maxZ;
      const wx = 0.5 + side * (0.46 + (1 - z / view.maxZ) * 0.08);
      const p = project(view, wx, z);
      drawTree(g, p.x + (playerX - 0.5) * -8 * p.persp, p.y, 0.35 + p.scale * 1.15, theme);
    }
  }
}

export function drawTree(g: CanvasRenderingContext2D, x: number, y: number, s: number, theme: Theme): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, "#00000022", 8, 4, 22, 5);
  g.fillStyle = "#5a3b28";
  g.fillRect(-3, -18, 6, 20);
  for (let i = 0; i < 3; i++) {
    const yy = -10 - i * 16;
    const r = 22 - i * 4;
    poly(g, theme.tree, [-r, yy, 0, yy - 28, r, yy]);
    poly(g, theme.treeLit, [-r, yy, 0, yy - 28, 0, yy]);
    poly(g, "#f4ffff", [-r + 2, yy - 6, 0, yy - 30, r - 4, yy - 6, 4, yy - 12, -6, yy - 10]);
  }
  g.restore();
}

export function drawSnowfall(g: CanvasRenderingContext2D, view: View, time: number, night: boolean): void {
  for (let i = 0; i < 70; i++) {
    const x = (i * 127.2 + time * (18 + (i % 9))) % view.w;
    const y = (i * 49.7 + time * (28 + (i % 13) * 4)) % view.h;
    oval(g, night ? "#ffffffaa" : "#ffffffcc", x, y, 1.2 + (i % 4) * 0.6);
  }
}

export function drawObject(g: CanvasRenderingContext2D, view: View, obj: WorldObj, time: number): void {
  if (obj.taken && obj.kind !== "gate") return;
  const p = project(view, obj.x, obj.z);
  if (p.persp < 0.02) return;
  const s = p.scale;
  switch (obj.kind) {
    case "star":
    case "flake":
      drawCollectible(g, p.x, p.y - 22 * s, Math.max(0.7, s * 1.35), obj.kind, time + obj.spin);
      break;
    case "ramp":
      drawRamp(g, p.x, p.y, Math.max(0.75, s * 1.35));
      break;
    case "boost":
      drawBoost(g, p.x, p.y, Math.max(0.8, s * 1.3), time);
      break;
    case "snowman":
      drawSnowman(g, p.x, p.y, Math.max(0.8, s * 1.45), time);
      break;
    case "snowball":
      drawSnowball(g, p.x, p.y, Math.max(0.8, s * 1.4), time + obj.spin);
      break;
    case "gate":
      drawGate(g, view, obj, time);
      break;
    case "finish":
      drawFinish(g, view, obj, time);
      break;
    default: {
      const _never: never = obj.kind;
      return _never;
    }
  }
}

function drawCollectible(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  kind: "star" | "flake",
  time: number,
): void {
  const bob = Math.sin(time * 4) * 4 * s;
  g.save();
  g.translate(x, y + bob);
  g.scale(s, s);
  if (kind === "star") {
    g.fillStyle = "#ffd23a";
    g.strokeStyle = "#fff6c2";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const b = a + Math.PI / 5;
      g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      g.lineTo(Math.cos(b) * 7, Math.sin(b) * 7);
    }
    g.closePath();
    g.fill();
    g.stroke();
  } else {
    g.strokeStyle = "#9be7ff";
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -14);
      g.moveTo(0, -8);
      g.lineTo(5, -12);
      g.moveTo(0, -8);
      g.lineTo(-5, -12);
      g.stroke();
    }
  }
  g.restore();
}

function drawRamp(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  poly(g, "#d9f3ff", [-46, 8, 46, 8, 28, -28, -28, -28]);
  poly(g, "#ffffff", [-40, 6, 40, 6, 24, -24, -24, -24]);
  poly(g, "#7ec8ef", [-28, -24, 28, -24, 18, -34, -18, -34]);
  g.fillStyle = "#ff5a3a";
  g.fillRect(-8, -48, 16, 16);
  g.restore();
}

function drawBoost(g: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const colors = ["#ff4d6d", "#ffb703", "#8ac926", "#4cc9f0", "#9b5de5"];
  for (let i = 0; i < colors.length; i++) {
    g.strokeStyle = colors[i] ?? "#fff";
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(0, 0, 38 - i * 3, 12 - i, 0, Math.PI, 0);
    g.stroke();
  }
  g.fillStyle = "#ffffff";
  g.font = "900 16px system-ui";
  g.textAlign = "center";
  g.fillText("ZOOM", 0, 6 + Math.sin(time * 8) * 1.5);
  g.restore();
}

function drawSnowman(g: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const bounce = Math.abs(Math.sin(time * 3)) * 3;
  oval(g, "#00000022", 0, 6, 20, 5);
  oval(g, "#f7fdff", 0, -10 - bounce, 18, 16);
  oval(g, "#ffffff", 0, -32 - bounce, 13, 12);
  oval(g, "#1b2a44", -4, -34 - bounce, 2);
  oval(g, "#1b2a44", 4, -34 - bounce, 2);
  poly(g, "#ff8a2a", [0, -32 - bounce, 12, -30 - bounce, 0, -28 - bounce]);
  g.fillStyle = "#e23b3b";
  g.fillRect(-10, -46 - bounce, 20, 8);
  g.fillRect(-6, -56 - bounce, 12, 12);
  g.restore();
}

function drawSnowball(g: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  g.save();
  g.translate(x, y - 10 * s);
  g.rotate(time * 3);
  g.scale(s, s);
  oval(g, "#f4fbff", 0, 0, 16);
  oval(g, "#d5eef8", 4, 3, 10);
  g.restore();
}

function drawGate(g: CanvasRenderingContext2D, view: View, obj: WorldObj, time: number): void {
  const task = obj.gate;
  if (!task) return;
  for (let lane = 0; lane < 2; lane++) {
    const wx = lane === 0 ? 0.28 : 0.72;
    const p = project(view, wx, obj.z);
    const w = Math.max(view.w * 0.18, 150 * p.scale + 64);
    const h = Math.max(view.h * 0.1, 78 * p.scale + 34);
    const col = lane === 0 ? "#0b78d0" : "#8b3ad6";
    g.fillStyle = "#00000022";
    g.beginPath();
    g.ellipse(p.x, p.y + 4, w * 0.42, 7 * p.scale + 3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = col;
    g.fillRect(p.x - w * 0.48, p.y - h - 8, 8 * p.scale + 5, h + 10);
    g.fillRect(p.x + w * 0.48 - (8 * p.scale + 5), p.y - h - 8, 8 * p.scale + 5, h + 10);
    g.fillStyle = obj.taken && task.lane === lane ? "#12b36a" : col;
    roundRect(g, p.x - w / 2, p.y - h - 18, w, h, 16 * p.scale + 8);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "#ffffff";
    g.stroke();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 ${Math.max(22, h * 0.62)}px "Arial Rounded MT Bold", system-ui`;
    g.fillText(task.choices[lane] ?? "", p.x, p.y - h * 0.45 - 10);
    if (obj.z < 18) {
      g.globalAlpha = 0.35 + Math.sin(time * 8) * 0.1;
      g.strokeStyle = "#fff36a";
      g.lineWidth = 5;
      roundRect(g, p.x - w / 2 - 4, p.y - h - 22, w + 8, h + 8, 18);
      g.stroke();
      g.globalAlpha = 1;
    }
  }
}

function drawFinish(g: CanvasRenderingContext2D, view: View, obj: WorldObj, time: number): void {
  const left = project(view, 0.18, obj.z);
  const right = project(view, 0.82, obj.z);
  const h = 70 * left.scale + 24;
  g.fillStyle = "#16375c";
  g.fillRect(left.x - 8, left.y - h, 10, h);
  g.fillRect(right.x - 2, right.y - h, 10, h);
  const bannerY = left.y - h;
  const bw = right.x - left.x;
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? "#ffffff" : "#16375c";
    g.fillRect(left.x + (bw / 10) * i, bannerY, bw / 10 + 1, 28 * left.scale + 16);
  }
  g.fillStyle = "#ffdf39";
  g.font = `900 ${Math.max(18, 28 * left.scale + 10)}px "Arial Rounded MT Bold", system-ui`;
  g.textAlign = "center";
  g.fillText("FINISH!", (left.x + right.x) / 2, bannerY + 22 + Math.sin(time * 6));
}

export function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export function drawRider(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  lean: number,
  air: number,
  trick: TrickId | null,
  trickT: number,
  board: BoardId,
  wobble: number,
  trail: TrailId,
  time: number,
): void {
  const item = boardById(board);
  g.save();
  g.translate(x, y - air);
  const wob = Math.sin(wobble * 28) * wobble * 0.35;
  g.rotate(lean * 0.45 + wob);
  if (trick === "spin") g.rotate(trickT * Math.PI * 2);
  if (trick === "flip") g.rotate(trickT * Math.PI * 2);
  if (trick === "grab") g.rotate(Math.sin(trickT * Math.PI) * 0.4);
  g.scale(size / 180, size / 180);

  oval(g, "#00000033", 0, 78 + air * 0.15, 54, 10);

  drawTrailBits(g, trail, time, lean);

  g.save();
  if (trick === "grab") g.rotate(-0.5);
  drawBoard(g, item.color, item.accent, board);
  g.restore();

  g.strokeStyle = "#133354";
  g.lineWidth = 10;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-16, 28);
  g.lineTo(-28, 52);
  g.moveTo(18, 28);
  g.lineTo(30, 52);
  g.stroke();
  g.fillStyle = "#18324f";
  g.fillRect(-42, 50, 24, 8);
  g.fillRect(20, 50, 24, 8);

  g.fillStyle = "#ffcf29";
  g.beginPath();
  g.moveTo(-8, 8);
  g.quadraticCurveTo(-48, -6, -70, 10);
  g.quadraticCurveTo(-40, 8, -10, 22);
  g.fill();

  roundRect(g, -28, 4, 58, 40, 12);
  g.fillStyle = "#ff7026";
  g.fill();
  g.strokeStyle = "#103557";
  g.lineWidth = 4;
  g.stroke();

  g.fillStyle = "#183f69";
  oval(g, "#183f69", -40, 18, 12, 10);
  oval(g, "#183f69", 42, 16, 12, 10);

  oval(g, "#00ced3", 4, -28, 34);
  oval(g, "#ffbc89", 6, -18, 24, 20);
  g.fillStyle = "#173460";
  g.fillRect(-28, -40, 68, 14);
  g.fillStyle = "#2f72ce";
  roundRect(g, -18, -42, 52, 20, 8);
  g.fill();
  g.strokeStyle = "#8aeafa";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-6, -32);
  g.lineTo(4, -40);
  g.moveTo(8, -32);
  g.lineTo(18, -40);
  g.stroke();
  g.fillStyle = "#fe5452";
  g.beginPath();
  g.ellipse(10, -8, 8, 4, 0, 0, Math.PI);
  g.fill();
  g.restore();
}

function drawBoard(g: CanvasRenderingContext2D, color: string, accent: string, id: BoardId): void {
  g.save();
  g.translate(0, 62);
  if (id === "rainbow") {
    const grd = g.createLinearGradient(-70, 0, 70, 0);
    grd.addColorStop(0, "#ff4d6d");
    grd.addColorStop(0.25, "#ffb703");
    grd.addColorStop(0.5, "#8ac926");
    grd.addColorStop(0.75, "#4cc9f0");
    grd.addColorStop(1, "#9b5de5");
    g.fillStyle = grd;
  } else {
    g.fillStyle = color;
  }
  g.beginPath();
  g.moveTo(-68, 0);
  g.quadraticCurveTo(-74, 16, -50, 18);
  g.lineTo(52, 18);
  g.quadraticCurveTo(76, 16, 70, 0);
  g.quadraticCurveTo(74, -12, 50, -12);
  g.lineTo(-50, -12);
  g.quadraticCurveTo(-74, -12, -68, 0);
  g.fill();
  g.strokeStyle = "#103557";
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = accent;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-40, 8);
  g.lineTo(-18, 8);
  g.moveTo(20, 8);
  g.lineTo(42, 8);
  g.stroke();
  if (id === "rocket") {
    poly(g, "#ffd23a", [48, -2, 70, 4, 48, 10]);
  }
  if (id === "dino") {
    oval(g, accent, -10, 2, 6);
    oval(g, accent, 12, 4, 5);
    oval(g, accent, 28, 0, 4);
  }
  if (id === "penguin") {
    oval(g, "#ffffff", 0, 3, 16, 8);
    oval(g, "#ffb020", 18, 2, 5, 3);
  }
  g.restore();
}

function drawTrailBits(g: CanvasRenderingContext2D, trail: TrailId, time: number, lean: number): void {
  for (let i = 0; i < 7; i++) {
    const px = -lean * 20 - 10 - i * 8;
    const py = 70 + Math.sin(time * 10 + i) * 4;
    switch (trail) {
      case "spray":
        oval(g, "#ffffffcc", px, py, 5 + (i % 3));
        break;
      case "sparkles":
        g.fillStyle = "#ffe56a";
        g.font = "16px system-ui";
        g.fillText("✦", px, py);
        break;
      case "rainbow": {
        const cols = ["#ff4d6d", "#ffb703", "#8ac926", "#4cc9f0", "#9b5de5"];
        oval(g, cols[i % cols.length] ?? "#fff", px, py, 5);
        break;
      }
      case "fire":
        oval(g, i % 2 ? "#ffb703" : "#ff5a1f", px, py, 6);
        break;
      default: {
        const _never: never = trail;
        return _never;
      }
    }
  }
}

export function drawParticles(g: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.max);
    g.globalAlpha = a;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    switch (p.kind) {
      case "puff":
        oval(g, p.color, 0, 0, p.size);
        break;
      case "star":
        g.fillStyle = p.color;
        g.font = `${Math.max(12, p.size * 2)}px system-ui`;
        g.fillText("★", 0, 0);
        break;
      case "confetti":
        g.fillStyle = p.color;
        g.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        break;
      case "spark":
        oval(g, p.color, 0, 0, p.size);
        break;
      case "line":
        g.strokeStyle = p.color;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, p.size * 6);
        g.stroke();
        break;
      default: {
        const _never: never = p.kind;
        g.restore();
        g.globalAlpha = 1;
        return _never;
      }
    }
    g.restore();
  }
  g.globalAlpha = 1;
}

export function drawSpeedLines(g: CanvasRenderingContext2D, view: View, time: number): void {
  g.strokeStyle = "#ffffffaa";
  g.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const x = ((i * 73 + time * 400) % view.w);
    const y = view.horizon + ((i * 51 + time * 520) % (view.h - view.horizon));
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + 28);
    g.stroke();
  }
}

export function drawPenguin(g: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  g.save();
  g.translate(x, y + Math.sin(time * 3) * 4);
  g.scale(s, s);
  oval(g, "#00000022", 0, 46, 28, 6);
  oval(g, "#153c62", 0, 10, 26, 32);
  oval(g, "#ffffff", 0, 16, 16, 22);
  oval(g, "#153c62", 0, -22, 22, 20);
  oval(g, "#ffffff", 0, -16, 16, 14);
  oval(g, "#173460", -6, -18, 2.2);
  oval(g, "#173460", 6, -18, 2.2);
  poly(g, "#ffb920", [-5, -14, 6, -14, 0, -8]);
  g.fillStyle = "#ff4d35";
  g.beginPath();
  g.ellipse(0, -40, 20, 10, 0, Math.PI, 0);
  g.fill();
  g.fillRect(-20, -40, 40, 8);
  oval(g, "#ffffff", 10, -50, 5);
  g.fillStyle = "#fd4939";
  g.fillRect(-16, -4, 32, 8);
  oval(g, "#ffab20", -10, 42, 8, 4);
  oval(g, "#ffab20", 10, 42, 8, 4);
  g.restore();
}
