export type CourseId = "type" | "shaders" | "music" | "colour" | "linear" | "sound" | "painting";

export interface Knob {
  label: string;
  min: number;
  max: number;
  step: number;
  start: number;
  unit: string;
}

export interface Lab {
  id: CourseId;
  course: string;
  pages: number;
  field: "red" | "ink" | "blush";
  lesson: string;
  sub: string;
  knobs: readonly [Knob, Knob];
  read: (first: number, second: number) => string;
}

const NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"] as const;

const INTERVALS = [
  "The same note twice",
  "A minor second. It grinds",
  "A major second, one step of a scale",
  "A minor third, the dark one",
  "A major third, the bright one",
  "A perfect fourth",
  "A tritone. It wants to move",
  "A perfect fifth, the steadiest after the octave",
  "A minor sixth",
  "A major sixth",
  "A minor seventh",
  "A major seventh. It leans on the octave",
  "An octave, the same note higher up",
] as const;

export function noteName(semitone: number): string {
  return NOTES[((semitone % 12) + 12) % 12] as string;
}

function greyLight(lightness: number): number {
  const channel = Math.round((lightness / 100) * 255) / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

export function greyContrast(first: number, second: number): number {
  const [low = 0, high = 0] = [greyLight(first), greyLight(second)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

export function squareWave(terms: number, turn: number): number {
  let sum = 0;
  for (let at = 0; at < terms; at++) {
    const harmonic = 2 * at + 1;
    sum += Math.sin(2 * Math.PI * harmonic * turn) / harmonic;
  }
  return (4 / Math.PI) * sum;
}

function readParagraph(measure: number, leading: number): string {
  if (measure > 75) {
    return leading >= 1.6
      ? "Long lines, saved a little by the space between them. The eye still travels far."
      : "Too wide. At the end of a line, the eye cannot find the start of the next.";
  }
  if (measure < 45) {
    return "Narrow. The eye jumps so often that the sentence breaks into pieces.";
  }
  if (leading < 1.3) {
    return "A good length, but the lines are tight. Give them air.";
  }
  return leading > 1.75
    ? "A good length, but the lines drift apart and stop being one paragraph."
    : "Comfortable. The length and the space suit each other.";
}

export function readContrast(ratio: number): string {
  const shown = `${(Math.floor(ratio * 10) / 10).toFixed(1)} to 1.`;
  if (ratio >= 7) {
    return `${shown} Easy to read, even when small or in sunlight.`;
  }
  if (ratio >= 4.5) {
    return `${shown} Enough for body text.`;
  }
  return ratio >= 3
    ? `${shown} Enough for a headline, not for body text.`
    : `${shown} Too weak for any text.`;
}

export const LABS: readonly Lab[] = [
  {
    id: "type",
    course: "Typography",
    pages: 26,
    field: "red",
    lesson: "Line length and leading",
    sub: "Settings that depend on each other.",
    knobs: [
      { label: "Line length", min: 28, max: 96, step: 1, start: 88, unit: " characters" },
      { label: "Leading", min: 1, max: 2, step: 0.05, start: 1.15, unit: "" },
    ],
    read: readParagraph,
  },
  {
    id: "shaders",
    course: "Shaders",
    pages: 31,
    field: "red",
    lesson: "Shapes from distance",
    sub: "Ask how far away the edge is, and you can draw anything.",
    knobs: [
      { label: "Radius", min: 10, max: 90, step: 1, start: 55, unit: "%" },
      { label: "Soft edge", min: 0, max: 60, step: 1, start: 4, unit: "%" },
    ],
    read: (_, soft) =>
      soft < 3
        ? "A hard test: inside or outside. Look at the stairs on the edge."
        : soft < 20
          ? "The colour fades over a thin band, so the edge looks smooth."
          : "The same distance, read more slowly. The disc is now a glow.",
  },
  {
    id: "music",
    course: "Music theory",
    pages: 33,
    field: "red",
    lesson: "Intervals",
    sub: "The distance between two notes, and its character.",
    knobs: [
      { label: "First note", min: 0, max: 11, step: 1, start: 0, unit: "" },
      { label: "Distance", min: 0, max: 12, step: 1, start: 7, unit: " semitones" },
    ],
    read: (root, distance) =>
      `${noteName(root)} to ${noteName(root + distance)}. ${INTERVALS[distance]}.`,
  },
  {
    id: "colour",
    course: "Colour theory",
    pages: 34,
    field: "blush",
    lesson: "Colour in interfaces",
    sub: "Contrast that can be measured.",
    knobs: [
      { label: "Text", min: 0, max: 100, step: 1, start: 62, unit: "%" },
      { label: "Ground", min: 0, max: 100, step: 1, start: 96, unit: "%" },
    ],
    read: (text, ground) => readContrast(greyContrast(text, ground)),
  },
  {
    id: "linear",
    course: "Linear algebra",
    pages: 38,
    field: "blush",
    lesson: "The determinant",
    sub: "By how much the area grows.",
    knobs: [
      { label: "Stretch", min: -1.5, max: 2, step: 0.1, start: 1.5, unit: "" },
      { label: "Shear", min: -1.5, max: 1.5, step: 0.1, start: 0.5, unit: "" },
    ],
    read: (stretch) => {
      if (stretch === 0) {
        return "The determinant is 0. The square is squashed flat and cannot be brought back.";
      }
      const size = `The determinant is ${stretch}, however hard you shear.`;
      return stretch < 0 ? `${size} Below zero, the square is turned over.` : size;
    },
  },
  {
    id: "sound",
    course: "Sound and signals",
    pages: 43,
    field: "blush",
    lesson: "Fourier series",
    sub: "Any repeating shape, built from sines.",
    knobs: [
      { label: "Sines", min: 1, max: 24, step: 1, start: 3, unit: "" },
      { label: "Periods", min: 1, max: 4, step: 1, start: 2, unit: "" },
    ],
    read: (terms) =>
      terms === 1
        ? "One sine: a pure tone. Add more to build a square."
        : terms < 8
          ? `${terms} sines, and the square begins to show.`
          : `${terms} sines. The flat parts are flat, but the horns at each jump never leave.`,
  },
  {
    id: "painting",
    course: "Painting styles",
    pages: 77,
    field: "blush",
    lesson: "Neo-Impressionism",
    sub: "Impressionism with a rule book.",
    knobs: [
      { label: "Dot size", min: 4, max: 16, step: 1, start: 11, unit: "" },
      { label: "Steps back", min: 0, max: 10, step: 1, start: 0, unit: "" },
    ],
    read: (dot, steps) =>
      steps * 1.6 >= dot
        ? "The dots are gone. Yellow and blue light average to a grey, not to the green of mixed paint."
        : steps > 0
          ? "The dots begin to blur. Small ones fuse sooner."
          : "Up close, only yellow and blue dots. Now step back.",
  },
];

export const ALL_PAGES = LABS.reduce((sum, { pages }) => sum + pages, 0);
