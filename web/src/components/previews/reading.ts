import type { Sound } from "./mouth";

export interface Mark {
  kind: "missed" | "work";
  ipa: readonly [before: string, sound: string, after: string];
  aim: Sound;
  said: Sound;
  like: string;
  advice: string;
}

export interface ReadWord {
  text: string;
  after: string;
  from: number;
  to: number;
  mark?: Mark;
}

const TEXT =
  "Nobody thought the old house on the hill would hold another winter. Then Heather came home from the south with three brothers.";

const MARKS: Record<string, Mark> = {
  thought: {
    kind: "missed",
    ipa: ["", "θ", "ɔːt"],
    aim: "θ",
    said: "s",
    like: "sought",
    advice:
      "Rest the tip of your tongue between your teeth and blow gently. You should feel air on your hand, not a hiss.",
  },
  house: {
    kind: "work",
    ipa: ["", "h", "aʊs"],
    aim: "h",
    said: "no h",
    like: "ouse",
    advice: "Breathe out first, as if fogging a window. Then let the voice begin.",
  },
  hill: {
    kind: "work",
    ipa: ["hɪ", "ɫ", ""],
    aim: "ɫ",
    said: "l",
    like: "hil",
    advice:
      "At the end of a word, lift the back of your tongue too. The l should sound almost like oo.",
  },
  Heather: {
    kind: "missed",
    ipa: ["ˈhɛ", "ð", "ɚ"],
    aim: "ð",
    said: "z",
    like: "hezzer",
    advice:
      "Same place as in thought, with your voice switched on. Let it buzz against your teeth.",
  },
  brothers: {
    kind: "work",
    ipa: ["ˈbɹʌ", "ð", "ɚz"],
    aim: "ð",
    said: "z",
    like: "bruzzers",
    advice: "Tongue between the teeth in the middle of the word, then back in for the final z.",
  },
};

function timed(text: string): readonly ReadWord[] {
  let clock = 0;
  return text.split(" ").map((token) => {
    const word = token.replace(/\W+$/, "");
    const after = token.slice(word.length);
    const from = clock;
    const to = from + 0.14 + word.length * 0.045;
    clock = to + (after ? 0.4 : 0.03);
    const mark = MARKS[word];
    return { text: word, after, from, to, ...(mark ? { mark } : {}) };
  });
}

export const READING = timed(TEXT);
export const READING_SECONDS = (READING.at(-1)?.to ?? 0) + 0.3;
