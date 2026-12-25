import { ArrowUpRight } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import type { ProjectId, StatusPayload } from "../../../shared/types";
import { STATE_LABEL } from "../lib/health";
import { type LinkMap, launchTarget, openLabel } from "../lib/links";
import { PROJECTS, floodStyle } from "../lib/projects";
import type { RoutePreference } from "../lib/routes";
import { matchIn, shortestQuery } from "../lib/search";

interface AppListProps {
  selectedId: ProjectId | null;
  narrow: boolean;
  services: StatusPayload["services"];
  links: LinkMap;
  route: RoutePreference;
  query: string;
  onPick: (id: ProjectId) => void;
  children: ReactNode;
}

function AppName({ name, query }: { name: string; query: string }) {
  const match = matchIn(name, query);
  if (!match) {
    return <span className="ix-name">{name}</span>;
  }
  return (
    <span className="ix-name">
      {name.slice(0, match.start)}
      <u>{name.slice(match.start, match.end)}</u>
      {name.slice(match.end)}
    </span>
  );
}

export function AppList({
  selectedId,
  narrow,
  services,
  links,
  route,
  query,
  onPick,
  children,
}: AppListProps) {
  const current = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (narrow && selectedId) {
      current.current?.scrollIntoView({ block: "start" });
    }
  }, [narrow, selectedId]);

  return (
    <ul className="ix-list">
      {PROJECTS.map((project) => {
        const isCurrent = project.id === selectedId;
        const { state } = services[project.id];
        const stateLabel = STATE_LABEL[state];
        const target = launchTarget(links[project.id], route);
        return (
          <li
            key={project.id}
            ref={isCurrent ? current : undefined}
            data-current={isCurrent}
            data-state={state}
            style={floodStyle(project)}
          >
            <div className="ix-row">
              <button
                type="button"
                data-row={project.id}
                aria-current={isCurrent ? "true" : undefined}
                aria-expanded={narrow ? isCurrent : undefined}
                onClick={() => onPick(project.id)}
              >
                <kbd>{project.hotkey ?? shortestQuery(project.id, project.name)}</kbd>
                <AppName name={project.name} query={isCurrent ? query : ""} />
              </button>
              {stateLabel ? <em>{stateLabel}</em> : null}
              {target ? (
                <a
                  href={target.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={openLabel(project.name, target)}
                >
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ) : null}
            </div>
            {isCurrent ? children : null}
          </li>
        );
      })}
    </ul>
  );
}
