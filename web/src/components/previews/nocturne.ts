type Ctx = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number];

export const FILM_SECONDS = 42;
export const FILM_FPS = 24;
export const FILM_TITLE = "Nocturne at Station 9";

const WIDTH = 239;
const HEIGHT = 100;
const TURN = Math.PI * 2;

const LINES: readonly { from: number; to: number; text: string }[] = [
  { from: 1.2, to: 4, text: "The last train doesn't stop here." },
  { from: 5, to: 7.2, text: "It did once." },
  { from: 9.6, to: 11.4, text: "What time do you have?" },
  { from: 12.2, to: 15.6, text: "Nine past nine. It's always nine past nine." },
  { from: 18.2, to: 21, text: "If I get on, I won't come back." },
  { from: 22.4, to: 24.6, text: "Then leave the suitcase." },
  { from: 28, to: 30.6, text: "You said the sea was two hours away." },
  { from: 31.6, to: 34.2, text: "It was. Before the tide changed." },
  { from: 36, to: 38.4, text: "Station nine. End of the line." },
  { from: 39.4, to: 41.2, text: "Mind the gap." },
];

export function lineAt(seconds: number): string {
  return LINES.find(({ from, to }) => seconds >= from && seconds < to)?.text ?? "";
}

function glow(c: Ctx, x: number, y: number, radius: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function sky(c: Ctx, top: string, bottom: string) {
  const fade = c.createLinearGradient(0, 0, 0, HEIGHT);
  fade.addColorStop(0, top);
  fade.addColorStop(1, bottom);
  c.fillStyle = fade;
  c.fillRect(0, 0, WIDTH, HEIGHT);
}

function shape(c: Ctx, color: string, points: readonly Point[]) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) {
    c.lineTo(x, y);
  }
  c.fill();
}

function disc(c: Ctx, color: string, x: number, y: number, radius: number) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, TURN);
  c.fill();
}

function stroke(c: Ctx, color: string, width: number, points: readonly Point[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (const [x, y] of points) {
    c.lineTo(x, y);
  }
  c.stroke();
}

function traveller(c: Ctx, x: number, y: number, scale: number, color: string, rim: string) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-4, 0);
  c.quadraticCurveTo(-7, -14, -4.6, -23);
  c.quadraticCurveTo(0, -27, 4.6, -23);
  c.quadraticCurveTo(7.4, -13, 5, 0);
  c.fill();
  disc(c, color, 0, -28.6, 3.4);
  for (const [left, top, width, height] of [
    [-5.6, -31.2, 11.2, 1.3],
    [-3.2, -35, 6.4, 4.4],
    [-3, 0, 2.2, 4],
    [1, 0, 2.2, 4],
    [6, -8, 9, 7.4],
    [9, -10, 3, 2.4],
  ] as const) {
    c.fillRect(left, top, width, height);
  }
  c.strokeStyle = rim;
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(5, 0);
  c.quadraticCurveTo(7.4, -13, 4.6, -23);
  c.stroke();
  c.beginPath();
  c.arc(0, -28.6, 3.4, -1, 1.2);
  c.stroke();
  c.restore();
}

