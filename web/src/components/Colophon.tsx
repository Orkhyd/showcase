import type { FeedState } from "../lib/status";

export function Colophon({ feed }: { feed: FeedState }) {
  return (
    <footer className="colophon">
      <div className="colophon-inner">
        <p>Tower Showcase · eight projects self-hosted on {feed.payload.host}</p>
        <p>
          Previews run on made-up sample data and never touch the real apps.
          {feed.source === "live" ? " Status is live from tower." : " Status shown is a demo."}
        </p>
        <p>
          <a href="https://github.com/Orkhyd/showcase" target="_blank" rel="noopener noreferrer">
            Source on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
