import { ArrowUpRight, Network, Radio, Search, Ticket as TicketIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ProjectId } from "../../../shared/types";
import { type LinkMap, lanPort, launchTarget, openLabel } from "../lib/links";
import { PROJECTS, iconUrl } from "../lib/projects";
import { type RoutePreference, displayHost } from "../lib/routes";
import { DEMO_BUILD, type FeedMode } from "../lib/status";

interface LaunchPaletteProps {
  open: boolean;
  onClose: () => void;
  route: RoutePreference;
  links: LinkMap;
  visitor: boolean;
  onOpen: (id: ProjectId, via?: RoutePreference) => void;
  onInspect: (id: ProjectId) => void;
  feedMode: FeedMode;
  onFeedMode: (mode: FeedMode) => void;
  onRoute: (route: RoutePreference) => void;
}

interface Command {
  id: string;
  label: string;
  detail: string;
  glyph: ReactNode;
  hint?: string;
  primary: boolean;
  haystack: string;
  run: () => void;
}

export function LaunchPalette({
  open,
  onClose,
  route,
  links,
  visitor,
  onOpen,
  onInspect,
  feedMode,
  onFeedMode,
  onRoute,
}: LaunchPaletteProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = [];
    for (const project of PROJECTS) {
      const icon = <img src={iconUrl(project.id)} alt="" width={32} height={32} />;
      const base =
        `${project.name} ${project.codename} ${project.category} ${project.hotkey}`.toLowerCase();
      const projectLinks = links[project.id];
      const target = launchTarget(projectLinks, route);
      list.push({
        id: `open-${project.id}`,
        label: openLabel(project.name, target),
        detail: target ? displayHost(target.url) : "No public link for this app",
        glyph: icon,
        hint: project.hotkey,
        primary: true,
        haystack: `${base} open launch`,
        run: () => (target ? onOpen(project.id) : onInspect(project.id)),
      });
      const other: RoutePreference = route === "lan" ? "public" : "lan";
      const otherUrl = other === "lan" ? projectLinks.lan : projectLinks.live;
      if (!visitor && otherUrl) {
        list.push({
          id: `alt-${project.id}`,
          label: other === "lan" ? `Open ${project.name} on LAN` : `Open ${project.name} publicly`,
          detail: displayHost(otherUrl),
          glyph: icon,
          primary: false,
          haystack: `${base} open ${other} lan public port ${lanPort(projectLinks) ?? ""}`,
          run: () => onOpen(project.id, other),
        });
      }
      const demoUrl = projectLinks.demo;
      if (demoUrl && target?.url !== demoUrl) {
        list.push({
          id: `demo-${project.id}`,
          label: `Open ${project.name} demo site`,
          detail: displayHost(demoUrl),
          glyph: icon,
          primary: false,
          haystack: `${base} demo public site`,
          run: () => window.open(demoUrl, "_blank", "noopener,noreferrer"),
        });
      }
      const repoUrl = projectLinks.repo;
      if (repoUrl && target?.url !== repoUrl) {
        list.push({
          id: `repo-${project.id}`,
          label: `Open ${project.name} source`,
          detail: displayHost(repoUrl),
          glyph: icon,
          primary: false,
          haystack: `${base} source code repo github`,
          run: () => window.open(repoUrl, "_blank", "noopener,noreferrer"),
        });
      }
      list.push({
        id: `show-${project.id}`,
        label: `Show the ${project.name} ticket`,
        detail: "Inspect and try the preview",
        glyph: (
          <span className="palette-glyph">
            <TicketIcon size={16} aria-hidden="true" />
          </span>
        ),
        primary: false,
        haystack: `${base} show inspect ticket preview details`,
        run: () => onInspect(project.id),
      });
    }
    if (!DEMO_BUILD) {
      const nextFeed: FeedMode = feedMode === "live" ? "demo" : "live";
      list.push({
        id: "feed",
        label: nextFeed === "demo" ? "Switch status feed to Demo" : "Switch status feed to Live",
        detail: nextFeed === "demo" ? "Preview what visitors see" : "Poll GET /api/status on tower",
        glyph: (
          <span className="palette-glyph">
            <Radio size={16} aria-hidden="true" />
          </span>
        ),
        primary: true,
        haystack: "feed status live demo switch preview",
        run: () => onFeedMode(nextFeed),
      });
    }
    if (!visitor) {
      const nextRoute: RoutePreference = route === "lan" ? "public" : "lan";
      list.push({
        id: "route",
        label: nextRoute === "lan" ? "Open links over LAN" : "Open links over public routes",
        detail: nextRoute === "lan" ? "Home network addresses" : "Pangolin and tailnet addresses",
        glyph: (
          <span className="palette-glyph">
            <Network size={16} aria-hidden="true" />
          </span>
        ),
        primary: true,
        haystack: "route lan public network switch",
        run: () => onRoute(nextRoute),
      });
    }
    return list;
  }, [route, links, visitor, feedMode, onOpen, onInspect, onFeedMode, onRoute]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) {
      return commands.filter((command) => command.primary);
    }
    return commands.filter((command) =>
      terms.every((term) => `${command.label.toLowerCase()} ${command.haystack}`.includes(term)),
    );
  }, [commands, query]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) {
      return;
    }
    if (open && !node.open) {
      setQuery("");
      setActive(0);
      node.showModal();
      input.current?.focus();
    } else if (!open && node.open) {
      node.close();
    }
  }, [open]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) {
      return;
    }
    const handleClose = () => onClose();
    const handleClick = (event: MouseEvent) => {
      if (event.target === node) {
        node.close();
      }
    };
    node.addEventListener("close", handleClose);
    node.addEventListener("click", handleClick);
    return () => {
      node.removeEventListener("close", handleClose);
      node.removeEventListener("click", handleClick);
    };
  }, [onClose]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));
  const current = results[activeIndex];

  const run = (command: Command | undefined) => {
    if (!command) {
      return;
    }
    dialog.current?.close();
    command.run();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((activeIndex + 1) % Math.max(results.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((activeIndex - 1 + results.length) % Math.max(results.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(current);
    }
  };

  useEffect(() => {
    if (!current) {
      return;
    }
    document.getElementById(`${listId}-${current.id}`)?.scrollIntoView({ block: "nearest" });
  }, [current, listId]);

  return (
    <dialog ref={dialog} className="palette" aria-label="Launcher">
      <div className="palette-head">
        <Search size={20} strokeWidth={2.25} aria-hidden="true" />
        <input
          ref={input}
          type="search"
          aria-label="Find an app or action"
          aria-describedby={`${listId}-active`}
          placeholder="Open, LAN, demo, or an app name…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
        />
        <span className="kbd" aria-hidden="true">
          Esc
        </span>
      </div>
      <output className="sr-only" id={`${listId}-active`}>
        {current ? `${current.label}, press Enter` : "No match"}
      </output>
      <div className="palette-list" id={listId}>
        {results.length === 0 ? (
          <p className="palette-empty">
            Nothing matches “{query}”. Try an app name, “lan”, or “demo”.
          </p>
        ) : (
          <ul>
            {results.map((command, index) => (
              <li key={command.id}>
                <button
                  type="button"
                  id={`${listId}-${command.id}`}
                  className="palette-option"
                  data-active={index === activeIndex}
                  onMouseMove={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onClick={() => run(command)}
                >
                  {command.glyph}
                  <span className="grid min-w-0">
                    <span className="palette-option-label">{command.label}</span>
                    <span className="palette-option-detail">{command.detail}</span>
                  </span>
                  {command.hint ? (
                    <span className="kbd" aria-hidden="true">
                      {command.hint}
                    </span>
                  ) : (
                    <ArrowUpRight size={16} aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="palette-foot" aria-hidden="true">
        <span>
          <span className="kbd">↑</span>
          <span className="kbd">↓</span> move
        </span>
        <span>
          <span className="kbd">Enter</span> run
        </span>
        <span>
          <span className="kbd">Esc</span> close
        </span>
      </div>
    </dialog>
  );
}
