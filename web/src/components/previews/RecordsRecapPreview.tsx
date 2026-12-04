import { BookOpen, Send, Star, StarHalf } from "lucide-react";
import { useState } from "react";
import type { PreviewProps } from "./Preview";

const TRACKS: readonly { title: string; heard: boolean }[] = [
  { title: "Cherry-coloured Funk", heard: true },
  { title: "Pitch the Baby", heard: true },
  { title: "Iceblink Luck", heard: true },
  { title: "Fifty-fifty Clown", heard: true },
  { title: "Heaven or Las Vegas", heard: true },
  { title: "I Wear Your Ring", heard: true },
  { title: "Fotzepolitic", heard: false },
  { title: "Wolf in the Breast", heard: true },
  { title: "Road, River and Rail", heard: true },
  { title: "Frou-frou Foxes in Midsummer Fires", heard: true },
];

const STEPS = Array.from({ length: 10 }, (_, index) => (index + 1) / 2);

interface Entry {
  date: string;
  album: string;
  score: number;
  fresh?: boolean;
}

const PAST: readonly Entry[] = [
  { date: "2026-12-01", album: "Broadcast · Haha Sound", score: 4 },
  { date: "2026-11-29", album: "Talk Talk · Spirit of Eden", score: 5 },
];

function Stars({ score }: { score: number }) {
  return (
    <span className="rr-stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => {
        const slot = index + 1;
        if (score >= slot) {
          return <Star key={slot} size={16} fill="currentColor" />;
        }
        if (score >= slot - 0.5) {
          return <StarHalf key={slot} size={16} fill="currentColor" />;
        }
        return <Star key={slot} size={16} opacity={0.35} />;
      })}
    </span>
  );
}

export function RecordsRecapPreview(_props: PreviewProps) {
  const [score, setScore] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [diary, setDiary] = useState<Entry[]>([...PAST]);
  const heard = TRACKS.filter((track) => track.heard).length;
  const shown = hover ?? score;
  const synced = diary.some((entry) => entry.fresh);

  const sync = () => {
    if (score === null) {
      return;
    }
    setDiary((list) => [
      { date: "2026-12-03", album: "Cocteau Twins · Heaven or Las Vegas", score, fresh: true },
      ...list.filter((entry) => !entry.fresh),
    ]);
  };

  return (
    <div>
      <div className="rr-head">
        <div className="rr-cover" aria-hidden="true">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <rect width="100" height="100" fill="#2a1f3d" />
            <circle cx="62" cy="40" r="30" fill="#c86b98" />
            <circle cx="40" cy="58" r="24" fill="#8b5cf6" opacity="0.85" />
            <rect x="0" y="84" width="100" height="16" fill="#f3eeff" />
          </svg>
        </div>
        <div className="grid gap-1 min-w-0">
          <p className="p-label">Full listen detected · Last.fm poll 21:04</p>
          <p className="rr-album">Heaven or Las Vegas</p>
          <p className="text-sm">
            Cocteau Twins · 1990 ·{" "}
            <span className="p-accent">
              {heard}/{TRACKS.length} tracks, {Math.round((heard / TRACKS.length) * 100)}%
            </span>
          </p>
          <div className="rr-tracks" aria-hidden="true">
            {TRACKS.map((track) => (
              <span key={track.title} data-heard={track.heard} title={track.title} />
            ))}
          </div>
        </div>
      </div>

      <div className="rr-rate">
        <p className="text-sm">
          <Send size={14} aria-hidden="true" className="p-accent inline -mt-0.5 mr-1.5" />
          Telegram: <b>How was Heaven or Las Vegas?</b> One tap on RYM's scale.
        </p>
        <fieldset className="rr-scale" onMouseLeave={() => setHover(null)}>
          <legend className="sr-only">Rating, 0.5 to 5 stars</legend>
          {STEPS.map((step) => (
            <label
              key={step}
              className="rr-step"
              data-filled={hover === null && score !== null && step <= score}
              data-preview={hover !== null && step <= hover}
              onMouseEnter={() => setHover(step)}
            >
              <input
                type="radio"
                name="rr-score"
                className="sr-only"
                value={step}
                checked={score === step}
                onChange={() => setScore(step)}
              />
              {step.toFixed(1)}
              <span className="sr-only"> stars</span>
            </label>
          ))}
        </fieldset>
        <div className="rr-readout">
          <b className="data">{shown === null ? "–.–" : shown.toFixed(1)}</b>
          <Stars score={shown ?? 0} />
          <button
            type="button"
            className="p-btn ml-auto"
            data-variant="accent"
            disabled={score === null || synced}
            onClick={sync}
          >
            <BookOpen size={15} aria-hidden="true" />
            {synced ? "In the Diary" : "Sync to 2026 Diary"}
          </button>
        </div>
      </div>

      <ul className="rr-diary" aria-label="Listener's Diary, newest first" aria-live="polite">
        {diary.map((entry) => (
          <li key={`${entry.date}-${entry.album}`} data-fresh={entry.fresh === true}>
            <span className="data">{entry.date}</span>
            <span>{entry.album}</span>
            <span className="data">{entry.score.toFixed(1)}★</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
