import { useMemo, useState } from "react";
import type { AccessTier, ProjectId } from "../../../shared/types";
import { type CategoryId, PROJECTS, projectById, projectLinks } from "../lib/projects";
import { ACCESS_LABEL } from "../lib/routes";

interface RouteMapProps {
  category: CategoryId;
  selectedId: ProjectId;
  onSelect: (id: ProjectId) => void;
}

const POSITIONS: Record<ProjectId, { x: number; y: number }> = {
  limblight: { x: 16, y: 22 },
  "limb-rum": { x: 43, y: 11 },
  "c-limb": { x: 14, y: 62 },
  "records-recap": { x: 83, y: 75 },
  familly: { x: 29, y: 89 },
  "az900-trainer": { x: 60, y: 90 },
  "tone-coach": { x: 72, y: 13 },
  "rdlc-studio": { x: 86, y: 54 },
  paragraffe: { x: 85, y: 33 },
};

const HUB = { x: 50, y: 50 };

const TIERS: readonly AccessTier[] = ["pangolin", "tailscale", "lan"];

function curve(from: ProjectId, to: ProjectId): string {
  const a = POSITIONS[from];
  const b = POSITIONS[to];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const bend = 0.18;
  const cx = mx + (HUB.x - mx) * -bend;
  const cy = my + (HUB.y - my) * -bend;
  return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
}

export function RouteMap({ category, selectedId, onSelect }: RouteMapProps) {
  const links = useMemo(() => projectLinks(), []);
  const [hovered, setHovered] = useState<ProjectId | null>(null);
  const focus = hovered ?? selectedId;

  const inClass = (id: ProjectId) => category === "all" || projectById(id).category === category;

  const relations = links
    .filter((link) => link.from === focus || link.to === focus)
    .flatMap((link) => link.relations);

  return (
    <section className="reverse" aria-labelledby="routes-title">
      <div className="reverse-inner">
        <h2 className="reverse-title" id="routes-title">
          One machine, one chain, three gates
        </h2>
        <p className="reverse-lede">
          Every project runs as a container on tower, an Unraid box at home. The cinema apps hand
          tickets and timestamps to each other; every other project works alone. Pick a node to pull
          its ticket.
        </p>

        <figure>
          <div className="map">
            <svg
              className="map-lines"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {PROJECTS.map((project) => {
                const p = POSITIONS[project.id];
                return (
                  <line
                    key={project.id}
                    className="map-spoke"
                    x1={HUB.x}
                    y1={HUB.y}
                    x2={p.x}
                    y2={p.y}
                    data-dim={!inClass(project.id)}
                  />
                );
              })}
              {links.map((link) => (
                <path
                  key={`${link.from}-${link.to}`}
                  className="map-link"
                  d={curve(link.from, link.to)}
                  data-lit={link.from === focus || link.to === focus}
                  data-dim={!inClass(link.from) && !inClass(link.to)}
                />
              ))}
            </svg>
            <div className="map-hub" aria-hidden="true">
              <b>tower</b>
              <span>Unraid · Docker · Bun</span>
            </div>
            {PROJECTS.map((project) => {
              const p = POSITIONS[project.id];
              return (
                <button
                  key={project.id}
                  type="button"
                  className="map-node"
                  data-class={project.category}
                  data-lit={project.id === focus}
                  data-dim={!inClass(project.id)}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  onClick={() => onSelect(project.id)}
                  onMouseEnter={() => setHovered(project.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(project.id)}
                  onBlur={() => setHovered(null)}
                  aria-label={`${project.name}: show its ticket`}
                >
                  <span className="map-node-key" aria-hidden="true">
                    {project.hotkey}
                  </span>
                  <span className="map-node-name" aria-hidden="true">
                    {project.name}
                  </span>
                </button>
              );
            })}
          </div>
          <figcaption className="map-relation" aria-live="polite">
            {relations.length > 0
              ? relations.join(" · ")
              : `${projectById(focus).name} stands alone on tower.`}
          </figcaption>
        </figure>

        <div className="terms">
          <div>
            <h3>Chains</h3>
            <ul className="chain-list">
              {links.map((link) => (
                <li key={`${link.from}-${link.to}`}>
                  <b>
                    {projectById(link.from).name} ↔ {projectById(link.to).name}
                  </b>
                  {link.relations.map((relation) => (
                    <span key={relation}>{relation}</span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Gates</h3>
            <dl className="tiers">
              {TIERS.map((tier) => (
                <div key={tier}>
                  <dt>{ACCESS_LABEL[tier].name}</dt>
                  <dd>
                    {ACCESS_LABEL[tier].detail}.{" "}
                    <b>
                      {PROJECTS.filter((project) => project.access === tier)
                        .map((project) => project.name)
                        .join(", ")}
                    </b>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3>Keys</h3>
            <ul className="keys">
              <li>
                <span className="kbd">1</span>–<span className="kbd">{PROJECTS.length}</span> pull a
                ticket, again to open it
              </li>
              <li>
                <span className="kbd">/</span> or <span className="kbd">Ctrl K</span> open the
                launcher
              </li>
              <li>
                <span className="kbd">Esc</span> close the launcher
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
