import { healthLine } from "../lib/health";
import type { FeedState } from "../lib/status";

interface MastheadProps {
  feed: FeedState & { refresh: () => void };
  visitor: boolean;
}

function statusLine(feed: FeedState): string {
  if (feed.source === "live") {
    return healthLine(feed.payload.services);
  }
  return feed.source === "fallback" ? "Live status isn't answering." : "Checking every app…";
}

export function Masthead({ feed, visitor }: MastheadProps) {
  return (
    <header className="ix-top">
      <h1>Tower</h1>
      <p aria-live="polite">
        {visitor ? "Twelve apps I built, running on one server at home." : statusLine(feed)}
      </p>
      {!visitor && feed.source === "fallback" ? (
        <button type="button" onClick={feed.refresh}>
          Try again
        </button>
      ) : null}
    </header>
  );
}
