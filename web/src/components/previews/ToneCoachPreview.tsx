import { Mic, RotateCcw } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./timecode";

type Status = "great" | "close";
type Variant = "canonical" | "sandhi" | "neutral";

interface Syllable {
  hanzi: string;
  written: string;
  said: string;
  tone: number;
  variant: Variant;
  target: readonly number[];
}

interface Pair {
  id: string;
  label: string;
  word: string;
  gloss: string;
  syllables: readonly Syllable[];
  slip: { index: number; shape: readonly number[]; score: number; note: string };
  scores: readonly number[];
}

const PAIRS: readonly Pair[] = [
  {
    id: "33",
    label: "3+3",
    word: "你好",
    gloss: "hello",
    syllables: [
      { hanzi: "你", written: "nǐ", said: "ní", tone: 2, variant: "sandhi", target: [3, 5] },
      {
        hanzi: "好",
        written: "hǎo",
        said: "hǎo",
        tone: 3,
        variant: "canonical",
        target: [2, 1, 4],
      },
    ],
    slip: {
      index: 0,
      shape: [2.4, 1.3, 2.6],
      score: 64,
      note: "你 dipped like a full 3rd. Before 好 it rises like tone 2.",
    },
    scores: [91, 94],
  },
  {
    id: "12",
    label: "1+2",
    word: "中国",
    gloss: "China",
    syllables: [
      {
        hanzi: "中",
        written: "zhōng",
        said: "zhōng",
        tone: 1,
        variant: "canonical",
        target: [5, 5],
      },
      { hanzi: "国", written: "guó", said: "guó", tone: 2, variant: "canonical", target: [3, 5] },
    ],
    slip: {
      index: 1,
      shape: [4.3, 4.9],
      score: 71,
      note: "国 started too high. Drop to the middle, then climb.",
    },
    scores: [96, 89],
  },
  {
    id: "44",
    label: "4+4",
    word: "电话",
    gloss: "phone",
    syllables: [
      { hanzi: "电", written: "diàn", said: "diàn", tone: 4, variant: "canonical", target: [5, 1] },
      { hanzi: "话", written: "huà", said: "huà", tone: 4, variant: "canonical", target: [5, 1] },
    ],
    slip: {
      index: 1,
      shape: [4.6, 2.9],
      score: 73,
      note: "话 fell only halfway. Let it drop all the way to 1.",
    },
    scores: [93, 90],
  },
  {
    id: "45",
    label: "4+5",
    word: "谢谢",
    gloss: "thank you",
    syllables: [
      { hanzi: "谢", written: "xiè", said: "xiè", tone: 4, variant: "canonical", target: [5, 1] },
      { hanzi: "谢", written: "xie", said: "xie", tone: 5, variant: "neutral", target: [2, 1.5] },
    ],
    slip: {
      index: 1,
      shape: [4.2, 2.4],
      score: 69,
      note: "The second 谢 is stressed. Keep it short, light and low.",
    },
    scores: [92, 88],
  },
];

const VIEW = { width: 320, height: 172, left: 44, right: 312, top: 12, bottom: 132 };
const CHAO = { low: 0.5, high: 5.5 };
const SAMPLES = 18;
const TAKE_MS = 1500;

function letterLevels(tone: number, variant: Variant): readonly number[] {
  if (variant === "neutral" || tone === 5) {
    return [3];
  }
  return (
    ({ 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1] } as Record<number, number[]>)[tone] ?? [3]
  );
}

function ToneLetter({ tone, variant }: { tone: number; variant: Variant }) {
  const levels = letterLevels(tone, variant);
  const y = (level: number) => 3 + ((5 - level) / 4) * 16;
  const step = levels.length > 1 ? 15 / (levels.length - 1) : 0;
  return (
    <svg className="tc-letter" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
      <line x1="18" y1="3" x2="18" y2="19" />
      {levels.length === 1 ? (
        <circle cx="10" cy={y(levels[0] ?? 3)} r="2.2" />
      ) : (
        <polyline points={levels.map((level, i) => `${3 + i * step},${y(level)}`).join(" ")} />
      )}
    </svg>
  );
}

