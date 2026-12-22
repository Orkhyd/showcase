import type { Layer, Part } from "./corporeCuttings";

export interface Habit {
  id: string;
  name: string;
  part: Part;
  line: 0 | 1;
  pigment: string;
}

export interface Day {
  kept: Readonly<Record<string, number>>;
  today: readonly string[];
  news: string;
}

export const MUSCLE_DAYS = 7;
export const BONE_DAYS = 30;

export const HABITS: readonly Habit[] = [
  { id: "water", name: "Water first", part: "belly", line: 0, pigment: "#8fccb4" },
  { id: "bed", name: "Make the bed", part: "armR", line: 0, pigment: "#f0c75e" },
  { id: "stretch", name: "Stretch", part: "chest", line: 0, pigment: "#e2909a" },
  { id: "stairs", name: "Stairs", part: "shinL", line: 0, pigment: "#ee9e6c" },
  { id: "walk", name: "Walk", part: "thighR", line: 1, pigment: "#ee9e6c" },
  { id: "piano", name: "Piano", part: "handL", line: 1, pigment: "#8fccb4" },
  { id: "sketch", name: "Sketch", part: "foreR", line: 1, pigment: "#e2909a" },
  { id: "read", name: "Read", part: "head", line: 1, pigment: "#f0c75e" },
];

export const FIRST_DAY: Day = {
  kept: { water: 44, bed: 51, stretch: 12, stairs: 2, walk: 6, piano: 3, sketch: 9, read: 29 },
  today: ["water", "bed", "stretch", "stairs"],
  news: "Walk and Read are one day from the next layer.",
};

const names = new Intl.ListFormat("en", { type: "conjunction" });

export function days(count: number): string {
  return count === 1 ? "1 day" : `${count} days`;
}

export function layerOf(depth: number): Layer {
  if (depth >= BONE_DAYS) {
    return "bone";
  }
  return depth >= MUSCLE_DAYS ? "muscle" : "skin";
}

export function depthOf(day: Day, id: string): number {
  return (day.kept[id] ?? 0) + (day.today.includes(id) ? 1 : 0);
}

export function isWhole(day: Day): boolean {
  return day.today.length === HABITS.length;
}

export function toggle(day: Day, habit: Habit): Day {
  const done = day.today.includes(habit.id);
  const today = done ? day.today.filter((id) => id !== habit.id) : [...day.today, habit.id];
  const next = { ...day, today };
  const before = depthOf(day, habit.id);
  const after = depthOf(next, habit.id);
  const layer = layerOf(after);
  if (done) {
    return { ...next, news: `${habit.name} is not done today.` };
  }
  if (isWhole(next)) {
    return { ...next, news: "The whole day is done." };
  }
  if (layer !== layerOf(before)) {
    return { ...next, news: `${habit.name} has reached ${layer}, after ${days(after)}.` };
  }
  return { ...next, news: `${habit.name}, ${days(after)} deep.` };
}

export function nextDay(day: Day): Day {
  const missed = HABITS.filter(({ id }) => !day.today.includes(id));
  const kept = Object.fromEntries(
    HABITS.map(({ id }) => {
      const depth = day.kept[id] ?? 0;
      return [id, day.today.includes(id) ? depth + 1 : Math.max(0, depth - 2)];
    }),
  );
  const list =
    missed.length > 2 ? `${missed.length} habits` : names.format(missed.map(({ name }) => name));
  return {
    kept,
    today: HABITS.filter(({ id }) => (kept[id] ?? 0) >= BONE_DAYS).map(({ id }) => id),
    news:
      missed.length === 0
        ? "A new day. Nothing was missed, and bone does itself."
        : `A new day. ${list} lost two days for being missed.`,
  };
}
