import type { PhoneScreens } from "@/lib/phone-screens";

/** One phone screen in points, shaped like the iPhone 18 Pro's 1206 × 2622-pixel screen and drawn at that full sharpness. */
export const SCREEN_W = 390;
export const SCREEN_H = 848;
// The iPhone 18 Pro screen is 1206 × 2622 pixels; drawing 390 points across fills it exactly.
const SCALE = 1206 / SCREEN_W;

export type Theme = "light" | "dark";

/** The icons the screens use; each is a picture that is tinted to the screen's colours. */
export type IconName =
  | "updates"
  | "races"
  | "trainers"
  | "horses"
  | "account"
  | "search"
  | "filter"
  | "like"
  | "comment";

type Palette = {
  bg: string;
  surface: string;
  tint: string;
  fg: string;
  muted: string;
  primary: string;
  hair: string;
  idle: string;
  ring: string;
  gold: string;
  onGold: string;
  glassBase: string;
  glassTint: string;
  glassShine: string;
  glassEdge: string;
  glassShadow: string;
  glassSelected: string;
};

// The app's own colours (mobile/src/constants/tokens.json), so the screens look like the real app.
const PALETTES: Record<Theme, Palette> = {
  light: {
    bg: "#fdfbf6",
    surface: "#ffffff",
    tint: "#f2ede3",
    fg: "#0b1830",
    muted: "#395f8c",
    primary: "#1d3456",
    hair: "#e4ded2",
    idle: "#7c7c80",
    ring: "#8e211d",
    gold: "#8a6418",
    onGold: "#ffffff",
    glassBase: "rgba(253,251,246,.5)",
    glassTint: "rgba(255,255,255,.55)",
    glassShine: "rgba(255,255,255,.75)",
    glassEdge: "rgba(255,255,255,.95)",
    glassShadow: "rgba(11,24,48,.2)",
    glassSelected: "rgba(11,24,48,.07)",
  },
  dark: {
    bg: "#060d1c",
    surface: "#0f1a2e",
    tint: "#16233a",
    fg: "#fdfbf6",
    muted: "#adc2d9",
    primary: "#f0e6d2",
    hair: "#22304a",
    idle: "#98989d",
    ring: "#d2736e",
    gold: "#e2bd6b",
    onGold: "#0b1830",
    glassBase: "rgba(6,13,28,.45)",
    glassTint: "rgba(255,255,255,.08)",
    glassShine: "rgba(255,255,255,.16)",
    glassEdge: "rgba(255,255,255,.22)",
    glassShadow: "rgba(0,0,0,.55)",
    glassSelected: "rgba(255,255,255,.12)",
  },
};

/** Words on top of a photo stay light in both themes, over a dark shade. */
const ON_PHOTO = "#fdfbf6";
const ON_PHOTO_MUTED = "rgba(253,251,246,.8)";
const SHADE = "rgba(6,13,28,";

const VENUE_COLORS: Record<string, string> = {
  meydan: "#395f8c",
  abudhabi: "#8e211d",
  alain: "#84a3c5",
  jebelali: "#717539",
  sharjah: "#c8605c",
};

type Fonts = { display: string; sans: string };
type Align = "start" | "end" | "center";
type Images = Record<string, HTMLImageElement>;

