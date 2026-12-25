import type { ReactNode } from "react";
import type { SiteId } from "./noodleProjects";

const SNAKE = [
  [70, 90],
  [70, 82],
  [78, 82],
  [86, 82],
  [94, 82],
  [102, 82],
  [110, 82],
  [110, 74],
  [110, 66],
] as const;

const BEDS = ["#e4486b", "#7fb84a", "#f28c28", "#2f7a45", "#a9679b", "#a5cf4c"] as const;
const DAYS = ["L", "M", "M", "J", "V"] as const;

const SITES: Record<SiteId, { ground: string; drawing: ReactNode }> = {
  snake: {
    ground: "#10231c",
    drawing: (
      <>
        <text x="10" y="24" fontSize="14" fontWeight="700" fill="#e6ffe9">
          Serpent de nuit
        </text>
        <rect x="10" y="34" width="140" height="66" rx="4" fill="#183329" />
        {SNAKE.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="6.4" height="6.4" rx="1.4" fill="#5fd47c" />
        ))}
        <rect x="118" y="66" width="6.4" height="6.4" rx="1.4" fill="#dcff8a" />
        <rect x="134" y="66" width="6.4" height="6.4" rx="1.4" fill="#ff6a5c" />
      </>
    ),
  },
  cards: {
    ground: "#fff1e2",
    drawing: (
      <>
        <text x="10" y="24" fontSize="14" fontWeight="700" fill="#5a2411">
          Fiches de révision
        </text>
        <rect x="22" y="40" width="120" height="50" rx="5" fill="#f3cfae" />
        <rect x="16" y="36" width="120" height="50" rx="5" fill="#ffffff" stroke="#e7b48b" />
        <text x="76" y="59" fontSize="9" fontWeight="600" fill="#5a2411" textAnchor="middle">
          Le symbole du sodium ?
        </text>
        <rect x="56" y="67" width="40" height="12" rx="3" fill="#c9501c" />
        <text x="76" y="75.6" fontSize="7" fontWeight="600" fill="#fff" textAnchor="middle">
          Retourner
        </text>
      </>
    ),
  },
  garden: {
    ground: "#f5f0dc",
    drawing: (
      <>
        <text x="10" y="24" fontSize="13" fontWeight="700" fill="#24401f">
          Que planter en mars ?
        </text>
        {BEDS.map((colour, at) => (
          <rect
            key={colour}
            x={10 + (at % 3) * 48}
            y={36 + Math.floor(at / 3) * 30}
            width="44"
            height="26"
            rx="4"
            fill={colour}
          />
        ))}
      </>
    ),
  },
  weather: {
    ground: "#2b62dd",
    drawing: (
      <>
        <text x="10" y="50" fontSize="42" fontWeight="700" fill="#fff" letterSpacing="-2">
          16°
        </text>
        <text x="84" y="34" fontSize="8" fontWeight="600" fill="#fff">
          Vent dans le dos,
        </text>
        <text x="84" y="45" fontSize="8" fontWeight="600" fill="#fff">
          prenez le vélo.
        </text>
        {DAYS.map((day, at) => (
          <g key={`${day}-${at * 28}`}>
            <rect x={10 + at * 28.6} y="64" width="25" height="28" rx="4" fill="#5583ea" />
            <text
              x={22.5 + at * 28.6}
              y="81"
              fontSize="9"
              fontWeight="600"
              fill="#fff"
              textAnchor="middle"
            >
              {day}
            </text>
          </g>
        ))}
      </>
    ),
  },
  fridge: {
    ground: "#fbdde3",
    drawing: (
      <>
        <text x="10" y="22" fontSize="13" fontWeight="700" fill="#6d1230">
          Frigo vide,
        </text>
        <text x="10" y="36" fontSize="13" fontWeight="700" fill="#6d1230">
          ventre plein
        </text>
        <rect x="104" y="12" width="44" height="78" rx="6" fill="#fff" stroke="#6d1230" />
        <path d="M104 40H148M110 24v8M110 48v14" stroke="#6d1230" strokeWidth="2" />
        <circle cx="22" cy="66" r="11" fill="#c81d5a" />
        <ellipse cx="50" cy="66" rx="12" ry="9" fill="#f0a73a" />
        <path d="M70 76 82 54l12 22Z" fill="#7fa83f" />
      </>
    ),
  },
};

export function Site({ id }: { id: SiteId }) {
  const site = SITES[id];
  return (
    <svg
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMin slice"
      style={{ background: site.ground }}
      aria-hidden="true"
    >
      {site.drawing}
    </svg>
  );
}
