import { Download, Film } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import type { PreviewProps } from "./Preview";
import { frames } from "./timecode";

const FPS = 24;
const TOTAL = 480;
const OFFSET = 4362;
const ROOM_MARKERS: readonly number[] = [140, 384];
const TONES: readonly string[] = [
  "#4a1b16",
  "#5a2219",
  "#6e2a1b",
  "#7d3a20",
  "#2c3138",
  "#22262c",
  "#3a3f47",
  "#8a4a22",
  "#a65a26",
  "#c27a2c",
  "#6e2a1b",
  "#3b1714",
  "#1f2328",
  "#2c3138",
  "#59331f",
  "#3b1714",
];

type Edge = "in" | "out";
type ExportState = { stage: "idle" } | { stage: "running"; pct: number } | { stage: "done" };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function CLimbPreview({ onJump }: PreviewProps) {
  const [inF, setIn] = useState(96);
  const [outF, setOut] = useState(312);
  const [head, setHead] = useState(150);
  const [job, setJob] = useState<ExportState>({ stage: "idle" });
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<Edge | null>(null);

  useEffect(() => {
    if (job.stage !== "running") {
      return;
    }
    const id = window.setTimeout(() => {
      setJob(job.pct >= 100 ? { stage: "done" } : { stage: "running", pct: job.pct + 10 });
    }, 140);
    return () => window.clearTimeout(id);
  }, [job]);

  const setEdge = (edge: Edge, frame: number) => {
    setJob({ stage: "idle" });
    if (edge === "in") {
      setIn(clamp(frame, 0, outF - FPS / 2));
    } else {
      setOut(clamp(frame, inF + FPS / 2, TOTAL));
    }
  };

  const frameAt = (clientX: number) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) {
      return 0;
    }
    return Math.round(clamp((clientX - box.left) / box.width, 0, 1) * TOTAL);
  };

  const onHandleDown = (edge: Edge) => (event: PointerEvent<HTMLButtonElement>) => {
    dragging.current = edge;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandleMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragging.current) {
      setEdge(dragging.current, frameAt(event.clientX));
    }
  };

  const onHandleUp = () => {
    dragging.current = null;
  };

  const onHandleKey = (edge: Edge) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? FPS : 1;
    const value = edge === "in" ? inF : outF;
    const moves: Record<string, number> = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      Home: 0,
      End: TOTAL,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setEdge(edge, next);
    }
  };

  const onEditorKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase();
    if (key === "i") {
      setEdge("in", head);
    } else if (key === "o") {
      setEdge("out", head);
    } else if (key === "j") {
      setHead((value) => clamp(value - FPS, 0, TOTAL));
    } else if (key === "l") {
      setHead((value) => clamp(value + FPS, 0, TOTAL));
    } else {
      return;
    }
    event.stopPropagation();
  };

  const duration = (outF - inF) / FPS;
  const size = (duration * 0.69).toFixed(1);
  const pct = (frame: number) => `${(frame / TOTAL) * 100}%`;
  const sunX = 120 + (head / TOTAL) * 70;

  return (
    <div onKeyDown={onEditorKey}>
      <div className="cl-viewer">
        <div className="cl-frame">
          <svg viewBox="0 0 239 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="239" height="100" fill="#3b1714" />
            <rect y="42" width="239" height="26" fill="#7d3a20" />
            <circle cx={sunX} cy="52" r="10" fill="#ffbc00" />
            <path
              d="M0 62 L40 54 L70 56 L96 46 L130 47 L150 58 L200 52 L239 58 L239 100 L0 100 Z"
              fill="#15181d"
            />
            <path d="M84 100 L117 66 L121 66 L120 100 Z" fill="#2a2e35" />
          </svg>
        </div>
        <div className="cl-tc data">
          <div className="cl-tc-main">
            <span>{frames(head, FPS, OFFSET)}</span>
          </div>
          <div>
            <span className="p-muted">In</span>
            <b>{frames(inF, FPS, OFFSET)}</b>
          </div>
          <div>
            <span className="p-muted">Out</span>
            <b>{frames(outF, FPS, OFFSET)}</b>
          </div>
          <div>
            <span className="p-muted">Dur</span>
            <b>
              {duration.toFixed(2)}s · {outF - inF}f
            </b>
          </div>
        </div>
      </div>

      <div className="cl-timeline" ref={track}>
        <div className="cl-strip" aria-hidden="true">
          {TONES.map((tone, index) => (
            <span key={`${tone}-${index * 30}`} style={{ background: tone }} />
          ))}
        </div>
        <div className="cl-shade" style={{ left: 0, width: pct(inF) }} />
        <div className="cl-shade" style={{ left: pct(outF), right: 0 }} />
        <div className="cl-range" style={{ left: pct(inF), width: pct(outF - inF) }} />
        <input
          className="cl-scrub"
          type="range"
          min={0}
          max={TOTAL}
          value={head}
          onChange={(event) => setHead(Number(event.target.value))}
          aria-label="Playhead"
          aria-valuetext={frames(head, FPS, OFFSET)}
        />
        <span className="cl-scrub-focus" aria-hidden="true" />
        <span className="cl-playhead" style={{ left: pct(head) }} />
        {ROOM_MARKERS.map((frame) => (
          <button
            key={frame}
            type="button"
            className="cl-tick"
            style={{ left: pct(frame) }}
            onClick={() => setHead(frame)}
            aria-label={`limb-rum marker at ${frames(frame, FPS, OFFSET)}, move playhead`}
            title="Marked in limb-rum"
          />
        ))}
        {(["in", "out"] as const).map((edge) => {
          const value = edge === "in" ? inF : outF;
          return (
            <button
              key={edge}
              type="button"
              role="slider"
              className="cl-handle"
              style={{ left: pct(value) }}
              aria-label={edge === "in" ? "In point" : "Out point"}
              aria-valuemin={0}
              aria-valuemax={TOTAL}
              aria-valuenow={value}
              aria-valuetext={frames(value, FPS, OFFSET)}
              onPointerDown={onHandleDown(edge)}
              onPointerMove={onHandleMove}
              onPointerUp={onHandleUp}
              onPointerCancel={onHandleUp}
              onKeyDown={onHandleKey(edge)}
            >
              {edge === "in" ? "I" : "O"}
            </button>
          );
        })}
      </div>

      <div className="cl-foot">
        <button type="button" className="p-btn" onClick={() => setEdge("in", head)}>
          Set in <span className="kbd">I</span>
        </button>
        <button type="button" className="p-btn" onClick={() => setEdge("out", head)}>
          Set out <span className="kbd">O</span>
        </button>
        <button
          type="button"
          className="p-btn"
          data-variant="accent"
          disabled={job.stage === "running"}
          onClick={() => setJob({ stage: "running", pct: 0 })}
        >
          <Download size={15} aria-hidden="true" />
          {job.stage === "running" ? `Encoding on QSV ${job.pct}%` : "Export for Discord"}
        </button>
        <button type="button" className="p-btn" onClick={() => onJump("limb-rum")}>
          <Film size={15} aria-hidden="true" />
          Markers come from limb-rum
        </button>
      </div>

      {job.stage === "done" ? (
        <output className="cl-embed">
          <span className="cl-embed-avatar" aria-hidden="true" />
          <span>
            <b>c-limb</b> <span className="p-muted">posted a clip</span>
          </span>
          <span className="cl-embed-link">c-limb/c/9xQ4</span>
          <span className="cl-embed-card">
            <b>Paris, Texas · {frames(inF, FPS, OFFSET)}</b>
            <span className="data">
              {duration.toFixed(1)} s · 1080p MP4 · {size} MB · plays inline
            </span>
          </span>
        </output>
      ) : (
        <p className="p-live mt-3">
          Drag the In and Out handles, or use arrow keys on them. Shift moves a full second.
        </p>
      )}
    </div>
  );
}
