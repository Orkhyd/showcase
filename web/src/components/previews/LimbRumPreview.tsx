import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { FilmFrame } from "./FilmFrame";
import type { PreviewProps } from "./Preview";
import { FILM_SECONDS, FILM_TITLE, lineAt } from "./nocturne";
import { clock } from "./timecode";
import { usePlayhead } from "./usePlayhead";

type Who = "Camille" | "Sacha" | "You";

interface Mark {
  at: number;
  by: Who;
}

const FACES: Record<Who, string> = {
  Camille: "#8fdca4",
  Sacha: "#c9a4ff",
  You: "#ffbc00",
};
const CORNERS = ["tl", "tr", "bl", "br"] as const;
const FIRST_MARKS: readonly Mark[] = [
  { at: 9.6, by: "Camille" },
  { at: 24.2, by: "Sacha" },
];

function Face({ who }: { who: Who }) {
  return (
    <span className="lr-face" style={{ "--face": FACES[who] } as CSSProperties} aria-hidden="true">
      {who[0]}
    </span>
  );
}

export function LimbRumPreview({ onJump }: PreviewProps) {
  const film = usePlayhead(6, FILM_SECONDS);
  const [joined, setJoined] = useState(false);
  const [subtitles, setSubtitles] = useState(true);
  const [marks, setMarks] = useState<readonly Mark[]>(FIRST_MARKS);
  const [news, setNews] = useState("Everyone sees the same moment. Anyone can pause or jump.");
  const marked = marks.length > FIRST_MARKS.length;
  const people: readonly Who[] = joined ? ["You", "Camille", "Sacha"] : ["Camille", "Sacha"];

  const join = () => {
    setJoined(true);
    film.play();
    setNews("You're in. All three of you are on the same frame.");
  };

  const toggle = () => {
    if (film.playing) {
      film.pause();
      setNews("Paused for everyone.");
    } else {
      film.play();
      setNews("Playing for everyone.");
    }
  };

  const mark = () => {
    setMarks((list) => [...list, { at: film.time, by: "You" }]);
    setNews(`Marked ${clock(film.time)}. It's on c-limb's timeline now.`);
  };

  return (
    <div className="lr">
      <header className="lr-top">
        <span className="lr-word">
          LIMB<i>-</i>RUM
        </span>
        <h3>
          {FILM_TITLE} <span>2024</span>
        </h3>
        <ul aria-label="In the room">
          {people.map((who) => (
            <li key={who}>
              <Face who={who} />
              <span>{who}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="lr-screen" data-joined={joined}>
        <FilmFrame at={film.time} label={`${FILM_TITLE}, playing at ${clock(film.time)}`} />
        <p className="film-line">{joined && subtitles ? lineAt(film.time) : ""}</p>
        {CORNERS.map((corner) => (
          <span key={corner} className="lr-corner" data-at={corner} />
        ))}
        {joined ? null : (
          <div className="lr-door">
            <p className="lr-title">{FILM_TITLE}</p>
            <p>Camille and Sacha are already in</p>
            <button type="button" className="lr-main" onClick={join}>
              Join them
            </button>
          </div>
        )}
      </div>

      <div className="lr-dock" inert={!joined}>
        <div className="lr-line">
          {marks.map(({ at, by }) => (
            <button
              key={`${by}-${at}`}
              type="button"
              className="lr-pin"
              style={{ left: `${(at / FILM_SECONDS) * 100}%`, color: FACES[by] }}
              onClick={() => film.seek(at)}
              aria-label={`Go to ${clock(at)}, marked by ${by}`}
            >
              <Face who={by} />
            </button>
          ))}
          <input
            type="range"
            min={0}
            max={FILM_SECONDS}
            step={0.1}
            value={film.time}
            style={{ "--done": `${(film.time / FILM_SECONDS) * 100}%` } as CSSProperties}
            onChange={(event) => film.seek(Number(event.target.value))}
            aria-label="Position in the film, for everyone"
            aria-valuetext={`${clock(film.time)} of ${clock(FILM_SECONDS)}`}
          />
        </div>
        <div className="lr-bar">
          <button
            type="button"
            className="lr-icon"
            onClick={toggle}
            aria-label={film.playing ? "Pause for everyone" : "Play for everyone"}
          >
            {film.playing ? (
              <Pause size={20} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play size={20} fill="currentColor" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="lr-icon"
            onClick={() => film.seek(film.time - 10)}
            aria-label="Back 10 seconds"
          >
            <RotateCcw size={19} aria-hidden="true" />
          </button>
          <span className="lr-time">
            {clock(film.time)} <span>/ {clock(FILM_SECONDS)}</span>
          </span>
          <button type="button" className="lr-main" onClick={mark}>
            <Flag size={15} fill="currentColor" aria-hidden="true" />
            Mark this moment
          </button>
          <button
            type="button"
            className="lr-text"
            onClick={() => setNews("This one is Harbour Bells, from the film's score.")}
          >
            What's this song?
          </button>
          <button type="button" className="lr-text" onClick={() => setSubtitles(!subtitles)}>
            Subtitles <b>{subtitles ? "English" : "Off"}</b>
          </button>
        </div>
      </div>
      <div className="lr-news">
        <output>{news}</output>
        {marked ? (
          <button type="button" onClick={() => onJump("c-limb")}>
            Cut it in c-limb
          </button>
        ) : null}
      </div>
    </div>
  );
}