/** Draws in left-to-right points and mirrors every position for Arabic, so one layout serves both. */
class Painter {
  private tinted = new Map<string, HTMLCanvasElement>();

  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly rtl: boolean,
    readonly locale: string,
    readonly fonts: Fonts,
    readonly C: Palette,
    readonly icons: Partial<Record<IconName, HTMLImageElement>>,
  ) {
    c.direction = rtl ? "rtl" : "ltr";
  }

  x(x: number, w = 0) {
    return this.rtl ? SCREEN_W - x - w : x;
  }

  path(x: number, y: number, w: number, h: number, r: number) {
    this.c.beginPath();
    this.c.roundRect(this.x(x, w), y, w, h, r);
  }

  box(x: number, y: number, w: number, h: number, r: number, fill: string) {
    this.path(x, y, w, h, r);
    this.c.fillStyle = fill;
    this.c.fill();
  }

  font(size: number, weight = 400, display = false) {
    return `${weight} ${size}px ${display ? this.fonts.display : this.fonts.sans}`;
  }

  text(
    s: string,
    x: number,
    y: number,
    font: string,
    color: string,
    align: Align = "start",
  ) {
    const { c } = this;
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "alphabetic";
    c.fillText(
      s,
      align === "center" ? (this.rtl ? SCREEN_W - x : x) : this.x(x),
      y,
    );
  }

  /** Cuts a line to `max` points wide, ending in "…" when it does not fit. */
  fit(s: string, max: number, font: string) {
    const { c } = this;
    c.font = font;
    if (c.measureText(s).width <= max) return s;
    let cut = s;
    while (cut.length > 1 && c.measureText(`${cut}…`).width > max)
      cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  /** Breaks text into lines no wider than `max`, at most `limit` lines. */
  wrap(s: string, max: number, font: string, limit: number) {
    const { c } = this;
    c.font = font;
    const lines: string[] = [];
    let line = "";
    for (const word of s.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width > max && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    if (lines.length > limit) {
      lines.length = limit;
      lines[limit - 1] = this.fit(`${lines[limit - 1]} …`, max, font);
    }
    return lines;
  }

  /** A photo cropped to fill the box; photos are never mirrored. */
  photo(
    img: HTMLImageElement | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    focusX = 0.5,
  ) {
    const { c } = this;
    c.save();
    this.path(x, y, w, h, r);
    c.clip();
    const left = this.x(x, w);
    if (img?.complete && img.naturalWidth) {
      const ir = img.naturalWidth / img.naturalHeight;
      const br = w / h;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      let sx = 0;
      let sy = 0;
      if (ir > br) {
        sw = sh * br;
        sx = (img.naturalWidth - sw) * focusX;
      } else {
        sh = sw / br;
        sy = (img.naturalHeight - sh) / 2;
      }
      c.drawImage(img, sx, sy, sw, sh, left, y, w, h);
    } else {
      c.fillStyle = this.C.tint;
      c.fillRect(left, y, w, h);
    }
    c.restore();
  }

  shade(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    from: number,
    to: number,
  ) {
    const { c } = this;
    c.save();
    this.path(x, y, w, h, r);
    c.clip();
    const g = c.createLinearGradient(0, y + h * from, 0, y + h);
    g.addColorStop(0, `${SHADE}0)`);
    g.addColorStop(1, `${SHADE}${to})`);
    c.fillStyle = g;
    c.fillRect(this.x(x, w), y, w, h);
    c.restore();
  }

  avatar(
    img: HTMLImageElement | undefined,
    cx: number,
    cy: number,
    r: number,
    ring?: string,
  ) {
    this.photo(img, cx - r, cy - r, r * 2, r * 2, r);
    if (!ring) return;
    const { c } = this;
    c.lineWidth = 2;
    c.strokeStyle = ring;
    c.beginPath();
    c.arc(this.x(cx), cy, r + 3, 0, Math.PI * 2);
    c.stroke();
  }

  /** An icon centred on (cx, cy), tinted to `color` the way the app tints its menu icons. */
  icon(name: IconName, cx: number, cy: number, size: number, color: string) {
    const img = this.icons[name];
    if (!img?.complete || !img.naturalWidth) return;
    const key = `${name}|${color}|${size}`;
    let tinted = this.tinted.get(key);
    if (!tinted) {
      tinted = document.createElement("canvas");
      tinted.width = tinted.height = Math.ceil(size * SCALE);
      const t = tinted.getContext("2d");
      if (!t) return;
      t.drawImage(img, 0, 0, tinted.width, tinted.height);
      t.globalCompositeOperation = "source-in";
      t.fillStyle = color;
      t.fillRect(0, 0, tinted.width, tinted.height);
      this.tinted.set(key, tinted);
    }
    this.c.drawImage(tinted, this.x(cx) - size / 2, cy - size / 2, size, size);
  }
}

function statusBar(p: Painter) {
  const { c, C } = p;
  p.text("9:41", 34, 34, p.font(16, 600), C.fg);
  c.fillStyle = "#000";
  c.beginPath();
  // The iPhone 18 Pro's Dynamic Island, narrower than on earlier models.
  c.roundRect(149, 11, 92, 34, 17);
  c.fill();
  c.fillStyle = C.fg;
  for (let i = 0; i < 4; i++)
    c.fillRect(p.x(296 + i * 5, 3), 30 - i * 3, 3, 4 + i * 3);
  c.lineWidth = 1.2;
  c.strokeStyle = C.fg;
  c.beginPath();
  c.roundRect(p.x(322, 25), 21, 25, 12, 3.5);
  c.stroke();
  c.fillRect(p.x(324, 18), 23, 18, 8);
}

function header(p: Painter, eyebrow: string, title: string, search?: string) {
  const { C } = p;
  p.text(
    p.fit(eyebrow.toLocaleUpperCase(p.locale), 350, p.font(11, 600)),
    20,
    82,
    p.font(11, 600),
    C.muted,
  );
  p.text(title, 20, 118, p.font(32, 400, true), C.fg);
  if (!search) return;
  p.box(20, 136, 296, 44, 22, C.surface);
  p.icon("search", 42, 158, 18, C.muted);
  p.text(p.fit(search, 230, p.font(15)), 62, 163, p.font(15), C.muted);
  p.box(326, 136, 44, 44, 22, C.surface);
  p.icon("filter", 348, 158, 20, C.fg);
}

/**
 * The owner's menu as the app draws it on iPhone: a floating Liquid Glass
 * capsule, icons only (Updates, Races, Trainers, Horses, Account).
 */
function tabBar(p: Painter, active: number) {
  const { c, C } = p;
  const x = 14;
  const y = SCREEN_H - 82;
  const w = SCREEN_W - 28;
  const h = 62;
  const shape = () => {
    c.beginPath();
    c.roundRect(x, y, w, h, h / 2);
  };

  c.save();
  c.shadowColor = C.glassShadow;
  c.shadowBlur = 26;
  c.shadowOffsetY = 10;
  shape();
  c.fillStyle = C.glassBase;
  c.fill();
  c.restore();

  // Frosted glass: whatever is behind the bar is blurred, then lit from above.
  c.save();
  shape();
  c.clip();
  c.filter = "blur(10px) saturate(170%)";
  c.drawImage(
    c.canvas,
    x * SCALE,
    (y - 14) * SCALE,
    w * SCALE,
    (h + 28) * SCALE,
    x,
    y - 14,
    w,
    h + 28,
  );
  c.filter = "none";
  c.fillStyle = C.glassTint;
  c.fillRect(x, y, w, h);
  const light = c.createLinearGradient(0, y, 0, y + h);
  light.addColorStop(0, C.glassShine);
  light.addColorStop(0.55, "rgba(255,255,255,0)");
  c.fillStyle = light;
  c.fillRect(x, y, w, h);
  c.restore();

  c.lineWidth = 1;
  c.strokeStyle = C.glassEdge;
  c.beginPath();
  c.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
  c.stroke();

  const order: IconName[] = [
    "updates",
    "races",
    "trainers",
    "horses",
    "account",
  ];
  const slot = (w - 12) / order.length;
  order.forEach((name, i) => {
    const cx = x + 6 + slot * (i + 0.5);
    if (i === active)
      p.box(cx - slot / 2, y + 6, slot, h - 12, (h - 12) / 2, C.glassSelected);
    p.icon(name, cx, y + h / 2, 26, i === active ? C.primary : C.idle);
  });

  c.fillStyle = C.fg;
  c.beginPath();
  c.roundRect(128, SCREEN_H - 11, 134, 5, 2.5);
  c.fill();
}

function drawUpdates(p: Painter, s: PhoneScreens, img: Images, today: string) {
  const { c, C } = p;
  header(p, today, s.labels.updates, s.labels.searchUpdates);
  p.text(s.labels.trainers, 20, 212, p.font(16, 600), C.fg);
  p.text(s.labels.seeAll, 370, 212, p.font(15, 500), C.primary, "end");
  s.trainers.forEach((trainer, i) => {
    const cx = 52 + i * 90;
    const [first, ...rest] = trainer.name.split(" ");
    p.avatar(img[trainer.photo], cx, 258, 30, i === 1 ? C.ring : C.hair);
    p.text(
      p.fit(first, 84, p.font(12, 500)),
      cx,
      307,
      p.font(12, 500),
      C.fg,
      "center",
    );
    p.text(
      p.fit(rest.join(" "), 84, p.font(12)),
      cx,
      322,
      p.font(12),
      C.muted,
      "center",
    );
  });
  p.avatar(img[s.update.photo], 40, 366, 18);
  p.text(s.update.name, 68, 362, p.font(15, 600), C.fg);
  p.text(s.update.role, 68, 381, p.font(13), C.muted);
  p.photo(img[s.update.image], 20, 398, 350, 300, 20, s.update.focusX);
  p.shade(20, 398, 350, 300, 20, 0.6, 0.85);
  c.fillStyle = `${SHADE}.55)`;
  c.beginPath();
  c.arc(195, 548, 30, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = ON_PHOTO;
  c.beginPath();
  c.moveTo(186, 534);
  c.lineTo(210, 548);
  c.lineTo(186, 562);
  c.closePath();
  c.fill();
  p.text(
    p.fit(s.update.caption, 310, p.font(15, 600)),
    36,
    682,
    p.font(15, 600),
    ON_PHOTO,
  );
  p.icon("like", 34, 718, 22, C.fg);
  p.icon("comment", 68, 718, 22, C.fg);
  p.text(s.labels.seenBy, 370, 724, p.font(13), C.muted, "end");
  tabBar(p, 0);
}

function drawRaces(p: Painter, s: PhoneScreens) {
  const { C } = p;
  header(p, s.labels.soonestFirst, s.labels.races, s.labels.searchRaces);
  let y = 222;
  for (const race of s.races) {
    const titleFont = p.font(20, 400, true);
    const detailFont = p.font(13.5);
    const title = p.wrap(race.title, 300, titleFont, 2);
    const details = p.wrap(race.details, 300, detailFont, 3);
    const h = 22 + title.length * 25 + 6 + details.length * 19 + 14;
    if (y + 12 + h > SCREEN_H - 86) break;
    p.text(
      p.fit(race.heading, 350, p.font(11, 600)),
      20,
      y,
      p.font(11, 600),
      C.muted,
    );
    p.box(20, y + 12, 350, h, 24, C.surface);
    p.box(20, y + 12, 6, h, 3, VENUE_COLORS[race.venue] ?? C.muted);
    let line = y + 12 + 34;
    for (const t of title) {
      p.text(t, 42, line, titleFont, C.fg);
      line += 25;
    }
    line += 2;
    for (const d of details) {
      p.text(d, 42, line, detailFont, C.muted);
      line += 19;
    }
    y += 12 + h + 34;
  }
  tabBar(p, 1);
}

function drawWins(p: Painter, s: PhoneScreens, img: Images) {
  const { c, C } = p;
  const [grade] = s.headline.category.split(" · ");
  header(p, s.headline.category, s.labels.wins);
  p.photo(img[s.headline.image], 20, 140, 350, 420, 28, s.headline.focusX);
  p.shade(20, 140, 350, 420, 28, 0.45, 0.92);
  c.font = p.font(12, 600);
  const pillW = c.measureText(grade).width + 20;
  p.box(40, 448, pillW, 24, 12, C.gold);
  p.text(grade, 50, 464, p.font(12, 600), C.onGold);
  p.text(
    p.fit(s.headline.horse, 310, p.font(30, 400, true)),
    40,
    506,
    p.font(30, 400, true),
    ON_PHOTO,
  );
  p.text(
    p.fit(s.headline.race, 310, p.font(14, 500)),
    40,
    530,
    p.font(14, 500),
    ON_PHOTO,
  );
  p.text(
    p.fit(s.headline.place, 310, p.font(13)),
    40,
    549,
    p.font(13),
    ON_PHOTO_MUTED,
  );
  p.text(s.labels.latestWins, 20, 600, p.font(16, 600), C.fg);
  s.latest.forEach((win, i) => {
    const x = 20 + i * 232;
    p.photo(img[win.image], x, 616, 220, 138, 20, win.focusX);
    p.shade(x, 616, 220, 138, 20, 0.4, 0.92);
    p.text(
      p.fit(win.horse, 190, p.font(17, 400, true)),
      x + 14,
      722,
      p.font(17, 400, true),
      ON_PHOTO,
    );
    p.text(
      p.fit(win.place, 190, p.font(11.5)),
      x + 14,
      741,
      p.font(11.5),
      ON_PHOTO_MUTED,
    );
  });
  tabBar(p, -1);
}

/**
 * Draws the three screens (Updates, Races, Wins) on canvases in the page's
 * light or dark look, and redraws them when a photo, icon or font arrives or
 * the look changes; `onPaint` tells the 3D scene to refresh.
 */
export function createScreens(
  screens: PhoneScreens,
  iconSources: Record<IconName, string>,
  startTheme: Theme,
  onPaint: () => void,
) {
  const canvases = [0, 1, 2].map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(SCREEN_W * SCALE);
    canvas.height = Math.round(SCREEN_H * SCALE);
    return canvas;
  });

  const root = getComputedStyle(document.documentElement);
  const fonts: Fonts = {
    display: `${root.getPropertyValue("--font-fraunces").trim() || "Fraunces"}, Georgia, serif`,
    sans: `${root.getPropertyValue("--font-geist-sans").trim() || "system-ui"}, system-ui, sans-serif`,
  };
  // British English puts the day before the month ("Monday 23 November"), like the website and the app.
  const dateLocale = screens.locale === "en" ? "en-GB" : screens.locale;
  const today = new Intl.DateTimeFormat(dateLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  let queued = false;
  let theme = startTheme;
  const repaint = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };
  const load = (url: string) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = repaint;
    img.src = url;
    return img;
  };

  const images: Images = {};
  for (const url of new Set(
    [
      ...screens.trainers.map((t) => t.photo),
      screens.update.photo,
      screens.update.image,
      screens.headline.image,
      ...screens.latest.map((w) => w.image),
    ].filter(Boolean),
  )) {
    images[url] = load(url);
  }
  const icons = Object.fromEntries(
    Object.entries(iconSources).map(([name, url]) => [name, load(url)]),
  ) as Record<IconName, HTMLImageElement>;

  function paint() {
    queued = false;
    canvases.forEach((canvas, i) => {
      const c = canvas.getContext("2d");
      if (!c) return;
      const C = PALETTES[theme];
      c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      c.fillStyle = C.bg;
      c.fillRect(0, 0, SCREEN_W, SCREEN_H);
      const p = new Painter(c, screens.rtl, screens.locale, fonts, C, icons);
      statusBar(p);
      if (i === 0) drawUpdates(p, screens, images, today);
      else if (i === 1) drawRaces(p, screens);
      else drawWins(p, screens, images);
    });
    onPaint();
  }

  paint();
  void document.fonts?.ready.then(repaint);

  return {
    canvases,
    setTheme(next: Theme) {
      if (next === theme) return;
      theme = next;
      repaint();
    },
  };
}
