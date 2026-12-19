import { modeLabel, modeSpeak } from "./education";
import { BOARDS, TRAILS } from "./shop";
import { STICKERS } from "./save";
import { THEME_ORDER, THEMES } from "./themes";
import type { BoardId, Difficulty, HudState, Mode, RunResult, SaveData, Screen, SpeedId, ThemeId, TrailId } from "./types";

export interface UiHandlers {
  onPlay: () => void;
  onHome: () => void;
  onHear: () => void;
  onMode: (mode: Mode) => void;
  onTheme: (theme: ThemeId) => void;
  onGarage: () => void;
  onStickers: () => void;
  onGrownups: () => void;
  onBuyBoard: (id: BoardId) => void;
  onBuyTrail: (id: TrailId) => void;
  onSaveGrownups: (patch: Partial<SaveData>) => void;
  onReset: () => void;
  onUnlockAudio: () => void;
}

export class GameUi {
  screen: Screen = "home";
  private root: HTMLElement;
  private holdTimer = 0;
  private lastHud = "";

  constructor(
    root: HTMLElement,
    private handlers: UiHandlers,
  ) {
    this.root = root;
  }

  showHome(save: SaveData): void {
    this.screen = "home";
    this.lastHud = "";
    this.root.innerHTML = `
      <div class="logo"><div class="who" id="who"></div><div class="title">Snowboard</div><div class="title">Adventure</div></div>
      <button class="icon-btn left" id="lock" aria-label="Hold for grown-ups">🔒</button>
      <button class="icon-btn right" id="stickers" aria-label="Stickers">🏅</button>
      <button class="icon-btn right2" id="garage" aria-label="Garage">🛒<small style="position:absolute;bottom:4px;font-size:12px">★${save.stars}</small></button>
      <div class="row themes" id="themes"></div>
      <button class="play home-play" id="play">▶ Play</button>
      <div class="row modes" id="modes"></div>
      <div class="hint">Slide your finger to carve · Tap in the air for tricks</div>
    `;
    const who = this.root.querySelector("#who");
    if (who) who.textContent = `${save.name}’s`;
    this.renderModes(save.mode);
    this.renderThemes(save.theme);
    this.bind("#play", () => this.handlers.onPlay());
    this.bind("#garage", () => this.handlers.onGarage());
    this.bind("#stickers", () => this.handlers.onStickers());
    this.bindLock();
  }

  showRide(): void {
    this.screen = "ride";
    this.lastHud = "";
    this.root.innerHTML = `
      <button class="icon-btn left" id="home" aria-label="Home">🏠</button>
      <button class="icon-btn right" id="hear" aria-label="Hear again">🔊</button>
      <div class="ask" id="ask"></div>
      <div class="trick" id="trick"></div>
      <div class="hud-stars" id="hud-stars">★ 0</div>
      <button class="steer left" id="steer-l" aria-label="Left">◀</button>
      <button class="steer right" id="steer-r" aria-label="Right">▶</button>
    `;
    this.bind("#home", () => this.handlers.onHome());
    this.bind("#hear", () => this.handlers.onHear());
  }

  updateHud(hud: HudState): void {
    if (this.screen !== "ride") return;
    const key = JSON.stringify(hud);
    if (key === this.lastHud) return;
    this.lastHud = key;
    const ask = this.root.querySelector("#ask");
    const trick = this.root.querySelector("#trick");
    const stars = this.root.querySelector("#hud-stars");
    if (ask) {
      const word = hud.word
        ? ` <b>${hud.word.slice(0, hud.filled)}</b>${hud.word.slice(hud.filled)}`
        : "";
      const dots = Array.from({ length: hud.gateTotal }, (_, i) => (i < hud.gateIndex ? "●" : "○")).join("");
      const cheer = hud.cheer ? `<em>${hud.cheer}</em>` : "";
      ask.innerHTML = `${hud.face}${word ? word : ` ${hud.prompt}`}${cheer}<small>${dots}</small>`;
    }
    if (trick) trick.textContent = hud.trickName;
    if (stars) stars.textContent = `★ ${hud.stars}${hud.combo > 1 ? `  x${hud.combo}` : ""}${hud.boosting ? "  ZOOM" : ""}`;
  }