function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

function along(levels: readonly number[], t: number): number {
  if (levels.length < 2) {
    return levels[0] ?? 3;
  }
  const scaled = Math.min(0.9999, Math.max(0, t)) * (levels.length - 1);
  const i = Math.floor(scaled);
  const a = levels[i] ?? 3;
  const b = levels[i + 1] ?? a;
  return a + (b - a) * ease(scaled - i);
}

function yOf(chao: number): number {
  const clamped = Math.min(CHAO.high + 0.3, Math.max(CHAO.low - 0.3, chao));
  return VIEW.top + ((CHAO.high - clamped) / (CHAO.high - CHAO.low)) * (VIEW.bottom - VIEW.top);
}

function span(index: number, count: number): { x0: number; x1: number } {
  const width = (VIEW.right - VIEW.left) / count;
  return { x0: VIEW.left + index * width, x1: VIEW.left + (index + 1) * width };
}

function xIn(index: number, count: number, t: number): number {
  const { x0, x1 } = span(index, count);
  const pad = (x1 - x0) * 0.1;
  return x0 + pad + (x1 - x0 - pad * 2) * t;
}

function ts(): number[] {
  return Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
}

function line(points: readonly [number, number][]): string {
  return points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
}

function corridor(levels: readonly number[], index: number, count: number): string {
  const upper = ts().map(
    (t) => [xIn(index, count, t), yOf(along(levels, t) + 0.5)] as [number, number],
  );
  const lower = ts()
    .map((t) => [xIn(index, count, t), yOf(along(levels, t) - 0.5)] as [number, number])
    .reverse();
  return `${line([...upper, ...lower])} Z`;
}

function nativePath(levels: readonly number[], index: number, count: number): string {
  return line(
    ts().map((t) => [
      xIn(index, count, 0.04 + t * 0.92),
      yOf(along(levels, t) + 0.16 * Math.sin(Math.PI * t) - 0.08),
    ]),
  );
}

interface Point {
  x: number;
  y: number;
  energy: number;
  at: number;
}

function takePoints(pair: Pair, take: number): Point[][] {
  const count = pair.syllables.length;
  return pair.syllables.map((syllable, index) => {
    const slipped = take === 0 && pair.slip.index === index;
    const shape = slipped ? pair.slip.shape : syllable.target;
    const short = syllable.variant === "neutral" ? 0.62 : 1;
    return ts().map((t) => {
      const wobble = 0.14 * Math.sin(t * 9 + index * 2 + take);
      return {
        x: xIn(index, count, 0.06 + t * 0.86 * short),
        y: yOf(along(shape, t) + wobble),
        energy: Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.55,
        at: (index + 0.06 + t * 0.86 * short) / count,
      };
    });
  });
}

function ribbon(points: readonly Point[]): string {
  if (points.length < 2) {
    return "";
  }
  const width = (p: Point) => 1 + 3.6 * p.energy;
  const upper = points.map((p) => [p.x, p.y - width(p)] as [number, number]);
  const lower = points.map((p) => [p.x, p.y + width(p)] as [number, number]).reverse();
  return `${line([...upper, ...lower])} Z`;
}

