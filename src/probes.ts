import { TOWER_PROJECTS } from "../shared/projects";
import type {
  ProjectId,
  ProjectItem,
  ServiceState,
  ServiceStatus,
  StatusPayload,
} from "../shared/types";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type UrlOverrides = Partial<Record<ProjectId, string>>;

export interface ProbeServiceOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  cacheTtlMs?: number;
  host?: string;
  now?: () => number;
}

export interface ProbeService {
  getStatus(options?: { refresh?: boolean }): Promise<StatusPayload>;
}

export const DEFAULT_TIMEOUT_MS = 2500;
export const DEFAULT_CACHE_TTL_MS = 10_000;
export const DEFAULT_HOST = "tower";

const KNOWN_IDS: ReadonlySet<string> = new Set(TOWER_PROJECTS.map((project) => project.id));

function isProjectId(value: string): value is ProjectId {
  return KNOWN_IDS.has(value);
}

function normalizeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    if (url.username !== "" || url.password !== "") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

export function parseUrlOverrides(raw: string | undefined): UrlOverrides {
  const result: UrlOverrides = {};
  if (raw === undefined || raw.trim() === "") {
    return result;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return result;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return result;
  }
  for (const [key, value] of Object.entries(parsed)) {
    if (!isProjectId(key)) {
      continue;
    }
    const url = normalizeHttpUrl(value);
    if (url !== null) {
      result[key] = url;
    }
  }
  return result;
}

export function classifyStatus(httpStatus: number): ServiceState {
  if (httpStatus >= 200 && httpStatus < 400) {
    return "online";
  }
  if (httpStatus >= 400 && httpStatus < 500) {
    return "degraded";
  }
  return "offline";
}

type ServiceLinks = Pick<ServiceStatus, "liveUrl" | "lanUrl" | "demoUrl">;

function offlineStatus(id: ProjectId, links: ServiceLinks): ServiceStatus {
  return {
    id,
    state: "offline",
    latencyMs: null,
    httpStatus: null,
    checkedAt: new Date().toISOString(),
    ...links,
  };
}

async function probeOne(
  id: ProjectId,
  probeUrl: string | undefined,
  links: ServiceLinks,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<ServiceStatus> {
  if (probeUrl === undefined) {
    return offlineStatus(id, links);
  }
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("probe timeout"));
    }, timeoutMs);
  });
  const startedAt = performance.now();
  try {
    const response = await Promise.race([
      fetchImpl(probeUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { accept: "*/*", "user-agent": "tower-showcase-probe" },
      }),
      timeout,
    ]);
    const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
    response.body?.cancel().catch(() => undefined);
    return {
      id,
      state: classifyStatus(response.status),
      latencyMs,
      httpStatus: response.status,
      checkedAt: new Date().toISOString(),
      ...links,
    };
  } catch {
    return offlineStatus(id, links);
  } finally {
    clearTimeout(timer);
  }
}

export function createProbeService(options: ProbeServiceOptions = {}): ProbeService {
  const env = options.env ?? process.env;
  const fetchImpl: FetchLike = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const host = options.host ?? env.TOWER_HOST ?? DEFAULT_HOST;
  const now = options.now ?? Date.now;

  const probeOverrides = parseUrlOverrides(env.TOWER_PROBE_URLS_JSON);
  const liveOverrides = parseUrlOverrides(env.TOWER_LIVE_URLS_JSON);
  const lanOverrides = parseUrlOverrides(env.TOWER_LAN_URLS_JSON);
  const demoOverrides = parseUrlOverrides(env.TOWER_DEMO_URLS_JSON);

  function linksFor(project: ProjectItem): ServiceLinks {
    const liveUrl = liveOverrides[project.id];
    const lanUrl = lanOverrides[project.id];
    const demoUrl = demoOverrides[project.id] ?? project.demoUrl;
    return {
      ...(liveUrl === undefined ? {} : { liveUrl }),
      ...(lanUrl === undefined ? {} : { lanUrl }),
      ...(demoUrl === undefined ? {} : { demoUrl }),
    };
  }

  let cached: { payload: StatusPayload; storedAt: number } | null = null;
  let inflight: Promise<StatusPayload> | null = null;

  async function collect(): Promise<StatusPayload> {
    const statuses = await Promise.all(
      TOWER_PROJECTS.map((project) =>
        probeOne(project.id, probeOverrides[project.id], linksFor(project), fetchImpl, timeoutMs),
      ),
    );
    const services = Object.fromEntries(statuses.map((status) => [status.id, status])) as Record<
      ProjectId,
      ServiceStatus
    >;
    return {
      mode: "live",
      host,
      checkedAt: new Date().toISOString(),
      onlineCount: statuses.filter((status) => status.state === "online").length,
      totalCount: statuses.length,
      services,
    };
  }

  return {
    async getStatus({ refresh = false } = {}) {
      if (!refresh && cached !== null && now() - cached.storedAt < cacheTtlMs) {
        return cached.payload;
      }
      if (!refresh && inflight !== null) {
        return inflight;
      }
      const run = collect().then((payload) => {
        cached = { payload, storedAt: now() };
        return payload;
      });
      inflight = run;
      try {
        return await run;
      } finally {
        if (inflight === run) {
          inflight = null;
        }
      }
    },
  };
}
