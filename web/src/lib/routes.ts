import type { AccessTier, ProjectCategory, ProjectItem } from "../../../shared/types";

export type RoutePreference = "public" | "lan";

export const ROUTE_OPTIONS: readonly RoutePreference[] = ["public", "lan"];

export function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export const ACCESS_LABEL: Record<AccessTier, { name: string; detail: string }> = {
  pangolin: { name: "Pangolin", detail: "Public tunnel, TLS at the edge" },
  tailscale: { name: "Tailnet", detail: "Private, Tailscale Serve TLS" },
  lan: { name: "LAN", detail: "Home network only" },
};

export const CLASS_LABEL: Record<ProjectCategory, string> = {
  cinema: "Cinema",
  music: "Music",
  home: "Household",
  learning: "Study",
  workbench: "Workbench",
};

export function serial(project: ProjectItem): string {
  return `T-${project.hotkey.padStart(4, "0")}`;
}
