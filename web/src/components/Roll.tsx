import { ArrowUpRight } from "lucide-react";
import type { ProjectId, ProjectItem, ServiceStatus } from "../../../shared/types";
import { type LinkMap, launchTarget, openLabel } from "../lib/links";
import { CATEGORIES, type CategoryId, PROJECTS } from "../lib/projects";
import { CLASS_LABEL, type RoutePreference } from "../lib/routes";
import { STATE_STAMP, formatLatency } from "../lib/status";

interface RollProps {
  category: CategoryId;
  onCategory: (category: CategoryId) => void;
  visible: readonly ProjectItem[];
  selectedId: ProjectId;
  onSelect: (id: ProjectId) => void;
  services: Record<ProjectId, ServiceStatus>;
  links: LinkMap;
  route: RoutePreference;
}

function countFor(category: CategoryId): number {
  return category === "all"
    ? PROJECTS.length
    : PROJECTS.filter((project) => project.category === category).length;
}

export function Roll({
  category,
  onCategory,
  visible,
  selectedId,
  onSelect,
  services,
  links,
  route,
}: RollProps) {
  return (
    <nav className="roll" aria-label="Project roll">
      <h2 className="roll-title">Eight tickets on tower</h2>
      <fieldset className="classes" aria-label="Filter by class">
        {CATEGORIES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className="class-tab"
            data-class={entry.id === "all" ? undefined : entry.id}
            aria-pressed={category === entry.id}
            onClick={() => onCategory(entry.id)}
          >
            {entry.label}
            <span className="class-tab-count">{countFor(entry.id)}</span>
          </button>
        ))}
      </fieldset>
      {visible.length === 0 ? (
        <p className="roll-empty">No ticket in this class yet.</p>
      ) : (
        <ul className="stubs">
          {visible.map((project) => {
            const service = services[project.id];
            const current = project.id === selectedId;
            const target = launchTarget(links[project.id], route);
            return (
              <li
                key={project.id}
                className="stub-row"
                data-class={project.category}
                data-current={current}
              >
                <button
                  type="button"
                  className="stub"
                  aria-current={current ? "true" : undefined}
                  onClick={() => onSelect(project.id)}
                  aria-label={`${project.name}, ${CLASS_LABEL[project.category]}, ${STATE_STAMP[service.state].word}, hotkey ${project.hotkey}`}
                >
                  <span className="stub-key" aria-hidden="true">
                    {project.hotkey}
                  </span>
                  <span className="stub-name" aria-hidden="true">
                    {project.name}
                  </span>
                  <span className="stub-meta" aria-hidden="true">
                    <span className="state-mark" data-state={service.state}>
                      {STATE_STAMP[service.state].word}
                    </span>
                    <span className="data">{formatLatency(service.latencyMs)}</span>
                  </span>
                </button>
                {target ? (
                  <a
                    className="stub-open"
                    href={target.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${openLabel(project.name, target)} in a new tab`}
                    title={target.url}
                  >
                    <ArrowUpRight size={18} strokeWidth={2.25} aria-hidden="true" />
                  </a>
                ) : (
                  <span
                    className="stub-open"
                    role="img"
                    aria-label={`${project.name} runs privately`}
                    title="Runs privately"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="roll-hint">
        Press <span className="kbd">1</span>–<span className="kbd">8</span> to pull a ticket, the
        same number again to open it. <span className="kbd">/</span> opens the launcher.
      </p>
    </nav>
  );
}
