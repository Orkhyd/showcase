import { type CSSProperties, useState } from "react";
import { ALL_PAGES, type CourseId, LABS, type Lab, noteName, squareWave } from "./rubricLabs";

type Values = readonly [number, number];

const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23] as const;
const BLACK_KEYS = [
  [1, 0],
  [3, 1],
  [6, 3],
  [8, 4],
  [10, 5],
  [13, 7],
  [15, 8],
  [18, 10],
  [20, 11],
  [22, 12],
] as const;
const GRID = [-4, -3, -2, -1, 0, 1, 2, 3, 4] as const;
const WAVE_POINTS = 480;

function Paragraph({ values: [measure, leading] }: { values: Values }) {
  return (
    <div className="rb-paragraph">
      <p style={{ width: `${measure * 0.47}em`, lineHeight: leading }}>
        A line of text is a path for the eye. Too long, and the eye loses its way back. Too short,
        and it is always turning round. The longer the line, the more space it needs below.
      </p>
    </div>
  );
}

function Disc({ values: [radius, soft] }: { values: Values }) {
  const inner = Math.max(0, radius - soft);
  const edge = soft ? `1.0 - smoothstep(-${(soft / 100).toFixed(2)}, 0.0, d)` : "step(d, 0.0)";
  const style = {
    background: `radial-gradient(circle closest-side, #ff4f30 ${inner}%, #17120f ${radius}%)`,
  };
  return (
    <div className="rb-shader">
      <div style={style} />
      <pre>{`float d = length(p) - ${(radius / 100).toFixed(2)};\nfloat ink = ${edge};`}</pre>
    </div>
  );
}

function Keyboard({ values: [root, distance] }: { values: Values }) {
  const mark = (note: number) =>
    note === root ? "#ff4f30" : note === root + distance ? "#ffb3a0" : undefined;
  return (
    <svg viewBox="0 0 280 96" aria-hidden="true">
      {WHITE_KEYS.map((note, at) => (
        <g key={note}>
          <rect
            x={at * 20 + 0.5}
            y="0.5"
            width="19"
            height="95"
            fill={mark(note) ?? "#fff"}
            stroke="#17120f"
          />
          {mark(note) ? (
            <text x={at * 20 + 10} y="88" fontSize="10" fontWeight="700" textAnchor="middle">
              {noteName(note)}
            </text>
          ) : null}
        </g>
      ))}
      {BLACK_KEYS.map(([note, after]) => (
        <rect
          key={note}
          x={after * 20 + 14}
          y="0.5"
          width="12"
          height="58"
          fill={mark(note) ?? "#17120f"}
          stroke="#17120f"
        />
      ))}
    </svg>
  );
}

function Contrast({ values: [text, ground] }: { values: Values }) {
  const grey = (lightness: number) => {
    const channel = Math.round((lightness / 100) * 255);
    return `rgb(${channel} ${channel} ${channel})`;
  };
  return (
    <div className="rb-contrast" style={{ color: grey(text), background: grey(ground) }}>
      <b>Save your changes?</b>
      <span>They are kept on this device only.</span>
    </div>
  );
}

function Grid({ values: [stretch, shear] }: { values: Values }) {
  const at = (x: number, y: number) => `${(stretch * x + shear * y) * 24} ${-y * 24}`;
  return (
    <svg viewBox="-140 -62 280 104" aria-hidden="true">
      {GRID.map((line) => (
        <path
          key={line}
          d={`M${at(line, -4)}L${at(line, 4)}M${at(-4, line)}L${at(4, line)}`}
          stroke="#17120f"
          strokeOpacity={line === 0 ? 0.8 : 0.22}
        />
      ))}
      <path
        d={`M${at(0, 0)}L${at(1, 0)}L${at(1, 1)}L${at(0, 1)}Z`}
        fill={stretch < 0 ? "#ffb3a0" : "#ff4f30"}
        stroke="#17120f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Wave({ values: [terms, periods] }: { values: Values }) {
  const line = Array.from({ length: WAVE_POINTS + 1 }, (_, index) => {
    const along = index / WAVE_POINTS;
    const y = 48 - squareWave(terms, along * periods) * 32;
    return `${index ? "L" : "M"}${(along * 280).toFixed(1)} ${y.toFixed(1)}`;
  }).join("");
  return (
    <svg viewBox="0 0 280 96" aria-hidden="true">
      <path d="M0 48H280" stroke="#17120f" strokeOpacity="0.3" />
      <path d={line} fill="none" stroke="#c92a10" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Dots({ values: [dot, steps] }: { values: Values }) {
  const style = {
    "--dot": `${dot}px`,
    filter: `blur(${steps * 1.6}px)`,
  } as CSSProperties;
  return (
    <div className="rb-dots">
      <div style={style} />
    </div>
  );
}

const STAGES: Record<CourseId, (props: { values: Values }) => React.JSX.Element> = {
  type: Paragraph,
  shaders: Disc,
  music: Keyboard,
  colour: Contrast,
  linear: Grid,
  sound: Wave,
  painting: Dots,
};

const startOf = (lab: Lab): Values => [lab.knobs[0].start, lab.knobs[1].start];

export function RubricPreview() {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Values>(() => startOf(LABS[0] as Lab));
  const lab = LABS[index] as Lab;
  const Stage = STAGES[lab.id];

  const pick = (next: number) => {
    setIndex(next);
    setValues(startOf(LABS[next] as Lab));
  };

  return (
    <div className="rb">
      <div className="rb-menu">
        <p>
          <b>Rubric</b> {LABS.length} courses, {ALL_PAGES} pages
        </p>
        <fieldset>
          <legend className="sr-only">Course</legend>
          {LABS.map((entry, at) => (
            <label key={entry.id}>
              <input
                type="radio"
                name="rb-course"
                className="sr-only"
                checked={at === index}
                onChange={() => pick(at)}
              />
              <span>{entry.course}</span>
              <small>{entry.pages}</small>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="rb-lesson">
        <div className="rb-cover" data-field={lab.field}>
          <h3>{lab.lesson}</h3>
          <p>{lab.sub}</p>
        </div>
        <div className="rb-lab">
          <div className="rb-knobs">
            {lab.knobs.map((knob, at) => {
              const value = values[at] as number;
              const shown = lab.id === "music" && at === 0 ? noteName(value) : value + knob.unit;
              return (
                <label key={`${lab.id}-${knob.label}`}>
                  <span>
                    {knob.label} <b>{shown}</b>
                  </span>
                  <input
                    type="range"
                    min={knob.min}
                    max={knob.max}
                    step={knob.step}
                    value={value}
                    aria-valuetext={String(shown)}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      setValues(([first, second]) => (at === 0 ? [next, second] : [first, next]));
                    }}
                  />
                </label>
              );
            })}
          </div>
          <div className="rb-stage">
            <Stage values={values} />
          </div>
          <output>{lab.read(values[0], values[1])}</output>
        </div>
      </div>
    </div>
  );
}
