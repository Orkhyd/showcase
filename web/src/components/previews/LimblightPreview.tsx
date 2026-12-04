import { Clapperboard, Database, Download, Ticket } from "lucide-react";
import { useState } from "react";
import type { PreviewProps } from "./Preview";

interface Film {
  id: string;
  title: string;
  year: number;
  director: string;
  runtime: string;
  base: number;
  poster: string;
  radarr: { label: string; progress: number };
}

const FILMS: readonly Film[] = [
  {
    id: "paris-texas",
    title: "Paris, Texas",
    year: 1984,
    director: "Wim Wenders",
    runtime: "2h25",
    base: 2,
    poster: "#b3261e",
    radarr: { label: "Imported · 2160p remux, FR audio muxed", progress: 100 },
  },
  {
    id: "le-samourai",
    title: "Le Samouraï",
    year: 1967,
    director: "Jean-Pierre Melville",
    runtime: "1h45",
    base: 2,
    poster: "#2f4a6d",
    radarr: { label: "Encoding · UHD downscale to 1080p", progress: 62 },
  },
  {
    id: "stalker",
    title: "Stalker",
    year: 1979,
    director: "Andreï Tarkovski",
    runtime: "2h42",
    base: 2,
    poster: "#5b6b2e",
    radarr: { label: "Downloading · Blu-ray remux", progress: 34 },
  },
];

export function LimblightPreview({ onJump }: PreviewProps) {
  const [vote, setVote] = useState<string | null>(null);
  const [ticket, setTicket] = useState<string | null>(null);

  const tally = (film: Film) => film.base + (vote === film.id ? 1 : 0);
  const leader = [...FILMS].sort((a, b) => tally(b) - tally(a))[0] ?? FILMS[0];
  const lead = leader as Film;
  const ready = lead.radarr.progress === 100;

  return (
    <div className="p-grid">
      <div className="grid gap-3 content-start">
        <div className="flex items-baseline justify-between gap-3">
          <p className="p-label">Friday night · 21:00 · vote closes at 20:30</p>
          <span className="p-label">{FILMS.reduce((sum, film) => sum + tally(film), 0)} votes</span>
        </div>
        <ul className="ll-films">
          {FILMS.map((film) => (
            <li key={film.id} className="ll-film" data-leading={film.id === lead.id}>
              <span className="ll-poster" style={{ background: film.poster }} aria-hidden="true">
                {film.title}
              </span>
              <span className="min-w-0">
                <span className="ll-film-title block">
                  {film.title} <span className="p-muted">({film.year})</span>
                </span>
                <span className="ll-film-meta block">
                  {film.director} · {film.runtime}
                </span>
              </span>
              <span className="ll-votes">
                <span className="ll-tally">{tally(film)}</span>
                <button
                  type="button"
                  className="p-btn"
                  aria-pressed={vote === film.id}
                  onClick={() => {
                    setVote(vote === film.id ? null : film.id);
                    setTicket(null);
                  }}
                  aria-label={`Vote for ${film.title}`}
                >
                  Vote
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="p-panel">
        <p className="p-label">Pipeline for tonight's pick</p>
        <div className="ll-pipe">
          <Clapperboard size={16} aria-hidden="true" className="p-accent" />
          <span>
            <strong>
              {lead.title} leads with {tally(lead)}
            </strong>
            <span className="p-muted">Discord carousel updated in #movie-night</span>
          </span>
        </div>
        <div className="ll-pipe">
          <Download size={16} aria-hidden="true" className="p-accent" />
          <span>
            <strong>Radarr</strong>
            <span className="p-muted">{lead.radarr.label}</span>
            <span className="p-meter mt-1.5 block">
              <span style={{ width: `${lead.radarr.progress}%` }} />
            </span>
          </span>
        </div>
        <div className="ll-pipe">
          <Database size={16} aria-hidden="true" className="p-accent" />
          <span>
            <strong>SurrealDB</strong>
            <span className="p-muted">watch_history · 412 nights · saga "Wenders" 3/5</span>
          </span>
        </div>
        {ticket ? (
          <output className="ll-stub">
            <b>{lead.title}</b>
            <span>Room /room/{ticket}</span>
            <span>Seat 4 · signed</span>
            <button type="button" className="ll-stub-link" onClick={() => onJump("limb-rum")}>
              Enter the room in limb-rum
            </button>
          </output>
        ) : (
          <button
            type="button"
            className="p-btn"
            data-variant="accent"
            disabled={!ready}
            onClick={() => setTicket("7QK2")}
          >
            <Ticket size={16} aria-hidden="true" />
            {ready ? "Issue my room ticket" : "Ticket opens once Radarr is done"}
          </button>
        )}
      </div>
    </div>
  );
}
