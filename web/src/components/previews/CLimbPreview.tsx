import { Pause, Play } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { FilmFrame } from "./FilmFrame";
import type { PreviewProps } from "./Preview";
import { FILM_FPS, FILM_SECONDS, FILM_TITLE, lineAt } from "./nocturne";
import { frames } from "./timecode";
import { usePlayhead } from "./usePlayhead";

const TOTAL = FILM_SECONDS * FILM_FPS;
const SHORTEST = FILM_FPS / 2;
const THUMBS = Array.from({ length: 12 }, (_, index) => ((index + 0.5) / 12) * FILM_SECONDS);
const MARKS: readonly { frame: number; by: string }[] = [
  { frame: 154, by: "Camille" },
  { frame: 509, by: "Sacha" },
];
const HEIGHTS = ["720p", "1080p", "480p"] as const;
const LIMITS = ["under 25 MB", "under 10 MB", "at any size"] as const;
const SUBTITLES = ["English subtitles", "no subtitles"] as const;

type Edge = "in" | "out";
type Job = { stage: "idle" } | { stage: "cutting" } | { stage: "ready"; seconds: string };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function Choice<T extends string>(props: {
  label: string;
  value: T;
  options: readonly T[];
  onPick: (value: T) => void;
}) {
  return (
    <select
      aria-label={props.label}
      value={props.value}
      onChange={(event) => props.onPick(event.target.value as T)}
    >
      {props.options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

export function CLimbPreview({ onJump }: PreviewProps) {
  const film = usePlayhead(12.4, FILM_SECONDS);
  const [inF, setIn] = useState(228);
  const [outF, setOut] = useState(378);
  const [name, setName] = useState("nine-past-nine");
  const [height, setHeight] = useState<(typeof HEIGHTS)[number]>("720p");
  const [limit, setLimit] = useState<(typeof LIMITS)[number]>("under 25 MB");
  const [subtitles, setSubtitles] = useState<(typeof SUBTITLES)[number]>("English subtitles");
  const [job, setJob] = useState<Job>({ stage: "idle" });
  const strip = useRef<HTMLDivElement>(null);
  const dragging = useRef<Edge | null>(null);

  const head = Math.min(TOTAL - 1, Math.floor(film.time * FILM_FPS + 0.001));
  const seconds = ((outF - inF) / FILM_FPS).toFixed(1);
  const cutting = job.stage === "cutting";

  useEffect(() => {
    if (!cutting) {
      return;
    }
    const id = window.setTimeout(() => setJob({ stage: "ready", seconds }), 1400);
    return () => window.clearTimeout(id);
  }, [cutting, seconds]);

  const seekFrame = (frame: number) => film.seek(clamp(frame, 0, TOTAL - 1) / FILM_FPS);

  const setEdge = (edge: Edge, frame: number) => {
    const next =
      edge === "in" ? clamp(frame, 0, outF - SHORTEST) : clamp(frame, inF + SHORTEST, TOTAL - 1);
    if (edge === "in") {
      setIn(next);
    } else {
      setOut(next);
    }
    setJob({ stage: "idle" });
    film.pause();
    seekFrame(next);
  };

  const onHandleDown = (edge: Edge) => (event: PointerEvent<HTMLButtonElement>) => {
    dragging.current = edge;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandleMove = (event: PointerEvent<HTMLButtonElement>) => {
    const box = strip.current?.getBoundingClientRect();
    if (dragging.current && box) {
      const share = clamp((event.clientX - box.left) / box.width, 0, 1);
      setEdge(dragging.current, Math.round(share * TOTAL));
    }
  };

  const onHandleUp = () => {
    dragging.current = null;
  };

  const onHandleKey = (edge: Edge) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? FILM_FPS : 1;
    const value = edge === "in" ? inF : outF;
    const moves: Record<string, number> = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setEdge(edge, next);
    }
  };

  const onEditorKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement && event.target.type === "text") {
      return;
    }
    const actions: Record<string, () => void> = {
      i: () => setEdge("in", head),
      o: () => setEdge("out", head),
      j: () => seekFrame(head - FILM_FPS),
      l: () => seekFrame(head + FILM_FPS),
    };
    const action = actions[event.key.toLowerCase()];
    if (action) {
      action();
      event.stopPropagation();
    }
  };

  const share = (frame: number) => `${(frame / TOTAL) * 100}%`;

  const edge = (id: Edge, title: string, frame: number) => (
    <div className="cl-edge" data-edge={id}>
      <h3>{title}</h3>
      <div className="cl-bracket">
        <FilmFrame at={frame / FILM_FPS} />
      </div>
      <p className="cl-tc">{frames(frame, FILM_FPS, 0)}</p>
      <div className="cl-nudge">
        <button
          type="button"
          onClick={() => setEdge(id, frame - 1)}
          aria-label={`${title}, one frame earlier`}
        >
          Earlier
        </button>
        <button
          type="button"
          onClick={() => setEdge(id, frame + 1)}
          aria-label={`${title}, one frame later`}
        >
          Later
        </button>
      </div>
    </div>
  );

  const handle = (id: Edge, title: string, frame: number) => (
    <button
      type="button"
      role="slider"
      className="cl-handle"
      data-edge={id}
      style={{ left: share(frame) }}
      aria-label={title}
      aria-valuemin={0}
      aria-valuemax={TOTAL}
      aria-valuenow={frame}
      aria-valuetext={frames(frame, FILM_FPS, 0)}
      onPointerDown={onHandleDown(id)}
      onPointerMove={onHandleMove}
      onPointerUp={onHandleUp}
      onPointerCancel={onHandleUp}
      onKeyDown={onHandleKey(id)}
    />
  );

  return (
    <div className="cl" onKeyDown={onEditorKey}>
      <div className="cl-desk">
        {edge("in", "First frame", inF)}
        <div className="cl-view">
          <FilmFrame at={film.time} label={`${FILM_TITLE}, the frame under the playhead`} />
          <p className="film-line">{subtitles === "no subtitles" ? "" : lineAt(film.time)}</p>
        </div>
        {edge("out", "Last frame", outF)}
      </div>

      <div className="cl-controls">
        <button type="button" onClick={() => setEdge("in", head)}>
          Start here
        </button>
        <button
          type="button"
          className="cl-play"
          onClick={() => (film.playing ? film.pause() : film.play())}
          aria-label={film.playing ? "Pause" : "Play"}
        >
          {film.playing ? (
            <Pause size={17} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={17} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <span className="cl-now">{frames(head, FILM_FPS, 0)}</span>
        <button
          type="button"
          onClick={() => {
            seekFrame(inF);
            film.play(outF / FILM_FPS);
          }}
        >
          Play clip
        </button>
        <button type="button" onClick={() => setEdge("out", head)}>
          End here
        </button>
      </div>

      <div className="cl-timeline">
        {MARKS.map(({ frame, by }) => (
          <button
            key={by}
            type="button"
            className="cl-flag"
            data-by={by}
            style={{ left: share(frame) }}
            onClick={() => seekFrame(frame)}
            aria-label={`Go to the moment ${by} marked`}
          >
            {by}
          </button>
        ))}
        <div className="cl-strip" ref={strip}>
          <div className="cl-thumbs" aria-hidden="true">
            {THUMBS.map((at) => (
              <FilmFrame key={at} at={at} pixels={190} />
            ))}
          </div>
          <span className="cl-shade" style={{ left: 0, width: share(inF) }} />
          <span className="cl-shade" style={{ left: share(outF), right: 0 }} />
          <input
            type="range"
            min={0}
            max={TOTAL - 1}
            value={head}
            onChange={(event) => seekFrame(Number(event.target.value))}
            aria-label="Playhead"
            aria-valuetext={frames(head, FILM_FPS, 0)}
          />
          <span className="cl-head" style={{ left: share(head) }} />
          {handle("in", "Clip start", inF)}
          {handle("out", "Clip end", outF)}
        </div>
      </div>

      {job.stage === "ready" ? (
        <div className="cl-posted">
          <div className="cl-embed">
            <FilmFrame at={inF / FILM_FPS} pixels={320} />
          </div>
          <output>
            <b>{name.trim() || "untitled"}</b>
            <span>
              {job.seconds} seconds, {height}, {limit}
            </span>
            <span>In the app you copy its link, and it plays inside Discord.</span>
          </output>
          <button type="button" className="cl-make" onClick={() => setJob({ stage: "idle" })}>
            Cut another
          </button>
        </div>
      ) : (
        <form
          className="cl-say"
          onSubmit={(event) => {
            event.preventDefault();
            setJob({ stage: "cutting" });
          }}
        >
          <p>
            Save <b>{seconds} seconds</b> as{" "}
            <input
              type="text"
              value={name}
              maxLength={24}
              onChange={(event) => setName(event.target.value)}
              aria-label="Clip name"
            />{" "}
            in <Choice label="Resolution" value={height} options={HEIGHTS} onPick={setHeight} />,
            kept <Choice label="Size limit" value={limit} options={LIMITS} onPick={setLimit} />,
            with{" "}
            <Choice label="Subtitles" value={subtitles} options={SUBTITLES} onPick={setSubtitles} />
          </p>
          <button type="submit" className="cl-make" disabled={cutting} data-cutting={cutting}>
            <span>{cutting ? "Cutting…" : "Create clip"}</span>
          </button>
        </form>
      )}
      <button type="button" className="cl-from" onClick={() => onJump("limb-rum")}>
        Camille and Sacha marked those moments in limb-rum
      </button>
    </div>
  );
}
