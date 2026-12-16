import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion } from "./timecode";

type Accent = "en-US" | "en-GB";
type Band = "strong" | "work" | "missed";
type Mark = Band | "omitted";

interface Entry {
  symbols: Record<Accent, string>;
  stressed?: true;
  family?: string;
  note: string;
}

interface Scores {
  accuracy: number;
  fluency: number;
  completeness: number;
  prosody: number | null;
}

interface Reading {
  scores: Scores;
  words: Readonly<Record<number, readonly number[] | null>>;
}

interface Slot {
  start: number;
  end: number;
}

const ACCENTS: readonly Accent[] = ["en-US", "en-GB"];

const TEXT =
  "Nobody thought the old house on the hill would hold another winter. Then Heather came home from the south with three brothers.";

const SOUND_COUNTS = [6, 3, 2, 3, 3, 2, 2, 3, 3, 4, 5, 5, 3, 4, 3, 3, 4, 2, 3, 3, 3, 6];

const TOKENS = TEXT.split(" ").map((raw, index) => {
  const word = raw.replace(/[.,]$/, "");
  return { index, word, after: raw.slice(word.length), sounds: SOUND_COUNTS[index] ?? 3 };
});

const OMITTED = 17;

const VOICED_TH =
  "Rest the tip of your tongue lightly between your teeth and let your voice buzz through the gap. Touch your throat: it should vibrate.";

const ENTRIES: Readonly<Record<number, Entry>> = {
  1: {
    symbols: { "en-US": "θ ɔː t", "en-GB": "θ ɔː t" },
    family: "TH sounds",
    note: "Rest the tip of your tongue lightly between your teeth and blow gently. Hold a hand in front of your mouth: you should feel a steady stream of air, not a sharp /s/.",
  },
  4: {
    symbols: { "en-US": "h aʊ s", "en-GB": "h aʊ s" },
    family: "Initial H",
    note: "Open your mouth for the vowel and breathe out before your voice starts. Hold a hand in front of your lips: you should feel a puff of warm air.",
  },
  7: {
    symbols: { "en-US": "h ɪ ɫ", "en-GB": "h ɪ ɫ" },
    family: "Dark L",
    note: "Put the tip of your tongue behind your top teeth and raise the back of it. Hold the sound: it should ring low, close to the vowel of book, not bright like a French l.",
  },
  13: {
    symbols: { "en-US": "h ɛ ð ɚ", "en-GB": "h ɛ ð ə" },
    stressed: true,
    family: "TH sounds",
    note: VOICED_TH,
  },
  17: {
    symbols: { "en-US": "ð ə", "en-GB": "ð ə" },
    note: "Read the phrase around it again without rushing, and give the word its own short beat. Tap the table once for each word.",
  },
  21: {
    symbols: { "en-US": "b ɹ ʌ ð ɚ z", "en-GB": "b ɹ ʌ ð ə z" },
    stressed: true,
    family: "TH sounds",
    note: VOICED_TH,
  },
};

const READINGS: Record<Accent, readonly [Reading, Reading]> = {
  "en-US": [
    {
      scores: { accuracy: 84, fluency: 83, completeness: 95, prosody: 61 },
      words: {
        1: [38, 88, 92],
        4: [61, 90, 88],
        7: [92, 86, 63],
        13: [90, 93, 34, 87],
        17: null,
        21: [89, 85, 90, 42, 88, 93],
      },
    },
    {
      scores: { accuracy: 88, fluency: 86, completeness: 100, prosody: 66 },
      words: {
        1: [67, 90, 93],
        7: [93, 88, 71],
        13: [92, 94, 45, 88],
        21: [90, 87, 92, 64, 89, 94],
      },
    },
  ],
  "en-GB": [
    {
      scores: { accuracy: 84, fluency: 81, completeness: 95, prosody: null },
      words: {
        1: [41, 89, 90],
        4: [64, 88, 91],
        7: [90, 87, 61],
        13: [88, 91, 37, 90],
        17: null,
        21: [87, 84, 91, 44, 86, 92],
      },
    },
    {
      scores: { accuracy: 88, fluency: 85, completeness: 100, prosody: null },
      words: {
        1: [69, 91, 92],
        7: [91, 90, 74],
        13: [90, 93, 48, 91],
        21: [89, 88, 90, 66, 90, 93],
      },
    },
  ],
};

