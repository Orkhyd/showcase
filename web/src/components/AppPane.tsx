import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import type { ProjectId, ProjectItem, ServiceStatus } from "../../../shared/types";
import { serviceLine } from "../lib/health";
import { type ProjectLinks, launchTarget, openLabel } from "../lib/links";
import { projectById } from "../lib/projects";
import { ACCESS_DETAIL, type RoutePreference, displayHost } from "../lib/routes";
import { Preview } from "./previews/Preview";

interface AppPaneProps {
  project: ProjectItem;
  service: ServiceStatus | null;
  links: ProjectLinks;
  route: RoutePreference;
  onJump: (id: ProjectId) => void;
  children: ReactNode;
}

interface Fact {
  term: string;
  value: string;
  url?: string;
}

function factsFor(
  project: ProjectItem,
  service: ServiceStatus | null,
  links: ProjectLinks,
  route: RoutePreference,
): Fact[] {
  const opened = launchTarget(links, route)?.url;
  const other = route === "lan" ? links.live : links.lan;
  const facts: Fact[] = [
    { term: "Built with", value: project.stack.join(", ") },
    { term: "Stores in", value: project.database },
    { term: "Reached by", value: ACCESS_DETAIL[project.access] },
  ];
  if (service) {
    facts.unshift({ term: "Status", value: serviceLine(service) });
  }
  if (other && other !== opened) {
    facts.push({ term: route === "lan" ? "Public" : "LAN", value: displayHost(other), url: other });
  }
  if (links.demo && links.demo !== opened) {
    facts.push({ term: "Demo", value: "Open the public demo", url: links.demo });
  }
  if (links.repo && links.repo !== opened) {
    facts.push({ term: "Code", value: "GitHub", url: links.repo });
  }
  return facts;
}

export function AppPane({ project, service, links, route, onJump, children }: AppPaneProps) {
  const target = launchTarget(links, route);
  return (
    <article id="app" className="ix-pane" aria-label={project.name} tabIndex={-1}>
      <div className="ix-inner">
        <header>
          <h2>{project.tagline}</h2>
          {target ? (
            <a href={target.url} target="_blank" rel="noopener noreferrer">
              {target.kind === "demo" ? "Open the demo" : openLabel(project.name, target)}
              <ArrowUpRight aria-hidden="true" />
            </a>
          ) : (
            <p>Runs privately, with no public link.</p>
          )}
        </header>
        <div className="ix-stage">
          <Preview project={project} onJump={onJump} />
          <p>Working preview with sample data.</p>
        </div>
        <section className="ix-about">
          <p>{project.summary}</p>
          <dl>
            {factsFor(project, service, links, route).map((fact) => (
              <div key={fact.term}>
                <dt>{fact.term}</dt>
                <dd>
                  {fact.url ? (
                    <a href={fact.url} target="_blank" rel="noopener noreferrer">
                      {fact.value}
                    </a>
                  ) : (
                    fact.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <ul className="ix-marks">
          {project.highlights.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {project.connectsTo.length > 0 ? (
          <section className="ix-with">
            <h3>Works with</h3>
            {project.connectsTo.map((connection) => (
              <button
                type="button"
                key={connection.target}
                onClick={() => onJump(connection.target)}
              >
                <b>{projectById(connection.target).name}</b>
                <span>{connection.relation}</span>
              </button>
            ))}
          </section>
        ) : null}
        {children}
      </div>
    </article>
  );
}
