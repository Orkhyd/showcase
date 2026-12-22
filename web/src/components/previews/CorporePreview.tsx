import { type CSSProperties, type ReactNode, useState } from "react";
import { type Box, CUTTINGS, type Layer, PART_ORDER, type Part } from "./corporeCuttings";
import {
  BONE_DAYS,
  type Day,
  FIRST_DAY,
  HABITS,
  type Habit,
  MUSCLE_DAYS,
  days,
  depthOf,
  isWhole,
  layerOf,
  nextDay,
  toggle,
} from "./corporeHabits";

type View = "corpore" | "cognita" | "linea";

interface ViewProps {
  day: Day;
  onToggle: (habit: Habit) => void;
}

const VIEWS: readonly { id: View; name: string }[] = [
  { id: "corpore", name: "Corpore" },
  { id: "cognita", name: "Terra Cognita" },
  { id: "linea", name: "Linea" },
];

const LEGEND: readonly { layer: Layer; text: string }[] = [
  { layer: "skin", text: "Skin" },
  { layer: "muscle", text: `Muscle, ${MUSCLE_DAYS} days` },
  { layer: "bone", text: `Bone, ${BONE_DAYS} days` },
];

const LINES = ["Morning", "Evening"] as const;

const STITCHES = BONE_DAYS - MUSCLE_DAYS;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const LAND = 124;

const picture = (name: string) => `${import.meta.env.BASE_URL}corpore/${name}.webp`;

function sewn(depth: number): string {
  const count = Math.min(STITCHES, Math.max(1, depth - MUSCLE_DAYS + 1));
  return `${"0.16 0.84 ".repeat(count - 1)}0.16 ${STITCHES - count + 0.84}`;
}

function Cutting({ part, depth }: { part: Part; depth: number }) {
  const layer = layerOf(depth);
  const { edge, [layer]: box } = CUTTINGS[part];
  const [x, y, width, height] = box;
  return (
    <>
      <image href={picture(`${part}-${layer}`)} x={x} y={y} width={width} height={height} />
      {layer === "muscle" ? (
        <path className="co-thread" d={edge} pathLength={STITCHES} strokeDasharray={sewn(depth)} />
      ) : null}
    </>
  );
}

function around([x, y, width, height]: Box): string {
  const pad = 14;
  return `${x - pad} ${y - pad} ${width + pad * 2} ${height + pad * 2}`;
}