  showGarage(save: SaveData): void {
    this.screen = "garage";
    const boards = BOARDS.map((b) => {
      const owned = save.unlockedBoards.includes(b.id);
      const on = save.board === b.id;
      const label = owned ? (on ? "Riding!" : "Ride") : `★ ${b.cost}`;
      return `<button class="shop-item ${on ? "on" : ""}" data-board="${b.id}"><div>${b.name}</div><div>${label}</div></button>`;
    }).join("");
    const trails = TRAILS.map((t) => {
      const owned = save.unlockedTrails.includes(t.id);
      const on = save.trail === t.id;
      const label = owned ? (on ? "On!" : "Use") : `★ ${t.cost}`;
      return `<button class="shop-item ${on ? "on" : ""}" data-trail="${t.id}"><div>${t.emoji} ${t.name}</div><div>${label}</div></button>`;
    }).join("");
    this.panel(`
      <h2>Garage</h2>
      <div class="stars-line">★ ${save.stars} stars</div>
      <div class="shop-grid">${boards}</div>
      <h2>Trails</h2>
      <div class="shop-grid">${trails}</div>
      <button id="back">🏠 Home</button>
      <button class="play" id="play">▶ Play</button>
    `);
    this.bind("#back", () => this.handlers.onHome());
    this.bind("#play", () => this.handlers.onPlay());
    this.root.querySelectorAll("[data-board]").forEach((el) => {
      el.addEventListener("click", () => this.handlers.onBuyBoard((el as HTMLElement).dataset.board as BoardId));
    });
    this.root.querySelectorAll("[data-trail]").forEach((el) => {
      el.addEventListener("click", () => this.handlers.onBuyTrail((el as HTMLElement).dataset.trail as TrailId));
    });
  }

  showStickers(save: SaveData): void {
    this.screen = "stickers";
    const cells = STICKERS.map((s, i) => `<span>${i < save.stickers.length ? save.stickers[i] ?? s : "✩"}</span>`).join("");
    this.panel(`
      <h2>My stickers · ${save.runs}</h2>
      <div style="font-size:clamp(30px,6vmin,52px);display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${cells}</div>
      <button id="back">🏠 Home</button>
      <button class="play" id="play">▶ Play</button>
    `);
    this.bind("#back", () => this.handlers.onHome());
    this.bind("#play", () => this.handlers.onPlay());
  }

  showGrownups(save: SaveData): void {
    this.screen = "grownups";
    this.panel(`
      <h2>Grown-ups</h2>
      <input id="kid" aria-label="Name" maxlength="12" />
      <div>
        <button data-speed="chill">Chill</button>
        <button data-speed="fast">Fast</button>
        <button data-speed="turbo">Turbo</button>
      </div>
      <div>
        <button data-diff="age45">Age 4–5</button>
        <button data-diff="age56">Age 5–6</button>
      </div>
      <div>
        <button id="voice">${save.voice ? "Voice on" : "Voice off"}</button>
        <button id="sfx">${save.sfx ? "Sounds on" : "Sounds off"}</button>
        <button id="music">${save.music ? "Music on" : "Music off"}</button>
      </div>
      <button id="reset">Reset progress</button>
      <button class="play" id="save">Save ✓</button>
    `);
    const input = this.root.querySelector("#kid") as HTMLInputElement | null;
    if (input) input.value = save.name;
    this.mark(`[data-speed="${save.speed}"]`);
    this.mark(`[data-diff="${save.difficulty}"]`);
    let speed: SpeedId = save.speed;
    let difficulty: Difficulty = save.difficulty;
    let voice = save.voice;
    let sfx = save.sfx;
    let music = save.music;
    this.root.querySelectorAll("[data-speed]").forEach((el) => {
      el.addEventListener("click", () => {
        speed = (el as HTMLElement).dataset.speed as SpeedId;
        this.root.querySelectorAll("[data-speed]").forEach((b) => b.classList.remove("on"));
        el.classList.add("on");
      });
    });
    this.root.querySelectorAll("[data-diff]").forEach((el) => {
      el.addEventListener("click", () => {
        difficulty = (el as HTMLElement).dataset.diff as Difficulty;
        this.root.querySelectorAll("[data-diff]").forEach((b) => b.classList.remove("on"));
        el.classList.add("on");
      });
    });
    this.bind("#voice", () => {
      voice = !voice;
      const btn = this.root.querySelector("#voice");
      if (btn) btn.textContent = voice ? "Voice on" : "Voice off";
    });
    this.bind("#sfx", () => {
      sfx = !sfx;
      const btn = this.root.querySelector("#sfx");
      if (btn) btn.textContent = sfx ? "Sounds on" : "Sounds off";
    });
    this.bind("#music", () => {
      music = !music;
      const btn = this.root.querySelector("#music");
      if (btn) btn.textContent = music ? "Music on" : "Music off";
    });
    this.bind("#reset", () => this.handlers.onReset());
    this.bind("#save", () => {
      const name = input?.value.trim() || "Leo";
      this.handlers.onSaveGrownups({ name, speed, difficulty, voice, sfx, music });
    });
  }

