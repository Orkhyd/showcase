import { AudioLines, Bookmark, Pause, Play, Scissors } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PreviewProps } from "./Preview";
import { clock } from "./timecode";

const DURATION = 8700;

interface Marker {
  at: number;
  by: string;
}

const START_MARKERS: readonly Marker[] = [
  { at: 1460, by: "nox" },
  { at: 4372, by: "berthe" },
  { at: 7830, by: "kiki" },
];

const LINES: readonly { until: number; text: string }[] = [
  { until: 2200, text: "Tu marches vers où, comme ça ?" },
  { until: 4300, text: "Je connais cette route par cœur." },
  { until: 6400, text: "Écoute-moi une minute, juste une." },
  { until: DURATION + 1, text: "On se retrouve là-bas, d'accord ?" },
];

const VIEWERS: readonly { name: string; drift: number }[] = [
  { name: "nox", drift: 3 },
  { name: "berthe", drift: -11 },
  { name: "kiki", drift: 6 },
];

type Shazam = "idle" | "listening" | "found";

export function LimbRumPreview({ onJump }: PreviewProps) {
  const [position, setPosition] = useState(2458);
  const [playing, setPlaying] = useState(false);
  const [codec, setCodec] = useState<"direct" | "qsv">("direct");
  const [markers, setMarkers] = useState<Marker[]>([...START_MARKERS]);
  const [shazam, setShazam] = useState<Shazam>("idle");
  const [sent, setSent] = useState<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const interval = window.setInterval(() => {
      setPosition((value) => {
        if (value + 1 >= DURATION) {
          setPlaying(false);
          return DURATION;
        }
        return value + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [playing]);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    [],
  );

  const identify = () => {
    setShazam("listening");
    timer.current = window.setTimeout(() => setShazam("found"), 1600);
  };

  const mark = () => {
    setMarkers((list) => [...list, { at: position, by: "you" }]);
    setSent(position);
  };

  const line = LINES.find((entry) => position < entry.until)?.text ?? "";
  const sunY = 58 - (position / DURATION) * 30;
  const wobble = playing ? position % 3 : 0;

  return (
    <div>
      <div className="lr-stage">
        <svg viewBox="0 0 239 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="239" height="100" fill="#3b1714" />
          <rect y="40" width="239" height="30" fill="#6e2a1b" />
          <circle cx="168" cy={sunY} r="11" fill="#ffbc00" />
          <path
            d="M0 64 L34 50 L52 52 L58 44 L92 44 L98 54 L140 58 L176 50 L204 56 L239 52 L239 100 L0 100 Z"
            fill="#15181d"
          />
          <path d="M108 100 L119 64 L121 64 L132 100 Z" fill="#2a2e35" />
          <path
            d="M119.6 70 L120.4 70 L121 78 L119 78 Z M118.6 84 L121.4 84 L122.4 96 L117.6 96 Z"
            fill="#ffbc00"
          />
          <rect width="239" height="7" fill="#000" />
          <rect y="93" width="239" height="7" fill="#000" />
        </svg>
        <div className="lr-badges">
          <button
            type="button"
            className="lr-chip"
            data-tone="accent"
            onClick={() => setCodec(codec === "direct" ? "qsv" : "direct")}
            aria-label={`Stream mode ${codec === "direct" ? "Direct" : "QSV"}, switch`}
          >
            {codec === "direct" ? "DIRECT · HEVC 2160p" : "QSV · H.264 720p"}
          </button>
          <span className="lr-chip lr-viewers">
            {VIEWERS.map(
              (viewer) =>
                `${viewer.name} ${viewer.drift + wobble > 0 ? "+" : ""}${viewer.drift + wobble}ms`,
            ).join("  ")}
          </span>
        </div>
        <p className="lr-subtitle">{line}</p>
      </div>

      <div className="lr-controls">
        <button
          type="button"
          className="lr-play"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? "Pause for everyone" : "Play for everyone"}
        >
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
        <div className="lr-track">
          <input
            type="range"
            min={0}
            max={DURATION}
            step={1}
            value={position}
            onChange={(event) => setPosition(Number(event.target.value))}
            aria-label="Seek, synchronized for every viewer"
            aria-valuetext={`${clock(position)} of ${clock(DURATION)}`}
          />
          {markers.map((marker) => (
            <button
              key={`${marker.by}-${marker.at}`}
              type="button"
              className="lr-marker"
              style={{ left: `${(marker.at / DURATION) * 100}%` }}
              onClick={() => setPosition(marker.at)}
              aria-label={`Jump to ${clock(marker.at)}, marked by ${marker.by}`}
              title={`${clock(marker.at)} · ${marker.by}`}
            />
          ))}
        </div>
        <span className="lr-time data">
          {clock(position)} / {clock(DURATION)}
        </span>
      </div>

      <div className="lr-actions">
        <button type="button" className="p-btn" onClick={mark}>
          <Bookmark size={15} aria-hidden="true" />
          Mark this moment
        </button>
        <button
          type="button"
          className="p-btn"
          onClick={identify}
          disabled={shazam === "listening"}
        >
          <AudioLines size={15} aria-hidden="true" />
          {shazam === "listening" ? "Listening…" : "Shazam the score"}
        </button>
        <output className="lr-song">
          {shazam === "found" ? (
            <>
              <span className="p-accent">Ry Cooder</span> · Paris, Texas
            </>
          ) : null}
        </output>
      </div>
      <output className="p-live mt-2.5 block">
        {sent !== null ? (
          <>
            Marker at {clock(sent)} sent to the c-limb timeline.{" "}
            <button type="button" className="p-btn ml-1" onClick={() => onJump("c-limb")}>
              <Scissors size={14} aria-hidden="true" />
              Cut it in c-limb
            </button>
          </>
        ) : (
          "Original file streamed straight from the Unraid library, no screen share."
        )}
      </output>
    </div>
  );
}