export function ToneCoachPreview() {
  const [pairId, setPairId] = useState("33");
  const [takes, setTakes] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const frame = useRef<number | null>(null);

  const pair = PAIRS.find((entry) => entry.id === pairId) ?? (PAIRS[0] as Pair);
  const count = pair.syllables.length;
  const taken = takes[pair.id] ?? 0;
  const recording = progress !== null;
  const changed = pair.syllables.some((s) => s.written !== s.said);

  useEffect(
    () => () => {
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current);
      }
    },
    [],
  );

  const stop = () => {
    if (frame.current !== null) {
      window.cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    setProgress(null);
  };

  const choose = (id: string) => {
    stop();
    setShown(null);
    setPairId(id);
  };

  const land = (take: number) => {
    frame.current = null;
    setProgress(null);
    setShown(take);
    setTakes((map) => ({ ...map, [pair.id]: take + 1 }));
  };

  const speak = () => {
    if (recording) {
      return;
    }
    const take = taken;
    setShown(null);
    if (prefersReducedMotion()) {
      land(take);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / TAKE_MS);
      setProgress(p);
      if (p < 1) {
        frame.current = window.requestAnimationFrame(tick);
      } else {
        land(take);
      }
    };
    setProgress(0);
    frame.current = window.requestAnimationFrame(tick);
  };

  const liveTake = recording ? taken : (shown ?? 0);
  const points = recording || shown !== null ? takePoints(pair, liveTake) : [];
  const live = recording ? points.map((list) => list.filter((p) => p.at <= (progress ?? 0))) : [];
  const head = live.flat().at(-1);
  const verdict =
    shown === null
      ? null
      : pair.syllables.map((syllable, index) => {
          const slipped = shown === 0 && pair.slip.index === index;
          const status: Status = slipped ? "close" : "great";
          return {
            syllable,
            status,
            score: slipped ? pair.slip.score : (pair.scores[index] ?? 90),
            note: slipped ? pair.slip.note : "Inside the corridor from onset to release.",
          };
        });
  const sealed = verdict?.every((entry) => entry.status === "great") ?? false;
  const overall =
    verdict === null
      ? null
      : Math.round(verdict.reduce((sum, entry) => sum + entry.score, 0) / verdict.length);

  return (
    <div className="tc">
      <fieldset className="tc-pairs">
        <legend className="sr-only">Tone pair</legend>
        {PAIRS.map((entry) => (
          <label key={entry.id} className="tc-pair">
            <input
              type="radio"
              name="tone-coach-pair"
              className="sr-only"
              value={entry.id}
              checked={entry.id === pair.id}
              onChange={() => choose(entry.id)}
            />
            <span className="tc-pair-tones data">{entry.label}</span>
            <span className="tc-pair-word" lang="zh-Hans">
              {entry.word}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="tc-plate">
        <p className="tc-hanzi" lang="zh-Hans">
          {pair.word}
        </p>
        <div className="tc-plate-side">
          <p className="tc-pinyin">
            {changed && (
              <>
                <s className="tc-written" lang="zh-Latn-pinyin">
                  {pair.syllables.map((s) => s.written).join("")}
                </s>
                <span className="tc-arrow" aria-label="said as">
                  →
                </span>
              </>
            )}
            {pair.syllables.map((syllable, index) => (
              <span
                key={`${syllable.said}-${index}`}
                className="tc-syllable"
                data-changed={syllable.written !== syllable.said}
              >
                <ToneLetter tone={syllable.tone} variant={syllable.variant} />
                <span lang="zh-Latn-pinyin">{syllable.said}</span>
              </span>
            ))}
            {changed && <span className="tc-badge">sandhi</span>}
          </p>
          <p className="tc-gloss">
            {pair.gloss}
            <span className="p-muted"> · tone pair {pair.label}</span>
          </p>
        </div>
      </div>

      <figure className="tc-scope">
        <figcaption className="tc-legend">
          <span>
            <span className="tc-swatch" data-kind="corridor" aria-hidden="true" />
            target
          </span>
          <span>
            <span className="tc-swatch" data-kind="native" aria-hidden="true" />
            native · Xiaoxiao
          </span>
          <span>
            <span className="tc-swatch" data-kind="you" aria-hidden="true" />
            your take
          </span>
        </figcaption>
        <svg
          className="tc-staff"
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          role="img"
          aria-label={`${pair.word} on the five Chao levels: indigo target corridors, dashed native curve${verdict ? ", and your inked take" : ""}.`}
        >
          {[5, 4, 3, 2, 1].map((level) => (
            <g key={level}>
              <line
                className="tc-staff-line"
                data-level={level}
                x1={VIEW.left - 6}
                x2={VIEW.right}
                y1={yOf(level)}
                y2={yOf(level)}
              />
              <text className="tc-staff-label" x="6" y={yOf(level) + 3.5}>
                <tspan className="tc-staff-level">{level}</tspan>
                {level === 5 ? " high" : level === 1 ? " low" : ""}
              </text>
            </g>
          ))}
          {pair.syllables.slice(1).map((syllable, index) => {
            const x = span(index + 1, count).x0;
            return (
              <line
                key={`div-${syllable.hanzi}-${x}`}
                className="tc-divider"
                x1={x}
                x2={x}
                y1={VIEW.top - 4}
                y2={VIEW.bottom + 4}
              />
            );
          })}
          {pair.syllables.map((syllable, index) => (
            <g key={`c-${syllable.said}-${index}`}>
              <path className="tc-corridor" d={corridor(syllable.target, index, count)} />
              <path className="tc-native" d={nativePath(syllable.target, index, count)} />
              <text
                className="tc-staff-hanzi"
                x={(span(index, count).x0 + span(index, count).x1) / 2 - 12}
                y={VIEW.height - 14}
                lang="zh-Hans"
              >
                {syllable.hanzi}
              </text>
              <text
                className="tc-staff-pinyin"
                x={(span(index, count).x0 + span(index, count).x1) / 2 + 6}
                y={VIEW.height - 14}
                data-changed={syllable.written !== syllable.said}
              >
                {syllable.said}
              </text>
            </g>
          ))}
          {recording &&
            live.map((list, index) => (
              <path
                key={`live-${index}-${list.length}`}
                className="tc-ribbon-live"
                d={ribbon(list)}
              />
            ))}
          {recording && head && <circle className="tc-head" cx={head.x} cy={head.y} r="3.4" />}
          {verdict && (
            <g key={`${pair.id}-${shown}`}>
              {points.map((list, index) => {
                const status = verdict[index]?.status ?? "great";
                return (
                  <g key={`take-${index}-${status}`} data-status={status}>
                    <path className="tc-ribbon" d={ribbon(list)} />
                    <path
                      className="tc-voice"
                      d={line(list.map((p) => [p.x, p.y]))}
                      pathLength={1}
                      style={{ animationDelay: `${index * 90}ms` }}
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      </figure>

      <div className="tc-transport">
        <button
          type="button"
          className="tc-record"
          data-recording={recording}
          onClick={speak}
          aria-pressed={recording}
          style={{ "--level": head ? head.energy.toFixed(2) : "0" } as CSSProperties}
        >
          {shown === null || recording ? (
            <Mic size={18} aria-hidden="true" />
          ) : (
            <RotateCcw size={18} aria-hidden="true" />
          )}
          <span className="sr-only">
            {recording ? "Listening" : shown === null ? "Speak" : "Speak again"}
          </span>
        </button>
        <div className="tc-status" aria-live="polite">
          <p className="tc-status-main">
            {recording
              ? `listening · ${((progress ?? 0) * (TAKE_MS / 1000)).toFixed(1)} s`
              : shown === null
                ? "speak the pair"
                : `take ${shown + 1} · ${overall}`}
          </p>
          <p className="tc-status-sub">
            {recording
              ? "Praat F0 tracking your pitch"
              : shown === null
                ? `${count} syllables · corridors and native curve ready`
                : sealed
                  ? "every tone matched"
                  : "one tone to tighten, then speak again"}
          </p>
        </div>
        {sealed && (
          <span
            className="tc-seal"
            key={`seal-${pair.id}-${shown}`}
            lang="zh-Hans"
            title="All tones matched"
          >
            准
          </span>
        )}
      </div>

      {verdict && (
        <ul className="tc-cards" aria-label="Per-syllable verdict">
          {verdict.map((entry, index) => (
            <li
              key={`v-${entry.syllable.said}-${index}`}
              className="tc-card"
              data-status={entry.status}
            >
              <span className="tc-card-hanzi" lang="zh-Hans">
                {entry.syllable.hanzi}
              </span>
              <span className="tc-card-verdict">
                <b>{entry.status}</b>
                <span className="data">{entry.score}</span>
              </span>
              <span className="tc-card-note">{entry.note}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
