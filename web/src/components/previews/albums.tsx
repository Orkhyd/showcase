import type { ReactNode } from "react";

export interface Album {
  title: string;
  artist: string;
  year: number;
  heard: number;
  tracks: number;
  finished: string;
  ground: string;
  art: ReactNode;
}

const WAVES = Array.from({ length: 9 }, (_, index) => index);
const RINGS = Array.from({ length: 7 }, (_, index) => index);
const THREADS = Array.from({ length: 11 }, (_, index) => index);
const RIDGES = Array.from({ length: 13 }, (_, index) => index);

export const ALBUMS: readonly Album[] = [
  {
    title: "Velvet Meridian",
    artist: "Lina Okafor",
    year: 2026,
    heard: 10,
    tracks: 10,
    finished: "yesterday",
    ground: "#5b2a86",
    art: (
      <>
        {THREADS.map((at) => (
          <path
            key={at}
            d={`M100 200C${110 - at * 22} 130 ${at * 20} 70 ${at * 20} -5`}
            fill="none"
            stroke={at % 2 ? "#ff8fb8" : "#a45bd6"}
            strokeWidth="9"
          />
        ))}
        <circle cx="100" cy="70" r="30" fill="#ffe9f3" />
        <path d="M100 40a30 30 0 0 1 0 60z" fill="#ff8fb8" />
      </>
    ),
  },
  {
    title: "Glass Harbour",
    artist: "Soraia Vale",
    year: 2026,
    heard: 11,
    tracks: 11,
    finished: "at 22:14",
    ground: "#0f7c86",
    art: (
      <>
        <circle cx="138" cy="62" r="34" fill="#ffd15c" />
        {WAVES.map((at) => {
          const y = 96 + at * 13;
          return (
            <path
              key={at}
              d={`M-10 ${y}Q50 ${y - 12 + (at % 2) * 8} 100 ${y}T210 ${y}V210H-10Z`}
              fill={at % 2 ? "#0b5a68" : "#3fb3ae"}
              opacity={0.55 + at * 0.05}
            />
          );
        })}
        <path d="M52 100 84 34v66zM90 100V48l26 52z" fill="#eafaf4" />
        <path d="M42 104h82l-14 14H56z" fill="#e2523a" />
      </>
    ),
  },
  {
    title: "Afterimage Suite",
    artist: "Céline & The Kinetoscopes",
    year: 2026,
    heard: 9,
    tracks: 9,
    finished: "at 18:40",
    ground: "#e8432e",
    art: (
      <>
        {RINGS.map((at) => (
          <circle
            key={at}
            cx={40 + at * 20}
            cy="100"
            r="46"
            fill="none"
            stroke="#fff3e4"
            strokeWidth="7"
            opacity={0.18 + at * 0.13}
          />
        ))}
        <circle cx="160" cy="100" r="22" fill="#16110e" />
      </>
    ),
  },
  {
    title: "Winter Telemetry",
    artist: "Maren Solberg",
    year: 2025,
    heard: 8,
    tracks: 9,
    finished: "on Sunday",
    ground: "#dfe9ee",
    art: (
      <>
        {RIDGES.map((at) => {
          const y = 34 + at * 11;
          return (
            <path
              key={at}
              d={`M10 ${y}L${50 + ((at * 17) % 30)} ${y}l12 -${8 + ((at * 29) % 34)} 14 ${10 + ((at * 31) % 30)} 12 -${(at * 13) % 22}L${128 + ((at * 7) % 20)} ${y}H190`}
              fill="#dfe9ee"
              stroke="#122a3a"
              strokeWidth="2.4"
            />
          );
        })}
        <circle cx="160" cy="30" r="9" fill="#e8432e" />
      </>
    ),
  },
];

export function Cover({ album }: { album: Album }) {
  return (
    <svg className="rr-cover" viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill={album.ground} />
      {album.art}
    </svg>
  );
}
