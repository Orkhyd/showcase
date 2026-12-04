import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getDemoStatusPayload } from "../../../shared/projects";
import type { ServiceState, StatusPayload } from "../../../shared/types";
import { type LinkMap, buildLinks } from "./links";

export const DEMO_BUILD = import.meta.env.VITE_DEMO_MODE === "true";

export type FeedMode = "live" | "demo";

export type FeedSource = "live" | "demo" | "fallback";

export interface FeedState {
  payload: StatusPayload;
  source: FeedSource;
  pending: boolean;
  failure: string | null;
  lastLive: StatusPayload | null;
}

const POLL_MS = 20000;
const TIMEOUT_MS = 4500;

function isStatusPayload(value: unknown): value is StatusPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<StatusPayload>;
  return (
    typeof candidate.services === "object" &&
    candidate.services !== null &&
    typeof candidate.totalCount === "number" &&
    typeof candidate.onlineCount === "number"
  );
}

async function fetchStatus(signal: AbortSignal): Promise<StatusPayload> {
  const response = await fetch("/api/status", { signal, headers: { accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Status API answered HTTP ${response.status}`);
  }
  const body: unknown = await response.json();
  if (!isStatusPayload(body)) {
    throw new Error("Status API answered with an unexpected shape");
  }
  return body;
}

export function useTowerFeed(
  requested: FeedMode,
): FeedState & { refresh: () => void; links: LinkMap } {
  const mode: FeedMode = DEMO_BUILD ? "demo" : requested;
  const [state, setState] = useState<FeedState>(() => ({
    payload: getDemoStatusPayload(),
    source: "demo",
    pending: mode === "live",
    failure: null,
    lastLive: null,
  }));
  const [tick, setTick] = useState(0);
  const inflight = useRef<AbortController | null>(null);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    if (tick < 0) {
      return;
    }
    if (mode === "demo") {
      setState((previous) => ({
        payload: getDemoStatusPayload(),
        source: "demo",
        pending: false,
        failure: null,
        lastLive: previous.lastLive,
      }));
      return;
    }
    const controller = new AbortController();
    inflight.current?.abort();
    inflight.current = controller;
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    setState((previous) => ({ ...previous, pending: true }));
    fetchStatus(controller.signal)
      .then((payload) => {
        setState({ payload, source: "live", pending: false, failure: null, lastLive: payload });
      })
      .catch((error: unknown) => {
        if (inflight.current !== controller) {
          return;
        }
        const message =
          error instanceof Error && error.name !== "AbortError"
            ? error.message
            : "Status API did not answer in time";
        setState((previous) => ({
          payload: getDemoStatusPayload(),
          source: "fallback",
          pending: false,
          failure: message,
          lastLive: previous.lastLive,
        }));
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, tick]);

  useEffect(() => {
    if (mode !== "live") {
      return;
    }
    const interval = window.setInterval(refresh, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [mode, refresh]);

  const links = useMemo(
    () => buildLinks(mode === "demo" ? null : (state.lastLive?.services ?? null), mode === "demo"),
    [mode, state.lastLive],
  );

  return { ...state, refresh, links };
}

export const STATE_STAMP: Record<ServiceState, { word: string; detail: string }> = {
  online: { word: "Open", detail: "Answering normally" },
  degraded: { word: "Delayed", detail: "Answering slowly or with errors" },
  offline: { word: "Closed", detail: "Not answering" },
  demo: { word: "Demo", detail: "Synthetic status for the public showcase" },
};

export function formatLatency(latency: number | null): string {
  return latency === null ? "—" : `${latency} ms`;
}

export function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "--:--:--";
  }
  return date.toLocaleTimeString("en-GB", { hour12: false });
}
