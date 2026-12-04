import { Search } from "lucide-react";
import type { RoutePreference } from "../lib/routes";
import { DEMO_BUILD, type FeedMode, type FeedState, formatClock } from "../lib/status";

interface BoxOfficeStripProps {
  feed: FeedState & { refresh: () => void };
  feedMode: FeedMode;
  onFeedMode: (mode: FeedMode) => void;
  route: RoutePreference;
  onRoute: (route: RoutePreference) => void;
  visitor: boolean;
  onLauncher: () => void;
}

function feedDot(feed: FeedState): string {
  if (feed.pending) {
    return "pending";
  }
  return feed.source;
}

function feedLine(feed: FeedState): string {
  const { payload } = feed;
  if (feed.pending && feed.source !== "live") {
    return "Asking tower for status…";
  }
  if (feed.source === "live") {
    return `${payload.onlineCount} of ${payload.totalCount} open`;
  }
  if (feed.source === "fallback") {
    return "Status API unreachable, showing demo";
  }
  return `${payload.totalCount} services, demo status`;
}

export function BoxOfficeStrip({
  feed,
  feedMode,
  onFeedMode,
  route,
  onRoute,
  visitor,
  onLauncher,
}: BoxOfficeStripProps) {
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <header className="strip">
      <div className="strip-inner">
        <a
          className="wordmark"
          href="#ticket"
          aria-label="Tower Showcase, go to the selected project"
        >
          <span className="wordmark-name">Tower</span>
          <span className="wordmark-sub">Showcase</span>
        </a>
        <p className="host" aria-live="polite">
          <span className="host-dot" data-state={feedDot(feed)} aria-hidden="true" />
          <span>
            <span className="host-count">{feed.payload.host}</span> · {feedLine(feed)}
          </span>
          <span className="data">{formatClock(feed.payload.checkedAt)}</span>
        </p>
        <div className="controls">
          {DEMO_BUILD ? null : (
            <fieldset className="switch" aria-label="Status feed">
              <span className="switch-label" aria-hidden="true">
                Feed
              </span>
              <button
                type="button"
                aria-pressed={feedMode === "live"}
                onClick={() => (feedMode === "live" ? feed.refresh() : onFeedMode("live"))}
                title="Poll GET /api/status on tower"
              >
                Live
              </button>
              <button
                type="button"
                aria-pressed={feedMode === "demo"}
                onClick={() => onFeedMode("demo")}
                title="Preview the public showcase with synthetic status"
              >
                Demo
              </button>
            </fieldset>
          )}
          {visitor ? null : (
            <fieldset className="switch" aria-label="Open links through">
              <span className="switch-label" aria-hidden="true">
                Route
              </span>
              <button
                type="button"
                aria-pressed={route === "public"}
                onClick={() => onRoute("public")}
                title="Open each app at its public or tailnet address"
              >
                Public
              </button>
              <button
                type="button"
                aria-pressed={route === "lan"}
                onClick={() => onRoute("lan")}
                title="Open each app on the home network"
              >
                LAN
              </button>
            </fieldset>
          )}
          <button type="button" className="launch-button" onClick={onLauncher}>
            <Search size={16} strokeWidth={2.25} aria-hidden="true" />
            Launch
            <span className="kbd" aria-hidden="true">
              {isMac ? "⌘K" : "Ctrl K"}
            </span>
          </button>
        </div>
      </div>
      {feed.source === "fallback" && feedMode === "live" ? (
        <div className="notice">
          <output>
            <span>
              <strong>Live status is unavailable here.</strong> {feed.failure}. The roll shows demo
              status until tower answers.
            </span>
            <button type="button" onClick={feed.refresh}>
              Retry
            </button>
          </output>
        </div>
      ) : null}
    </header>
  );
}