const HEARD: Readonly<Record<string, string>> = { θ: "s", ð: "z" };

const MARK_LABELS: Record<Mark, string> = {
  strong: "Well said",
  work: "Needs work",
  missed: "Missed",
  omitted: "Omitted",
};

const QUARTET = [
  { key: "accuracy", label: "Accuracy" },
  { key: "fluency", label: "Fluency" },
  { key: "completeness", label: "Completeness" },
  { key: "prosody", label: "Prosody" },
] as const;

const READ_MS = 5600;
const SPOKEN_SECONDS = 9;
const WAVE = { bars: 96, step: 4, height: 32 };

function bandOf(score: number): Band {
  if (score >= 80) {
    return "strong";
  }
  return score >= 60 ? "work" : "missed";
}

function wordScore(scores: readonly number[]): number {
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return Math.round(Math.min(...scores) * 0.7 + mean * 0.3);
}

function markOf(scores: readonly number[] | null): Mark {
  return scores === null ? "omitted" : bandOf(wordScore(scores));
}

function readingAt(accent: Accent, count: number): Reading {
  return READINGS[accent][count > 1 ? 1 : 0];
}

function openingNote(reading: Reading): number {
  const scored = Object.entries(reading.words).flatMap(([index, scores]) =>
    scores ? [{ index: Number(index), score: wordScore(scores) }] : [],
  );
  return scored.reduce((low, entry) => (entry.score < low.score ? entry : low)).index;
}

function schedule(skipsOmitted: boolean): Slot[] {
  const weights = TOKENS.map((token) =>
    skipsOmitted && token.index === OMITTED
      ? { spoken: 0, pause: 0 }
      : { spoken: 1 + token.sounds, pause: token.after === "." ? 5 : 0.4 },
  );
  const total = weights.reduce((sum, { spoken, pause }) => sum + spoken + pause, 0);
  let cursor = 0;
  return weights.map(({ spoken, pause }) => {
    const slot = { start: cursor / total, end: (cursor + spoken) / total };
    cursor += spoken + pause;
    return slot;
  });
}

function waveLevels(slots: readonly Slot[]): number[] {
  return Array.from({ length: WAVE.bars }, (_, bar) => {
    const at = (bar + 0.5) / WAVE.bars;
    const slot = slots.find(({ start, end }) => at >= start && at < end);
    if (!slot) {
      return 0.04;
    }
    const envelope = Math.sin((Math.PI * (at - slot.start)) / (slot.end - slot.start));
    const grain = Math.abs(Math.sin(bar * 12.9898) * 43.7585) % 1;
    return 0.16 + 0.74 * envelope * (0.45 + 0.55 * grain);
  });
}

function wavePath(levels: readonly number[], from: number, to: number): string {
  return levels
    .flatMap((level, bar) => {
      const at = (bar + 0.5) / WAVE.bars;
      if (at < from || at >= to) {
        return [];
      }
      const half = Math.max(0.5, (level * WAVE.height) / 2);
      const x = (bar + 0.5) * WAVE.step;
      const middle = WAVE.height / 2;
      return [`M${x} ${(middle - half).toFixed(1)}V${(middle + half).toFixed(1)}`];
    })
    .join("");
}

function soundsOf(entry: Entry, accent: Accent): string[] {
  return entry.symbols[accent].split(" ");
}

function seconds(value: number): string {
  return `0:${String(Math.floor(value)).padStart(2, "0")}`;
}