function HabitButton({
  habit,
  day,
  onToggle,
  className,
  style,
  children,
}: ViewProps & {
  habit: Habit;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const depth = depthOf(day, habit.id);
  return (
    <button
      type="button"
      className={className}
      style={style}
      data-layer={layerOf(depth)}
      aria-pressed={day.today.includes(habit.id)}
      aria-label={`${habit.name}, ${days(depth)}, ${layerOf(depth)}`}
      onClick={() => onToggle(habit)}
    >
      {children}
    </button>
  );
}

function BodyView({ day, onToggle }: ViewProps) {
  const placed = PART_ORDER.flatMap((part) =>
    HABITS.filter((habit) => habit.part === part && day.today.includes(habit.id)),
  );
  return (
    <div className="co-body" data-whole={isWhole(day)}>
      <div className="co-sheet">
        <svg
          viewBox="270 290 1720 1965"
          role="img"
          aria-label={`Leonardo's Vitruvian Man wearing ${placed.length} of ${HABITS.length} habits`}
        >
          <circle className="co-gold" cx="1130" cy="1272.5" r="963" />
          <image href={picture("ink")} x="250" y="520" width="1760" height="1810" opacity="0.7" />
          <circle className="co-ring" cx="1130" cy="1272.5" r="963" />
          <rect className="co-ring" x="328" y="660" width="1602" height="1576" />
          {placed.map((habit) => {
            const depth = depthOf(day, habit.id);
            return (
              <g className="co-placed" key={`${habit.id}-${layerOf(depth)}`}>
                <Cutting part={habit.part} depth={depth} />
              </g>
            );
          })}
        </svg>
        <ul className="co-legend">
          {LEGEND.map(({ layer, text }) => (
            <li key={layer} data-layer={layer}>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="co-table">
        {HABITS.map((habit) => {
          const depth = depthOf(day, habit.id);
          return (
            <HabitButton
              key={habit.id}
              className="co-piece"
              habit={habit}
              day={day}
              onToggle={onToggle}
            >
              <svg viewBox={around(CUTTINGS[habit.part][layerOf(depth)])} aria-hidden="true">
                <Cutting part={habit.part} depth={depth} />
              </svg>
              <b>{habit.name}</b>
              <small>{days(depth)}</small>
            </HabitButton>
          );
        })}
      </div>
    </div>
  );
}

function shore(seed: number, index: number): string {
  const wobble = (step: number) => {
    const wave = Math.sin(seed * 71.3 + index * 12.9 + step * 78.2) * 43758.5453;
    return wave - Math.floor(wave);
  };
  const distance = 7.9 * Math.sqrt(index + 0.35) + wobble(20) * 3;
  const angle = index * GOLDEN_ANGLE + seed;
  const x = LAND / 2 + Math.cos(angle) * distance * 1.12;
  const y = LAND / 2 + Math.sin(angle) * distance * 0.92;
  const corners = Array.from({ length: 7 }, (_, corner) => {
    const turn = (corner / 7) * Math.PI * 2 + wobble(9) * 2;
    const radius = 5.2 + wobble(corner) * 6;
    return `${(x + Math.cos(turn) * radius).toFixed(1)} ${(y + Math.sin(turn) * radius).toFixed(1)}`;
  });
  return `M${corners.join(" ")}Z`;
}

function MapView({ day, onToggle }: ViewProps) {
  return (
    <div className="co-map">
      <div className="co-chart">
        {HABITS.map((habit, seed) => {
          const depth = depthOf(day, habit.id);
          const isles = Array.from({ length: Math.min(depth, BONE_DAYS) }, (_, index) =>
            shore(seed + 1, index),
          );
          const coast = isles.join("");
          return (
            <HabitButton
              key={habit.id}
              className="co-land"
              style={{ ["--pigment" as string]: habit.pigment }}
              habit={habit}
              day={day}
              onToggle={onToggle}
            >
              <svg viewBox={`0 0 ${LAND} ${LAND}`} aria-hidden="true">
                <path className="co-swell" d={coast} />
                <path className="co-coast" d={coast} />
                {depth >= BONE_DAYS ? (
                  <path className="co-ground" d={coast} />
                ) : (
                  isles.map((isle) => <path className="co-isle" d={isle} key={isle} />)
                )}
              </svg>
              <b>{habit.name}</b>
            </HabitButton>
          );
        })}
      </div>
    </div>
  );
}

function LineView({ day, onToggle }: ViewProps) {
  return (
    <div className="co-metro">
      {LINES.map((name, line) => {
        const stops = HABITS.filter((habit) => habit.line === line);
        const left = stops.filter(({ id }) => !day.today.includes(id)).length;
        return (
          <section key={name} aria-label={`Line ${line + 1}, ${name}`}>
            <header>
              <i>{line + 1}</i>
              <b>{name}</b>
              <span>{left === 0 ? "All done" : `${left} to go`}</span>
            </header>
            <div className="co-track" data-line={line}>
              {stops.map((habit) => (
                <HabitButton
                  key={habit.id}
                  className="co-stop"
                  habit={habit}
                  day={day}
                  onToggle={onToggle}
                >
                  <b>{habit.name}</b>
                  <small>{days(depthOf(day, habit.id))}</small>
                </HabitButton>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const SCENES: Record<View, (props: ViewProps) => ReactNode> = {
  corpore: BodyView,
  cognita: MapView,
  linea: LineView,
};

export function CorporePreview() {
  const [view, setView] = useState<View>("corpore");
  const [day, setDay] = useState<Day>(FIRST_DAY);
  const Scene = SCENES[view];
  return (
    <div className="co" data-view={view}>
      <fieldset className="co-views" aria-label="View the habits as">
        {VIEWS.map(({ id, name }) => (
          <button
            type="button"
            key={id}
            className={`co-${id}`}
            aria-pressed={view === id}
            onClick={() => setView(id)}
          >
            {name}
          </button>
        ))}
      </fieldset>
      <Scene day={day} onToggle={(habit) => setDay((current) => toggle(current, habit))} />
      <div className="co-foot">
        <p aria-live="polite">{day.news}</p>
        <button type="button" onClick={() => setDay(nextDay)}>
          Next day
        </button>
      </div>
      <p className="co-credit">
        Skin and drawing after Leonardo da Vinci. Muscle and bone cut out and recoloured from plates
        by Jan Wandelaar, 1747,{" "}
        <a
          href="https://commons.wikimedia.org/wiki/File:An_%C3%A9corch%C3%A9_figure,_front_view._Wellcome_V0008300.jpg"
          target="_blank"
          rel="noopener noreferrer"
        >
          Wellcome Collection
        </a>
        ,{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          CC BY 4.0
        </a>
        .
      </p>
    </div>
  );
}
