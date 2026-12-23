import { Check } from "lucide-react";
import { useState } from "react";
import { ALBUMS, type Album, Cover } from "./albums";

const DIARY_YEAR = 2026;
const HALVES = Array.from({ length: 10 }, (_, index) => index + 1);
const WORDS = [
  "Tap to rate",
  "Awful",
  "Bad",
  "Weak",
  "Below average",
  "Average",
  "Fine",
  "Good",
  "Great",
  "Excellent",
  "All-time favourite",
] as const;

interface Progress {
  rating: number;
  done: number;
}

interface Step {
  title: string;
  waiting: string;
  finished: string;
  action: string;
}

function stepsFor(album: Album, rating: number): readonly Step[] {
  const steps: Step[] = [
    {
      title: "Save the rating",
      waiting: "On your server first",
      finished: `${stars(rating)}, kept on your server`,
      action: "Save",
    },
    {
      title: "Put it on RateYourMusic",
      waiting: "Fills the stars on the release page",
      finished: "Applied to the release page",
      action: "Apply",
    },
  ];
  if (album.year === DIARY_YEAR) {
    steps.push({
      title: "Add it to the 2026 diary",
      waiting: "Under the day you finished it",
      finished: "In the diary",
      action: "Add",
    });
  }
  return steps;
}

function stars(rating: number): string {
  return (rating / 2).toFixed(1);
}

export function RecordsRecapPreview() {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState<readonly Progress[]>(() =>
    ALBUMS.map((_, at) => ({ rating: at === 0 ? 8 : 0, done: 0 })),
  );
  const album = ALBUMS[index] as Album;
  const { rating, done } = progress[index] as Progress;
  const steps = stepsFor(album, rating);

  const update = (change: Partial<Progress>) =>
    setProgress((all) => all.map((entry, at) => (at === index ? { ...entry, ...change } : entry)));

  const finished = (at: number) => {
    const entry = progress[at];
    const other = ALBUMS[at];
    return Boolean(entry && other && entry.done >= stepsFor(other, entry.rating).length);
  };

  const waiting = ALBUMS.filter((_, at) => !finished(at)).length;
  const next = ALBUMS.findIndex((_, at) => at !== index && !finished(at));

  return (
    <div className="rr">
      <div className="rr-card">
        <div className="rr-album">
          <Cover album={album} />
          <div>
            <p>
              {album.heard} of {album.tracks} tracks, finished {album.finished}
            </p>
            <h3>{album.title}</h3>
            <p>
              {album.artist}, {album.year}
            </p>
          </div>
        </div>

        <p className="rr-number">
          <b>{rating ? stars(rating) : "–"}</b> {WORDS[rating]}
        </p>
        <fieldset className="rr-scale">
          <legend className="sr-only">Rating out of 5</legend>
          {HALVES.map((half) => (
            <label key={half} data-on={half <= rating}>
              <input
                type="radio"
                name="rr-rating"
                className="sr-only"
                checked={half === rating}
                onChange={() => update({ rating: half, done: 0 })}
              />
              <span aria-hidden="true">{half % 2 ? "" : half / 2}</span>
              <span className="sr-only">{stars(half)} stars</span>
            </label>
          ))}
        </fieldset>

        <ol className="rr-steps">
          {steps.map((step, at) => {
            const isDone = at < done;
            const isNow = at === done && rating > 0;
            return (
              <li key={step.title} data-state={isDone ? "done" : isNow ? "now" : "later"}>
                <span className="rr-dot">
                  {isDone ? <Check size={13} aria-hidden="true" /> : null}
                </span>
                <span>
                  <b>{step.title}</b>
                  <small>{isDone ? step.finished : step.waiting}</small>
                </span>
                {isNow ? (
                  <button type="button" onClick={() => update({ done: done + 1 })}>
                    {step.action}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rr-queue">
        <h3>{waiting ? `${waiting} to finish` : "All caught up"}</h3>
        <ul>
          {ALBUMS.map((entry, at) => (
            <li key={entry.title}>
              <button type="button" aria-pressed={at === index} onClick={() => setIndex(at)}>
                <Cover album={entry} />
                <span>
                  <b>{entry.title}</b>
                  <small>{finished(at) ? "Finished" : entry.artist}</small>
                </span>
                <em>{progress[at]?.done ? stars(progress[at].rating) : ""}</em>
              </button>
            </li>
          ))}
        </ul>
        {finished(index) && next >= 0 ? (
          <button type="button" className="rr-next" onClick={() => setIndex(next)}>
            Next album
          </button>
        ) : null}
      </div>
    </div>
  );
}