function Gloss({ entry, accent, weakest }: { entry: Entry; accent: Accent; weakest: number }) {
  const sounds = soundsOf(entry, accent);
  return (
    <span className="pf-gloss" aria-hidden="true">
      {entry.stressed && "ˈ"}
      {sounds.slice(0, weakest).join("")}
      <b>{sounds[weakest]}</b>
      {sounds.slice(weakest + 1).join("")}
    </span>
  );
}

function Bar({ score }: { score: number | null }) {
  return (
    <span
      className="pf-bar"
      style={{ "--score": `${score ?? 0}%` } as CSSProperties}
      aria-hidden="true"
    >
      {score !== null && <span />}
    </span>
  );
}

function Note({ text }: { text: string }) {
  const parts = text.split(/(\/[^/]+\/)/).map((part, position) => ({ part, position }));
  return (
    <p className="pf-note">
      {parts.map(({ part, position }) =>
        part.startsWith("/") ? (
          <span key={position} className="pf-ipa">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function WordNotes({
  index,
  scores,
  accent,
}: {
  index: number;
  scores: readonly number[] | null;
  accent: Accent;
}) {
  const entry = ENTRIES[index];
  if (!entry) {
    return null;
  }
  const mark = markOf(scores);
  const sounds = soundsOf(entry, accent).map((symbol, position) => ({ symbol, position }));
  const ipa = `${entry.stressed ? "ˈ" : ""}${sounds.map(({ symbol }) => symbol).join("")}`;
  return (
    <>
      <p className="pf-selected">
        <b lang={accent}>{TOKENS[index]?.word}</b>
        <span className="pf-ipa">/{ipa}/</span>
      </p>
      <p className="pf-verdict">
        <b data-mark={mark}>{MARK_LABELS[mark]}</b>
        {scores ? `, ${wordScore(scores)} out of 100` : ", in the text but not heard"}
        {entry.family && <span>{entry.family}</span>}
      </p>
      {scores && (
        <ul className="pf-sounds" data-heard={accent === "en-US"} aria-label="Score by sound">
          {sounds.map(({ symbol, position }) => {
            const score = scores[position] ?? 0;
            const heard = score < 60 ? HEARD[symbol] : undefined;
            return (
              <li key={position} data-band={bandOf(score)}>
                <span className="pf-symbol">{symbol}</span>
                <Bar score={score} />
                <span className="pf-score">{score}</span>
                {accent === "en-US" && (
                  <span className="pf-heard">
                    {heard && (
                      <>
                        heard <span className="pf-ipa">{heard}</span>
                      </>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Note text={entry.note} />
    </>
  );
}

export function ParagraffePreview() {
  const [accent, setAccent] = useState<Accent>("en-US");
  const [count, setCount] = useState(1);
  const [selected, setSelected] = useState(() => openingNote(readingAt("en-US", 1)));
  const [progress, setProgress] = useState<number | null>(null);
  const frame = useRef<number | null>(null);

  const reading = progress !== null;
  const result = readingAt(accent, count);
  const skipsOmitted = !reading && result.words[OMITTED] === null;
  const slots = useMemo(() => schedule(skipsOmitted), [skipsOmitted]);
  const levels = useMemo(() => waveLevels(slots), [slots]);
  const markCount = Object.keys(result.words).length;
  const picked = slots[selected] ?? { start: 0, end: 0 };

  const stop = () => {
    if (frame.current !== null) {
      window.cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    setProgress(null);
  };

  useEffect(
    () => () => {
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current);
      }
    },
    [],
  );

  const chooseAccent = (next: Accent) => {
    stop();
    setAccent(next);
    setCount(1);
    setSelected(openingNote(readingAt(next, 1)));
  };

  const land = () => {
    stop();
    setCount(count + 1);
    setSelected(openingNote(readingAt(accent, count + 1)));
  };

  const readAloud = () => {
    if (reading) {
      stop();
      return;
    }
    if (prefersReducedMotion()) {
      land();
      return;
    }
    const started = performance.now();
    const tick = (now: number) => {
      const next = Math.max(0, (now - started) / READ_MS);
      if (next >= 1) {
        land();
        return;
      }
      setProgress(next);
      frame.current = window.requestAnimationFrame(tick);
    };
    setProgress(0);
    frame.current = window.requestAnimationFrame(tick);
  };

  return (
    <div className="pf">
      <div className="pf-app">
        <div className="pf-head">
          <p className="pf-source">
            <b>The house on the hill</b>
            <span>{TOKENS.length} words</span>
          </p>
          <fieldset className="pf-accents">
            <legend className="sr-only">Target accent</legend>
            {ACCENTS.map((entry) => (
              <label key={entry}>
                <input
                  type="radio"
                  name="paragraffe-accent"
                  className="sr-only"
                  value={entry}
                  checked={entry === accent}
                  onChange={() => chooseAccent(entry)}
                />
                <span>{entry}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="pf-page">
          <p className="pf-text" lang={accent}>
            {TOKENS.map((token) => {
              const { index, word, after } = token;
              const scores = reading ? undefined : result.words[index];
              const entry = ENTRIES[index];
              const slot = slots[index];
              const playing =
                progress !== null &&
                slot !== undefined &&
                progress >= slot.start &&
                progress < slot.end;
              const mark = scores === undefined ? null : markOf(scores);
              return (
                <span key={index}>
                  <span className="pf-token">
                    {scores === undefined || mark === null || !entry ? (
                      <span className="pf-word" data-playing={playing || undefined}>
                        {word}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="pf-word"
                        data-mark={mark}
                        aria-pressed={index === selected}
                        aria-label={`${word}, ${MARK_LABELS[mark].toLowerCase()}${scores ? `, ${wordScore(scores)} out of 100` : ""}`}
                        style={{ "--at": index } as CSSProperties}
                        onClick={() => setSelected(index)}
                      >
                        {word}
                        {scores && (
                          <Gloss
                            entry={entry}
                            accent={accent}
                            weakest={scores.indexOf(Math.min(...scores))}
                          />
                        )}
                      </button>
                    )}
                    {after}
                  </span>{" "}
                </span>
              );
            })}
          </p>

          <ul className="pf-quartet" aria-label="This reading">
            {QUARTET.map(({ key, label }) => {
              const score = reading ? null : result.scores[key];
              const unscored = !reading && score === null;
              return (
                <li key={key} data-band={score === null ? undefined : bandOf(score)}>
                  <span>{label}</span>
                  {unscored ? (
                    <span className="pf-unscored">Not scored</span>
                  ) : (
                    <>
                      <Bar score={score} />
                      <span className="pf-score">{score}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <section className="pf-margin" aria-label="Margin notes">
          {reading ? (
            <p className="pf-waiting">
              Nothing interrupts a reading. The marks arrive when the last word is spoken.
            </p>
          ) : (
            <WordNotes index={selected} scores={result.words[selected] ?? null} accent={accent} />
          )}
        </section>

        <div className="pf-dock">
          <button type="button" className="pf-read" data-reading={reading} onClick={readAloud}>
            {reading ? "Stop" : "Read aloud"}
          </button>
          <svg
            className="pf-wave"
            viewBox={`0 0 ${WAVE.bars * WAVE.step} ${WAVE.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {reading ? (
              <>
                <path
                  data-ink="idle"
                  d={`M${progress * WAVE.bars * WAVE.step} ${WAVE.height / 2}H${WAVE.bars * WAVE.step}`}
                />
                <path data-ink="live" d={wavePath(levels, 0, progress)} />
              </>
            ) : (
              <>
                <path data-ink="rest" d={wavePath(levels, 0, 1)} />
                <path data-ink="picked" d={wavePath(levels, picked.start, picked.end)} />
              </>
            )}
          </svg>
          <p className="pf-status">
            <span className="pf-time">
              {progress !== null && `${seconds(progress * SPOKEN_SECONDS)} / `}
              {seconds(SPOKEN_SECONDS)}
            </span>
            <span aria-live="polite">
              {reading ? "Listening" : `Reading ${count}, ${markCount} marks`}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