function platform(c: Ctx, t: number) {
  sky(c, "#0a1730", "#355a86");
  c.fillStyle = "#cfe0ff";
  for (let i = 0; i < 40; i++) {
    c.fillRect((i * 61.7) % WIDTH, (i * 17.3) % 42, 0.5, 0.5);
  }
  glow(c, 196, 20, 30, "rgba(220,235,255,.5)");
  disc(c, "#f2f0dc", 196, 20, 6.5);
  shape(c, "#1a3154", [
    [0, 62],
    [30, 50],
    [62, 58],
    [100, 46],
    [142, 57],
    [185, 48],
    [239, 60],
    [239, 80],
    [0, 80],
  ]);
  shape(c, "#0f2140", [
    [0, 68],
    [50, 62],
    [90, 66],
    [150, 60],
    [239, 67],
    [239, 84],
    [0, 84],
  ]);
  c.fillStyle = "#ffcf6e";
  for (let i = 0; i < 16; i++) {
    c.fillRect(104 + ((i * 23) % 120), 62.5 + ((i * 7) % 4), 0.9, 0.9);
  }
  glow(c, 214, 70, (6 + t * 3.2) * 2.4, "rgba(255,236,180,.95)");
  disc(c, "#fffbe6", 214, 70, 1 + t * 0.28);
  shape(c, "#0a1426", [
    [0, 78],
    [239, 76],
    [239, 100],
    [0, 100],
  ]);
  shape(c, "#16263f", [
    [0, 82],
    [170, 78],
    [239, 100],
    [0, 100],
  ]);
  stroke(c, "#e8c15a", 0.8, [
    [0, 84],
    [174, 79.4],
    [239, 99],
  ]);
  shape(c, "#081120", [
    [0, 0],
    [150, 0],
    [126, 12],
    [0, 17],
  ]);
  for (const x of [26, 74, 122]) {
    c.fillStyle = "#081120";
    c.fillRect(x, 10, 1.8, 74);
    glow(c, x + 1, 24, 22, "rgba(255,190,90,.75)");
    disc(c, "#ffe2a0", x + 1, 22, 2.3);
  }
  traveller(c, 98, 84, 0.82, "#050b16", "#ffcf6e");
}

function clock(c: Ctx, t: number, seconds: number) {
  sky(c, "#12302f", "#07191a");
  glow(c, 120, 48, 92, "rgba(240,214,140,.5)");
  disc(c, "#050d0d", 120, 50, 43);
  disc(c, "#f3e8c6", 120, 50, 39);
  const ray = (angle: number, from: number, to: number, width: number, color: string) =>
    stroke(c, color, width, [
      [120 + Math.sin(angle) * from, 50 - Math.cos(angle) * from],
      [120 + Math.sin(angle) * to, 50 - Math.cos(angle) * to],
    ]);
  for (let i = 0; i < 60; i++) {
    ray((i / 60) * TURN, 37.5, i % 5 ? 36 : 32.5, i % 5 ? 0.5 : 1.8, "#191713");
  }
  ray(((9 + 9 / 60) / 12) * TURN, -6, 19, 3.2, "#191713");
  ray((9 / 60) * TURN, -6, 29, 2.2, "#191713");
  ray((Math.floor(seconds) / 60) * TURN + 5.4, -6, 33, 0.8, "#c22a1e");
  disc(c, "#c22a1e", 120, 50, 2);
  c.fillStyle = "#050d0d";
  c.fillRect(116, 0, 8, 8);
  c.fillStyle = "#e9dcb4";
  for (let i = 0; i < 5; i++) {
    const angle = t * (1.4 + i * 0.3) + i * 2;
    c.fillRect(120 + Math.cos(angle) * (52 + i * 6), 44 + Math.sin(angle * 1.3) * 26, 1.4, 0.9);
  }
}

function train(c: Ctx, t: number) {
  c.fillStyle = "#171b26";
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.fillStyle = "#7a1f22";
  c.fillRect(0, 14, WIDTH, 58);
  c.fillStyle = "#e6d3a3";
  c.fillRect(0, 64, WIDTH, 2);
  const offset = (t * 96) % 48;
  for (let i = -1; i < 7; i++) {
    const x = i * 48 - offset + 20;
    const lit = c.createLinearGradient(0, 24, 0, 54);
    lit.addColorStop(0, "#ffd88a");
    lit.addColorStop(1, "#ff9f45");
    c.fillStyle = lit;
    c.fillRect(x, 24, 34, 28);
    const seat = Math.floor(t * 2) + i;
    if (seat % 3) {
      const shift = Math.abs(seat % 2) * 8;
      disc(c, "#4a1a16", x + 12 + shift, 40, 4.4);
      c.fillRect(x + 6 + shift, 44, 12, 8);
    }
  }
  c.fillStyle = "#0c0f17";
  c.fillRect(0, 72, WIDTH, 10);
  c.fillStyle = "#262b38";
  c.fillRect(0, 82, WIDTH, 18);
  c.fillStyle = "#e8c15a";
  c.fillRect(0, 82, WIDTH, 1.4);
  glow(c, 120, 60, 90, "rgba(255,160,70,.28)");
  traveller(c, 66, 104, 2, "#07080d", "#ffb45e");
}

