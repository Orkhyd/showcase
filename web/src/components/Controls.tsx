import type { ProjectItem } from "../../../shared/types";
import type { RoutePreference } from "../lib/routes";
import { DEMO_BUILD } from "../lib/status";

interface ControlsProps {
  query: string;
  selected: ProjectItem;
  canOpen: boolean;
  visitor: boolean;
  hasLan: boolean;
  route: RoutePreference;
  onRoute: (route: RoutePreference) => void;
  onLive: () => void;
}

const ROUTES: ReadonlyArray<{ route: RoutePreference; name: string; title: string }> = [
  { route: "public", name: "Public", title: "Open each app at its public or tailnet address" },
  { route: "lan", name: "LAN", title: "Open each app on the home network" },
];

export function Controls({
  query,
  selected,
  canOpen,
  visitor,
  hasLan,
  route,
  onRoute,
  onLive,
}: ControlsProps) {
  return (
    <div className="ix-foot">
      <output className="ix-hint">
        {query ? (
          <>
            <b>{query}</b>{" "}
            {canOpen ? `Enter opens ${selected.name}` : `${selected.name} has no link`}
          </>
        ) : (
          "Type a name, then Enter"
        )}
      </output>
      {hasLan ? (
        <fieldset aria-label="Open links through">
          {ROUTES.map((option) => (
            <button
              type="button"
              key={option.route}
              aria-pressed={route === option.route}
              title={option.title}
              onClick={() => onRoute(option.route)}
            >
              {option.name}
            </button>
          ))}
        </fieldset>
      ) : null}
      {visitor && !DEMO_BUILD ? (
        <button type="button" onClick={onLive}>
          Back to live
        </button>
      ) : null}
    </div>
  );
}
