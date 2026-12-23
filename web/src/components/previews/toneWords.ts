export type Tone = 1 | 2 | 3 | 4 | "low";

type Knot = readonly [at: number, level: number];
type Pair<T> = readonly [T, T];

export interface ToneWord {
  hanzi: Pair<string>;
  written: Pair<string>;
  pinyin: Pair<string>;
  meaning: string;
  tones: Pair<Tone>;
  spoken: Pair<Tone>;
  note: string;
  take: Pair<Knot>;
  scores: Pair<number>;
  advice: string;
}

const CURVES: Record<Tone, readonly Knot[]> = {
  1: [
    [0, 5],
    [1, 5],
  ],
  2: [
    [0, 3],
    [0.35, 3.3],
    [1, 5],
  ],
  3: [
    [0, 2.2],
    [0.45, 1],
    [0.7, 1.2],
    [1, 3.6],
  ],
  4: [
    [0, 5],
    [0.3, 4.2],
    [1, 1],
  ],
  low: [
    [0, 2.2],
    [0.5, 1.15],
    [1, 1],
  ],
};

export const TONE_NAMES: Record<Tone, string> = {
  1: "high, level",
  2: "rising",
  3: "dipping",
  4: "falling",
  low: "low",
};

export const TONE_WORDS: readonly ToneWord[] = [
  {
    hanzi: ["你", "好"],
    written: ["nǐ", "hǎo"],
    pinyin: ["ní", "hǎo"],
    meaning: "hello",
    tones: [3, 3],
    spoken: [2, 3],
    note: "Two third tones in a row: the first one rises.",
    take: [
      [-0.5, -1.5],
      [0.1, 0.1],
    ],
    scores: [58, 91],
    advice: "Let ní climb all the way up. It stopped halfway.",
  },
  {
    hanzi: ["咖", "啡"],
    written: ["kā", "fēi"],
    pinyin: ["kā", "fēi"],
    meaning: "coffee",
    tones: [1, 1],
    spoken: [1, 1],
    note: "Both syllables stay high and flat.",
    take: [
      [0, -0.2],
      [-0.3, -1.7],
    ],
    scores: [94, 63],
    advice: "Hold fēi as high as kā until the very end. It drooped.",
  },
  {
    hanzi: ["米", "饭"],
    written: ["mǐ", "fàn"],
    pinyin: ["mǐ", "fàn"],
    meaning: "cooked rice",
    tones: [3, 4],
    spoken: ["low", 4],
    note: "Before another tone, the third stays low.",
    take: [
      [0.2, 0.1],
      [-0.2, 0.3],
    ],
    scores: [88, 90],
    advice: "Good. Next time, start fàn a touch higher.",
  },
  {
    hanzi: ["中", "国"],
    written: ["zhōng", "guó"],
    pinyin: ["zhōng", "guó"],
    meaning: "China",
    tones: [1, 2],
    spoken: [1, 2],
    note: "High, then a jump down to climb again.",
    take: [
      [-0.2, 0],
      [1.4, -0.1],
    ],
    scores: [92, 66],
    advice: "Drop your voice before guó, so it has room to rise.",
  },
  {
    hanzi: ["再", "见"],
    written: ["zài", "jiàn"],
    pinyin: ["zài", "jiàn"],
    meaning: "goodbye",
    tones: [4, 4],
    spoken: [4, 4],
    note: "Two falls. Start the second one high again.",
    take: [
      [0, 0.5],
      [-1.6, 0.2],
    ],
    scores: [90, 57],
    advice: "Climb back to the top before jiàn, then let it fall.",
  },
];

function slope(from: Knot, to: Knot): number {
  return (to[1] - from[1]) / (to[0] - from[0]);
}

function bend(before: number | null, after: number | null): number {
  if (before === null || after === null) {
    return before ?? after ?? 0;
  }
  return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
}

export function targetLevel(tone: Tone, at: number): number {
  const knots = CURVES[tone];
  const next = knots.findIndex((knot, index) => index > 0 && at <= knot[0]);
  const end = next === -1 ? knots.length - 1 : next;
  const [previous, from, to, following] = [-2, -1, 0, 1].map((step) => knots[end + step]);
  if (!from || !to) {
    return 3;
  }
  const chord = slope(from, to);
  const leave = bend(previous ? slope(previous, from) : null, chord);
  const arrive = bend(chord, following ? slope(to, following) : null);
  const span = to[0] - from[0];
  const k = Math.min(1, Math.max(0, (at - from[0]) / span));
  return (
    (1 + 2 * k) * (1 - k) ** 2 * from[1] +
    k * (1 - k) ** 2 * span * leave +
    k * k * (3 - 2 * k) * to[1] +
    k * k * (k - 1) * span * arrive
  );
}

export function voiceLevel(tone: Tone, take: Knot, at: number): number {
  const drift = take[0] * (1 - at) + take[1] * at;
  const tremble = Math.sin(at * 19) * 0.09;
  return Math.min(5.3, Math.max(0.7, targetLevel(tone, at) + drift + tremble));
}

export function verdict(score: number): string {
  if (score >= 80) {
    return "Great";
  }
  return score >= 62 ? "Close" : "Off";
}