function compartment(c: Ctx, t: number) {
  sky(c, "#3a2317", "#160c09");
  const night = c.createLinearGradient(0, 8, 0, 86);
  night.addColorStop(0, "#0d1c38");
  night.addColorStop(1, "#2c4f78");
  c.fillStyle = night;
  c.fillRect(16, 8, 120, 74);
  c.save();
  c.beginPath();
  c.rect(16, 8, 120, 74);
  c.clip();
  shape(c, "#0b1830", [
    [0, 66],
    [60, 54],
    [110, 62],
    [140, 56],
    [140, 90],
    [0, 90],
  ]);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 3 ? "#ffc266" : "#ff6b4a";
    c.fillRect((((i * 37 - t * 60) % 170) + 170) % 170, 40 + ((i * 13) % 26), 9, 1.3);
  }
  c.restore();
  c.strokeStyle = "#6b4329";
  c.lineWidth = 3;
  c.strokeRect(16, 8, 120, 74);
  c.fillStyle = "#5a3621";
  c.fillRect(0, 84, WIDTH, 16);
  c.fillStyle = "#0c0706";
  c.fill(
    new Path2D(
      "M239 100V10Q196 2 176 20Q170 28 170 36L163 47Q163 50 168 50.6L166.6 55L168.6 57.6L167.4 61Q168 67 178 66Q184 66 185 74Q160 82 150 100Z",
    ),
  );
  c.strokeStyle = "#f0a35a";
  c.lineWidth = 1;
  c.stroke(new Path2D("M170 30V36L163 47Q163 50 168 50.6L166.6 55L168.6 57.6L167.4 61"));
}

function terminus(c: Ctx, t: number) {
  sky(c, "#070d18", "#1b2436");
  shape(c, "#111a2a", [
    [0, 100],
    [104, 46],
    [116, 46],
    [90, 100],
  ]);
  shape(c, "#1c283d", [
    [0, 100],
    [104, 46],
    [0, 60],
  ]);
  shape(c, "#0c1320", [
    [239, 100],
    [128, 46],
    [239, 52],
  ]);
  stroke(c, "#55647f", 0.8, [
    [118, 100],
    [116.6, 47],
  ]);
  stroke(c, "#55647f", 0.8, [
    [168, 100],
    [121.4, 47],
  ]);
  const near = Math.max(0.12, 1 - t / 7.4);
  glow(c, 119, 46 - 4 * near, 34 * near + 6, "rgba(255,50,40,.7)");
  c.fillStyle = "#0a0e16";
  c.fillRect(119 - 11 * near, 46 - 15 * near, 22 * near, 16 * near);
  for (const side of [-6, 6]) {
    disc(c, "#ff3a2d", 119 + side * near, 46 - 3 * near, 2.2 * near + 0.3);
  }
  for (const x of [24, 62, 86]) {
    const depth = (x + 20) / 106;
    const foot = 100 - depth * 54;
    const tall = 60 * (1.15 - depth);
    c.fillStyle = "#0a101c";
    c.fillRect(x, foot - tall, 1.6, tall);
    glow(c, x + 1, foot - tall * 0.97, 14, "rgba(255,200,110,.6)");
  }
  c.fillStyle = "#e9f0ff";
  for (let i = 0; i < 70; i++) {
    c.fillRect(
      (i * 53.3 + t * (3 + (i % 4))) % WIDTH,
      (i * 29.7 + t * (9 + (i % 6))) % HEIGHT,
      0.9,
      0.9,
    );
  }
}

const SHOTS = [
  { from: 35, draw: terminus },
  { from: 27, draw: compartment },
  { from: 17, draw: train },
  { from: 9, draw: clock },
  { from: 0, draw: platform },
] as const;

export function drawFilm(canvas: HTMLCanvasElement, at: number) {
  const context = canvas.getContext("2d");
  const seconds = Math.min(FILM_SECONDS - 0.01, Math.max(0, at));
  const shot = SHOTS.find(({ from }) => seconds >= from);
  if (!context || !shot) {
    return;
  }
  context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  shot.draw(context, seconds - shot.from, seconds);
}
