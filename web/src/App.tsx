import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProjectId } from "../../shared/types";
import { BoxOfficeStrip } from "./components/BoxOfficeStrip";
import { Colophon } from "./components/Colophon";
import { LaunchPalette } from "./components/LaunchPalette";
import { Roll } from "./components/Roll";
import { RouteMap } from "./components/RouteMap";
import { Ticket } from "./components/Ticket";
import { launchTarget } from "./lib/links";
import { type CategoryId, PROJECTS, projectByHotkey, projectById } from "./lib/projects";
import { ROUTE_OPTIONS, type RoutePreference } from "./lib/routes";
import { DEMO_BUILD, type FeedMode, useTowerFeed } from "./lib/status";
import { readStored, writeStored } from "./lib/storage";

const FEED_OPTIONS: readonly FeedMode[] = ["live", "demo"];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (tag === "INPUT") {
    const type = (target as HTMLInputElement).type;
    return type !== "range" && type !== "checkbox" && type !== "radio" && type !== "button";
  }
  return false;
}

export function App() {
  const [feedMode, setFeedMode] = useState<FeedMode>(() =>
    DEMO_BUILD ? "demo" : readStored("tower.feed", FEED_OPTIONS, "live"),
  );
  const feed = useTowerFeed(feedMode);
  const visitor = DEMO_BUILD || feedMode === "demo";
  const [route, setRoute] = useState<RoutePreference>(() =>
    readStored("tower.route", ROUTE_OPTIONS, "public"),
  );
  const [category, setCategory] = useState<CategoryId>("all");
  const [selectedId, setSelectedId] = useState<ProjectId>("limblight");
  const [issued, setIssued] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const ticketHeading = useRef<HTMLHeadingElement>(null);

  const visible = useMemo(
    () => PROJECTS.filter((project) => category === "all" || project.category === category),
    [category],
  );

  const selected = projectById(selectedId);

  const changeFeed = useCallback((mode: FeedMode) => {
    if (DEMO_BUILD) {
      return;
    }
    setFeedMode(mode);
    writeStored("tower.feed", mode);
  }, []);

  const changeRoute = useCallback((next: RoutePreference) => {
    setRoute(next);
    writeStored("tower.route", next);
  }, []);

  const select = useCallback(
    (id: ProjectId, options?: { focus?: boolean }) => {
      const project = projectById(id);
      if (category !== "all" && project.category !== category) {
        setCategory("all");
      }
      setSelectedId((current) => {
        if (current !== id) {
          setIssued((value) => value + 1);
        }
        return id;
      });
      if (options?.focus) {
        window.requestAnimationFrame(() => {
          const heading = ticketHeading.current;
          if (!heading) {
            return;
          }
          heading.focus({ preventScroll: true });
          const box = heading.getBoundingClientRect();
          if (box.top < 64 || box.bottom > window.innerHeight) {
            heading.closest("article")?.scrollIntoView({ block: "start" });
          }
        });
      }
    },
    [category],
  );

  const changeCategory = useCallback(
    (next: CategoryId) => {
      setCategory(next);
      const stillVisible =
        next === "all" || PROJECTS.some((p) => p.id === selectedId && p.category === next);
      if (!stillVisible) {
        const first = PROJECTS.find((project) => project.category === next);
        if (first) {
          setSelectedId(first.id);
          setIssued((value) => value + 1);
        }
      }
    },
    [selectedId],
  );

  const open = useCallback(
    (id: ProjectId, via?: RoutePreference) => {
      const target = launchTarget(feed.links[id], via ?? route);
      if (target) {
        window.open(target.url, "_blank", "noopener,noreferrer");
      }
    },
    [route, feed.links],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (paletteOpen || event.defaultPrevented) {
        return;
      }
      const wantsPalette =
        (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k");
      if (wantsPalette) {
        if (event.key === "/" && isTypingTarget(event.target)) {
          return;
        }
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }
      const project = projectByHotkey(event.key);
      if (!project) {
        return;
      }
      event.preventDefault();
      if (project.id === selectedId) {
        open(project.id);
      } else {
        select(project.id, { focus: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, selectedId, open, select]);

  return (
    <>
      <a className="skip-link" href="#ticket">
        Skip to the selected project
      </a>
      <BoxOfficeStrip
        feed={feed}
        feedMode={feedMode}
        onFeedMode={changeFeed}
        route={route}
        onRoute={changeRoute}
        visitor={visitor}
        onLauncher={() => setPaletteOpen(true)}
      />
      <main>
        <section className="booth" aria-label="Projects on tower">
          <Roll
            category={category}
            onCategory={changeCategory}
            visible={visible}
            selectedId={selectedId}
            onSelect={(id) => select(id)}
            services={feed.payload.services}
            links={feed.links}
            route={route}
          />
          <Ticket
            key={selected.id}
            project={selected}
            issued={issued > 0}
            headingRef={ticketHeading}
            service={feed.payload.services[selected.id]}
            feedSource={feed.source}
            links={feed.links[selected.id]}
            visitor={visitor}
            route={route}
            onRoute={changeRoute}
            onJump={(id) => select(id, { focus: true })}
          />
        </section>
        <RouteMap
          category={category}
          selectedId={selectedId}
          onSelect={(id) => select(id, { focus: true })}
        />
      </main>
      <Colophon feed={feed} />
      <LaunchPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        route={route}
        links={feed.links}
        visitor={visitor}
        onOpen={open}
        onInspect={(id) => select(id, { focus: true })}
        onFeedMode={changeFeed}
        feedMode={feedMode}
        onRoute={changeRoute}
      />
    </>
  );
}
