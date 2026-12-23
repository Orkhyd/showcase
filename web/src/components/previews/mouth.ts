export type Sound = "θ" | "ð" | "s" | "z" | "h" | "no h" | "ɫ" | "l";
export type MouthPoint = readonly [x: number, y: number];

export interface MouthShape {
  tongue: readonly MouthPoint[];
  voiced: boolean;
  air: number;
  how: string;
}

const BETWEEN_TEETH: readonly MouthPoint[] = [
  [166, 370],
  [216, 364],
  [274, 358],
  [332, 364],
  [384, 400],
  [410, 480],
];

const BEHIND_TEETH: readonly MouthPoint[] = [
  [203, 364],
  [226, 337],
  [280, 338],
  [334, 350],
  [386, 392],
  [410, 480],
];

const AT_REST: readonly MouthPoint[] = [
  [212, 404],
  [246, 392],
  [292, 388],
  [342, 392],
  [390, 420],
  [412, 486],
];

export const MOUTHS: Record<Sound, MouthShape> = {
  θ: { tongue: BETWEEN_TEETH, voiced: false, air: 8, how: "soft air over the tongue" },
  ð: { tongue: BETWEEN_TEETH, voiced: true, air: 8, how: "soft air and voice" },
  s: { tongue: BEHIND_TEETH, voiced: false, air: 3, how: "a thin, sharp jet of air" },
  z: { tongue: BEHIND_TEETH, voiced: true, air: 3, how: "a buzzing jet of air" },
  h: { tongue: AT_REST, voiced: false, air: 11, how: "breath first, then voice" },
  "no h": { tongue: AT_REST, voiced: true, air: 0, how: "no breath at all" },
  ɫ: {
    tongue: [
      [205, 338],
      [238, 362],
      [286, 388],
      [340, 352],
      [398, 346],
      [426, 470],
    ],
    voiced: true,
    air: 5,
    how: "the back of the tongue up",
  },
  l: {
    tongue: [
      [205, 338],
      [240, 350],
      [288, 350],
      [338, 364],
      [386, 406],
      [410, 482],
    ],
    voiced: true,
    air: 5,
    how: "the back of the tongue down",
  },
};

export function moveTongue(
  from: readonly MouthPoint[],
  to: readonly MouthPoint[],
  share: number,
): readonly MouthPoint[] {
  return to.map(([x, y], index) => {
    const [startX, startY] = from[index] ?? [x, y];
    return [startX + (x - startX) * share, startY + (y - startY) * share];
  });
}

function closedCurve(points: readonly MouthPoint[]): string {
  const at = (index: number) => points[(index + points.length) % points.length] ?? [0, 0];
  const bends = points.map((from, index) => {
    const before = at(index - 1);
    const to = at(index + 1);
    const after = at(index + 2);
    return `C${[
      from[0] + (to[0] - before[0]) / 6,
      from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6,
      to[1] - (after[1] - from[1]) / 6,
      to[0],
      to[1],
    ]
      .map((value) => value.toFixed(1))
      .join(" ")}`;
  });
  return `M${at(0).join(" ")}${bends.join("")}Z`;
}

export function tonguePath(tongue: readonly MouthPoint[]): string {
  const [tipX, tipY] = tongue[0] ?? [0, 0];
  return closedCurve([
    ...tongue,
    [402, 590],
    [340, 520],
    [262, 470],
    [222, 438],
    [tipX + 18, Math.min(424, tipY + 24)],
  ]);
}

export function airPath(tongue: readonly MouthPoint[]): string {
  const [tip, front, middle, back] = tongue.map(([x, y]) => [x, y - 13] as const);
  if (!tip || !front || !middle || !back) {
    return "";
  }
  const out = tip[0] < 190;
  return `M446 640C452 560 452 480 440 420S${back[0] + 30} ${back[1] - 6} ${back.join(" ")}L${middle.join(" ")}L${front.join(" ")}L${Math.min(tip[0], 196)} ${tip[1] + (out ? -2 : 4)}L20 ${out ? 352 : 376}`;
}
