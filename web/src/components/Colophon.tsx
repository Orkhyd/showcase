interface ColophonProps {
  live: boolean;
  onVisitorView: (() => void) | null;
}

export function Colophon({ live, onVisitorView }: ColophonProps) {
  return (
    <footer className="ix-colophon">
      <p>
        Previews run on made-up sample data and never touch the real apps.
        {live ? " Status is live." : null}
      </p>
      <p>
        <a href="https://github.com/Orkhyd/showcase" target="_blank" rel="noopener noreferrer">
          Source of this page
        </a>
        {onVisitorView ? (
          <button type="button" onClick={onVisitorView}>
            See it as a visitor
          </button>
        ) : null}
      </p>
    </footer>
  );
}
