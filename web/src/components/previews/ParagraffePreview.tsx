import { Pause, Play } from "lucide-react";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Mouth } from "./Mouth";
import { type Mark, READING, READING_SECONDS, type ReadWord } from "./reading";
import { prefersReducedMotion } from "./timecode";
import { usePlayhead } from "./usePlayhead";

const NOTES = READING.flatMap((word, index) =>
  word.mark ? [{ index, word, mark: word.mark }] : [],
);
const FIRST = NOTES[0]?.index ?? 0;
const SCORES: readonly { name: string; value: number }[] = [
  { name: "Accuracy", value: 82 },
  { name: "Fluency", value: 88 },
  { name: "Completeness", value: 100 },
  { name: "Prosody", value: 71 },
];
const BARS = Array.from({ length: 46 }, (_, index) => {
  const at = ((index + 0.5) / 46) * READING_SECONDS;
  const word = READING.find(({ from, to }) => at >= from && at < to);
  const loud = word ? 7 + ((index * 7) % 5) * 2.4 : 1.5;
  return { at, loud, kind: word?.mark?.kind };
});
const SHOW_SAID_MS = 850;

function Ipa({ mark }: { mark: Mark }) {
  const [before, sound, after] = mark.ipa;
  return (
    <span className="pf-ipa">
      /{before}
      <b>{sound}</b>
      {after}/
    </span>
  );
}

export function ParagraffePreview() {
  const voice = usePlayhead(0, READING_SECONDS);
  const [open, setOpen] = useState(FIRST);
  const [aiming, setAiming] = useState(true);
  const [mode, setMode] = useState<"play" | "read">("play");
  const [link, setLink] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLButtonElement>(null);
  const note = useRef<HTMLElement>(null);
  const turn = useRef(0);
  const reading = mode === "read" && voice.playing;
  const current = voice.playing ? READING.findIndex(({ to }) => voice.time < to) : -1;

  const pick = useCallback((index: number) => {
    window.clearTimeout(turn.current);
    setOpen(index);
    if (prefersReducedMotion()) {
      setAiming(true);
      return;
    }
    setAiming(false);
    turn.current = window.setTimeout(() => setAiming(true), SHOW_SAID_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(turn.current), []);

  useEffect(() => {
    if (!reading && READING[current]?.mark) {
      pick(current);
    }
  }, [reading, current, pick]);

  useLayoutEffect(() => {
    const draw = () => {
      const boxes = [root, page, word, note].map((ref) => ref.current?.getBoundingClientRect());
      const [all, text, from, to] = boxes;
      if (!all || !text || !from || !to || to.left < text.right - 1) {
        setLink("");
        return;
      }
      const under = from.bottom - all.top + 2;
      const edge = to.left - all.left;
      setLink(`M${from.left - all.left} ${under}H${edge - 16}L${edge} ${to.top - all.top + 2.5}`);
    };
    draw();
    document.fonts.ready.then(draw);
    const watch = new ResizeObserver(draw);
    if (root.current) {
      watch.observe(root.current);
    }
    return () => watch.disconnect();
  });

  const press = (index: number) => {
    voice.pause();
    pick(index);
  };

  const start = (next: "play" | "read") => {
    setMode(next);
    voice.seek(0);
    voice.play();
  };

  const textOf = ({ text, after, from, mark }: ReadWord, index: number) => {
    const now = index === current;
    if (!mark || reading) {
      return (
        <span key={from}>
          <span className="pf-word" data-now={now} data-ahead={reading && index > current}>
            {text}
          </span>
          {after}{" "}
        </span>
      );
    }
    return (
      <span key={from}>
        <button
          type="button"
          ref={index === open ? word : undefined}
          className="pf-word"
          data-kind={mark.kind}
          aria-pressed={index === open}
          onClick={() => press(index)}
        >
          {text}
        </button>
        {after}{" "}
      </span>
    );
  };

  return (
    <div className="pf" ref={root} data-reading={reading}>
      <div className="pf-page" ref={page}>
        <h3>The house on the hill</h3>
        <p className="pf-sum">
          {reading
            ? "Listening to a sample voice."
            : "Five words to work on. Mostly one sound, th."}
        </p>
        <p className="pf-text" lang="en-US">
          {READING.map(textOf)}
        </p>
        <dl>
          {SCORES.map(({ name, value }) => (
            <div key={name} data-kind={value < 80 ? "work" : "strong"}>
              <dt>{name}</dt>
              <dd style={{ "--value": reading ? "0%" : `${value}%` } as CSSProperties}>
                {reading ? "–" : value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="pf-dock">
        <button
          type="button"
          className="pf-read"
          onClick={() => (reading ? voice.pause() : start("read"))}
        >
          <i />
          {reading ? "Stop" : "Read it again"}
        </button>
        <button
          type="button"
          className="pf-play"
          disabled={reading}
          onClick={() => (voice.playing ? voice.pause() : start("play"))}
          aria-label={voice.playing && !reading ? "Pause" : "Follow the reading"}
        >
          {voice.playing && !reading ? (
            <Pause size={16} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>
        <svg
          className="pf-wave"
          viewBox={`0 0 ${BARS.length * 5} 34`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {BARS.map(({ at, loud, kind }, index) => (
            <rect
              key={at}
              x={index * 5}
              y={17 - loud}
              width="2.4"
              height={loud * 2}
              rx="1.2"
              data-kind={reading ? undefined : kind}
              data-ahead={voice.playing && at > voice.time}
            />
          ))}
        </svg>
      </div>

      <div className="pf-margin">
        {reading ? (
          <p className="pf-hush">The notes come back when the reading ends.</p>
        ) : (
          NOTES.map(({ index, word: { text }, mark }) =>
            index === open ? (
              <section
                key={text}
                ref={note}
                className="pf-note"
                data-kind={mark.kind}
                aria-label={`Note on ${text}`}
              >
                <h4>
                  {text} <Ipa mark={mark} />
                </h4>
                <fieldset>
                  <legend className="sr-only">Mouth to show</legend>
                  <button type="button" aria-pressed={!aiming} onClick={() => setAiming(false)}>
                    You said {mark.said === "no h" ? "no h" : `/${mark.said}/`}
                  </button>
                  <button type="button" aria-pressed={aiming} onClick={() => setAiming(true)}>
                    Aim for /{mark.aim}/
                  </button>
                </fieldset>
                <Mouth sound={aiming ? mark.aim : mark.said} />
                <p>{mark.advice}</p>
              </section>
            ) : (
              <button key={text} type="button" className="pf-row" onClick={() => press(index)}>
                <b>{text}</b>
                <Ipa mark={mark} />
                <span>sounded like {mark.like}</span>
              </button>
            ),
          )
        )}
      </div>
      {reading ? null : (
        <svg className="pf-link" aria-hidden="true">
          <path d={link} data-kind={READING[open]?.mark?.kind} />
        </svg>
      )}
    </div>
  );
}
