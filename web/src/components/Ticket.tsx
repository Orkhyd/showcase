import { ArrowUpRight, Check, Github, MonitorPlay, Network } from "lucide-react";
import type { RefObject } from "react";
import type { ProjectId, ProjectItem, ServiceStatus } from "../../../shared/types";
import { type ProjectLinks, lanPort, launchTarget, openLabel } from "../lib/links";
import { projectById } from "../lib/projects";
import {
  ACCESS_LABEL,
  CLASS_LABEL,
  type RoutePreference,
  displayHost,
  serial,
} from "../lib/routes";
import { type FeedSource, STATE_STAMP, formatClock, formatLatency } from "../lib/status";
import { Preview } from "./previews/Preview";

interface TicketProps {
  project: ProjectItem;
  issued: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  service: ServiceStatus;
  feedSource: FeedSource;
  links: ProjectLinks;
  visitor: boolean;
  route: RoutePreference;
  onRoute: (route: RoutePreference) => void;
  onJump: (id: ProjectId) => void;
}

export function Ticket({
  project,
  issued,
  headingRef,
  service,
  feedSource,
  links,
  visitor,
  route,
  onRoute,
  onJump,
}: TicketProps) {
  const target = launchTarget(links, route);
  const label = openLabel(project.name, target);
  const port = lanPort(links);
  const otherUrl = route === "lan" ? links.live : links.lan;
  const stamp = STATE_STAMP[service.state];
  const titleId = `ticket-${project.id}`;

  return (
    <article
      id="ticket"
      className="ticket"
      data-class={project.category}
      data-issue={issued}
      aria-labelledby={titleId}
    >
      <div className="ticket-main">
        <header className="ticket-head">
          <p className="ticket-print">
            <span>Admit one</span>
            <span>Class: {CLASS_LABEL[project.category]}</span>
            <span>
              No. <span className="data">{serial(project)}</span>
            </span>
            <span className="data">{project.codename}</span>
          </p>
          <h2 className="ticket-name" id={titleId} ref={headingRef} tabIndex={-1}>
            {project.name}
          </h2>
          <p className="ticket-tagline">{project.tagline}</p>
          {target ? (
            <a
              className="ticket-quick-open"
              href={target.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label}
              <ArrowUpRight size={16} strokeWidth={2.5} aria-hidden="true" />
            </a>
          ) : null}
        </header>

        <Preview project={project} onJump={onJump} />

        <div className="ticket-body">
          <div className="grid gap-5 content-start">
            <p className="ticket-summary">{project.summary}</p>
            <div>
              <h3 className="ticket-section-title">What it does well</h3>
              <ul className="highlights">
                {project.highlights.map((line) => (
                  <li key={line}>
                    <Check size={14} strokeWidth={3} aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="grid gap-5 content-start">
            <dl className="fineprint-table">
              {project.metrics.map((metric) => (
                <div key={metric.label}>
                  <dt>{metric.label}</dt>
                  <dd>{metric.value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h3 className="ticket-section-title">Built with</h3>
              <p className="stack-line">
                <span className="stack-runtime">{project.runtime}</span> on{" "}
                <span className="stack-runtime">{project.database}</span>
              </p>
              <p className="stack-line">
                {project.stack.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            </div>
            <div>
              <h3 className="ticket-section-title">Connected on tower</h3>
              {project.connectsTo.length === 0 ? (
                <p className="links-none">
                  Runs on its own. No other Tower app reads from or writes to it.
                </p>
              ) : (
                <ul className="links-list">
                  {project.connectsTo.map((connection) => {
                    const other = projectById(connection.target);
                    return (
                      <li key={connection.target}>
                        <button
                          type="button"
                          className="link-jump"
                          onClick={() => onJump(connection.target)}
                        >
                          <strong>{other.name}</strong>
                          <span>{connection.relation}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="perf" aria-hidden="true" />

      <aside className="counterfoil" aria-label={`Launch ${project.name}`}>
        {target ? (
          <a className="admit" href={target.url} target="_blank" rel="noopener noreferrer">
            <span className="admit-top">
              {label}
              <ArrowUpRight size={22} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="admit-url">{displayHost(target.url)}</span>
          </a>
        ) : (
          <p className="admit">
            <span className="admit-top">{label}</span>
            <span className="admit-url">The app runs privately and has no public demo.</span>
          </p>
        )}

        <div className="counterfoil-key">
          <span className="counterfoil-num" aria-hidden="true">
            {project.hotkey}
          </span>
          <span className="counterfoil-key-text">
            Press {project.hotkey} to pull this ticket, {project.hotkey} again to open it.
          </span>
        </div>

        <div className="stamp" data-state={service.state}>
          <b>{stamp.word}</b>
          <span>{feedSource === "live" ? stamp.detail : "Synthetic status"}</span>
        </div>

        <dl className="readings">
          <dt>Latency</dt>
          <dd>{formatLatency(service.latencyMs)}</dd>
          <dt>HTTP</dt>
          <dd>{service.httpStatus ?? "—"}</dd>
          <dt>Checked</dt>
          <dd>{formatClock(service.checkedAt)}</dd>
          <dt>Gate</dt>
          <dd>{ACCESS_LABEL[project.access].name}</dd>
        </dl>

        {visitor ? null : (
          <fieldset className="route-pick" aria-label="Route for the open button">
            <button
              type="button"
              aria-pressed={route === "public"}
              onClick={() => onRoute("public")}
            >
              Public
            </button>
            <button type="button" aria-pressed={route === "lan"} onClick={() => onRoute("lan")}>
              {port ? `LAN :${port}` : "LAN"}
            </button>
          </fieldset>
        )}

        <div className="side-links">
          {links.demo && target?.url !== links.demo ? (
            <a href={links.demo} target="_blank" rel="noopener noreferrer">
              <MonitorPlay size={15} aria-hidden="true" />
              Public demo site
            </a>
          ) : null}
          {links.repo && target?.url !== links.repo ? (
            <a href={links.repo} target="_blank" rel="noopener noreferrer">
              <Github size={15} aria-hidden="true" />
              Source on GitHub
            </a>
          ) : null}
          {visitor || !otherUrl ? null : (
            <a href={otherUrl} target="_blank" rel="noopener noreferrer">
              <Network size={15} aria-hidden="true" />
              {displayHost(otherUrl)}
            </a>
          )}
        </div>

        <p className="access-note">{ACCESS_LABEL[project.access].detail}.</p>
      </aside>
    </article>
  );
}