  showResetAsk(): void {
    this.screen = "reset";
    this.panel(`
      <h2>Clear stars, stickers, and settings?</h2>
      <button id="cancel">Cancel</button>
      <button class="play" id="clear">Clear all</button>
    `);
    this.bind("#cancel", () => this.handlers.onGrownups());
    this.bind("#clear", () => this.handlers.onSaveGrownups({ reset: true } as Partial<SaveData>));
  }

  showCelebrate(save: SaveData, result: RunResult): void {
    this.screen = "celebrate";
    this.panel(`
      <div style="font-size:min(12vmin,96px)">${result.sticker}</div>
      <h2>Great riding, ${save.name}!</h2>
      <div class="stars-line">★ ${result.starsEarned} stars this run</div>
      <div>Gates ${result.gatesCorrect}/${result.gatesTotal} · Tricks ${result.tricks} · Stars ${result.collected}</div>
      <button class="play" id="play">▶ Ride again</button>
      <button id="back">🏠 Home</button>
      <button id="stickers">🏅 Stickers</button>
    `);
    this.bind("#play", () => this.handlers.onPlay());
    this.bind("#back", () => this.handlers.onHome());
    this.bind("#stickers", () => this.handlers.onStickers());
  }

  modeSpeech(mode: Mode): string {
    return modeSpeak(mode);
  }

  private renderModes(mode: Mode): void {
    const host = this.root.querySelector("#modes");
    if (!host) return;
    const items: Array<{ id: Mode; ico: string }> = [
      { id: "mix", ico: "🏔️" },
      { id: "letters", ico: "🔤" },
      { id: "numbers", ico: "🔢" },
    ];
    host.innerHTML = items
      .map((m) => `<button class="card ${m.id === mode ? "on" : ""}" data-mode="${m.id}"><span class="ico">${m.ico}</span>${modeLabel(m.id)}</button>`)
      .join("");
    host.querySelectorAll("[data-mode]").forEach((el) => {
      el.addEventListener("click", () => this.handlers.onMode((el as HTMLElement).dataset.mode as Mode));
    });
  }

  private renderThemes(theme: ThemeId): void {
    const host = this.root.querySelector("#themes");
    if (!host) return;
    host.innerHTML = THEME_ORDER.map((id) => {
      const t = THEMES[id];
      return `<button class="chip ${id === theme ? "on" : ""}" data-theme="${id}">${t.emoji}<br>${t.name.split(" ")[0]}</button>`;
    }).join("");
    host.querySelectorAll("[data-theme]").forEach((el) => {
      el.addEventListener("click", () => this.handlers.onTheme((el as HTMLElement).dataset.theme as ThemeId));
    });
  }

  private panel(html: string): void {
    this.root.innerHTML = `<section class="panel">${html}</section>`;
  }

  private bind(sel: string, fn: () => void): void {
    this.root.querySelector(sel)?.addEventListener("click", () => {
      this.handlers.onUnlockAudio();
      fn();
    });
  }

  private bindLock(): void {
    const lock = this.root.querySelector("#lock") as HTMLElement | null;
    if (!lock) return;
    const clear = () => {
      window.clearTimeout(this.holdTimer);
      lock.style.background = "white";
    };
    lock.addEventListener("contextmenu", (e) => e.preventDefault());
    lock.addEventListener("pointerdown", (e) => {
      this.handlers.onUnlockAudio();
      lock.setPointerCapture(e.pointerId);
      lock.style.background = "#ffdf65";
      this.holdTimer = window.setTimeout(() => this.handlers.onGrownups(), 1800);
    });
    lock.addEventListener("pointerup", clear);
    lock.addEventListener("pointercancel", clear);
  }

  private mark(sel: string): void {
    this.root.querySelector(sel)?.classList.add("on");
  }
}
