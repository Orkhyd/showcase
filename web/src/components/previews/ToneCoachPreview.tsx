import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { prefersReducedMotion } from "./timecode";
import {
  TONE_NAMES,
  TONE_WORDS,
  type ToneWord,
  targetLevel,
  verdict,
  voiceLevel,
} from "./toneWords";

const WIDTH = 400;
const HEIGHT = 300;
const LEVELS = [5, 4, 3, 2, 1] as const;
const TAKE_MS = 1700;
const POINTS = 40;

type Side = 0 | 1;

function height(level: number): number {
  return HEIGHT * (0.88 - ((level - 1) / 4) * 0.54);
}

function curve(levelAt: (at: number) => number, until = 1): string {
  return Array.from({ length: POINTS + 1 }, (_, index) => {
    const at = (index / POINTS) * until;
    return `${index ? "L" : "M"}${(at * WIDTH).toFixed(1)} ${height(levelAt(at)).toFixed(1)}`;
  }).join("");
}

function Field({ word, side, take }: { word: ToneWord; side: Side; take: number }) {
  const tone = word.spoken[side];
  const target = curve((at) => targetLevel(tone, at));
  const heard = Math.min(1, Math.max(0, take * 2 - side));
  const middle = (targetLevel(tone, 0.1) + targetLevel(tone, 0.5) + targetLevel(tone, 0.9)) / 3;
  const rewritten = word.tones[side] !== tone && tone !== "low";
  return (
    <div className="tc-field" data-tone={tone === "low" ? 3 : tone}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <path className="tc-ground" d={`${target}V${HEIGHT}H0Z`} />
        {LEVELS.map((level) => (
          <path key={level} className="tc-level" d={`M0 ${height(level)}H${WIDTH}`} />
        ))}
        <path className="tc-target" d={target} />
      </svg>
      <span className="tc-hanzi" lang="zh-Hans" data-low={middle < 3}>
        {word.hanzi[side]}
      </span>
      {heard > 0 ? (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <path
            className="tc-voice"
            d={curve((at) => voiceLevel(tone, word.take[side], at), heard)}
          />
        </svg>
      ) : null}
      <p className="tc-said">
        <b lang="zh-Latn-pinyin">{word.pinyin[side]}</b>
        <span>
          {TONE_NAMES[tone]}
          {rewritten ? `, written as tone ${word.tones[side]}` : ""}
        </span>
      </p>
      {take >= 1 ? (
        <p className="tc-score">
          <b>{word.scores[side]}</b>
          <span>{verdict(word.scores[side])}</span>
        </p>
      ) : null}
    </div>
  );
}

export function ToneCoachPreview() {
  const [index, setIndex] = useState(0);
  const [take, setTake] = useState(1);
  const [listening, setListening] = useState(false);
  const word = TONE_WORDS[index] as ToneWord;
  const scored = take >= 1 && !listening;
  const total = Math.round((word.scores[0] + word.scores[1]) / 2);
  const rewritten = word.written.join(" ") !== word.pinyin.join(" ");

  useEffect(() => {
    if (!listening) {
      return;
    }
    const still = prefersReducedMotion();
    let frame = 0;
    let started: number | null = null;
    const tick = (now: number) => {
      started ??= now;
      const share = Math.min(1, (now - started) / TAKE_MS);
      if (!still || share === 1) {
        setTake(share);
      }
      if (share === 1) {
        setListening(false);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [listening]);

  const pick = (next: number) => {
    setIndex(next);
    setTake(0);
    setListening(false);
  };

  const speak = () => {
    setTake(0);
    setListening(true);
  };

  return (
    <div className="tc">
      <div className="tc-scope">
        <ol className="tc-levels" aria-hidden="true">
          {LEVELS.map((level) => (
            <li key={level} style={{ top: `${(height(level) / HEIGHT) * 100}%` }}>
              {level}
            </li>
          ))}
        </ol>
        <Field word={word} side={0} take={take} />
        <Field word={word} side={1} take={take} />
      </div>

      <div className="tc-words">
        <p>
          {rewritten ? (
            <>
              <s>{word.written.join(" ")}</s> <ArrowRight size={13} aria-label="becomes" />{" "}
            </>
          ) : null}
          {word.pinyin.join(" ")} <b>{word.meaning}</b>
        </p>
        <fieldset>
          <legend className="sr-only">Word to say</legend>
          {TONE_WORDS.map((entry, at) => (
            <label key={entry.meaning}>
              <input
                type="radio"
                name="tc-word"
                className="sr-only"
                checked={at === index}
                onChange={() => pick(at)}
              />
              <span lang="zh-Hans">{entry.hanzi.join("")}</span>
              <span className="sr-only">, {entry.meaning}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="tc-say">
        {scored ? <b className="tc-total">{total}</b> : null}
        <output>
          <span>{listening ? "Listening…" : scored ? word.advice : word.note}</span>
          <small>Sample voice. This preview never uses your microphone.</small>
        </output>
        <button type="button" onClick={speak} disabled={listening}>
          {listening ? "Listening…" : scored ? "Say it again" : "Say it"}
        </button>
      </div>
    </div>
  );
}
