import { type CSSProperties, useCallback, useState } from "react";
import type { ProjectId } from "../../shared/types";
import { AppList } from "./components/AppList";
import { AppPane } from "./components/AppPane";
import { Colophon } from "./components/Colophon";
import { Controls } from "./components/Controls";
import { Masthead } from "./components/Masthead";
import { useKeys } from "./lib/keys";
import { launchTarget } from "./lib/links";
import { PROJECTS, floodStyle, projectById } from "./lib/projects";
import { ROUTE_OPTIONS, type RoutePreference } from "./lib/routes";
import { DEMO_BUILD, type FeedMode, useTowerFeed } from "./lib/status";
import { readStored, writeStored } from "./lib/storage";
import { useNarrow } from "./lib/viewport";

const FEED_OPTIONS: readonly FeedMode[] = ["live", "demo"];

interface Selection {
  id: ProjectId;
  previous: ProjectId;
}

export function App() {
  const [feedMode, setFeedMode] = useState<FeedMode>(() =>
    DEMO_BUILD ? "demo" : readStored("tower.feed", FEED_OPTIONS, "live"),
  );
  const [route, setRoute] = useState<RoutePreference>(() =>
    readStored("tower.route", ROUTE_OPTIONS, "public"),
  );
  const [selection, setSelection] = useState<Selection>({
    id: "limblight",
    previous: "limblight",
  });
  const [unfolded, setUnfolded] = useState(false);
  const narrow = useNarrow();
  const feed = useTowerFeed(feedMode);
  const visitor = feedMode === "demo";
  const expanded = !narrow || unfolded;
  const selected = projectById(selection.id);
  const hasLan = Object.values(feed.links).some((links) => links.lan);

  const changeFeed = useCallback((mode: FeedMode) => {
    setFeedMode(mode);
    writeStored("tower.feed", mode);
  }, []);

  const changeRoute = useCallback((next: RoutePreference) => {
    setRoute(next);
    writeStored("tower.route", next);
  }, []);

  const reveal = useCallback((id: ProjectId) => {
    setSelection((current) => (current.id === id ? current : { id, previous: current.id }));
    setUnfolded(true);
  }, []);

  const pick = (id: ProjectId) => {
    if (id === selection.id && unfolded) {
      setUnfolded(false);
    } else {
      reveal(id);
    }
  };

  const open = useCallback(
    (id: ProjectId) => {
      const target = launchTarget(feed.links[id], route);
      if (target) {
        window.open(target.url, "_blank", "noopener,noreferrer");
      }
    },
    [feed.links, route],
  );

  const query = useKeys({ selectedId: selection.id, expanded, wide: !narrow, reveal, open });

  const colophon = (
    <Colophon
      onVisitorView={visitor ? null : () => changeFeed("demo")}
      live={feed.source === "live"}
    />
  );

  const style = {
    ...floodStyle(selected),
    "--was": projectById(selection.previous).palette.flood,
    "--level": PROJECTS.indexOf(selected),
    "--count": PROJECTS.length,
  } as CSSProperties;

  return (
    <div className="ix" data-typing={query !== ""} style={style}>
      {expanded ? (
        <a className="skip-link" href="#app">
          Skip to {selected.name}
        </a>
      ) : null}
      <Masthead feed={feed} visitor={visitor} />
      <main>
        <AppList
          selectedId={expanded ? selection.id : null}
          narrow={narrow}
          services={feed.payload.services}
          links={feed.links}
          route={route}
          query={query}
          onPick={pick}
        >
          <AppPane
            project={selected}
            service={feed.source === "live" ? feed.payload.services[selected.id] : null}
            links={feed.links[selected.id]}
            route={route}
            onJump={reveal}
          >
            {narrow ? null : colophon}
          </AppPane>
        </AppList>
      </main>
      <Controls
        query={query}
        selected={selected}
        canOpen={launchTarget(feed.links[selected.id], route) !== null}
        visitor={visitor}
        hasLan={hasLan}
        route={route}
        onRoute={changeRoute}
        onLive={() => changeFeed("live")}
      />
      {narrow ? colophon : null}
    </div>
  );
}
