import type { AccessTier } from "../../../shared/types";

export type RoutePreference = "public" | "lan";

export const ROUTE_OPTIONS: readonly RoutePreference[] = ["public", "lan"];

export const ACCESS_DETAIL: Record<AccessTier, string> = {
  pangolin: "Public tunnel, TLS at the edge",
  tailscale: "Private, Tailscale Serve TLS",
  lan: "Home network only",
};

export function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
