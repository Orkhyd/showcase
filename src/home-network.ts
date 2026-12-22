import type { ServiceStatus, StatusPayload } from "../shared/types";

const PROXY_HEADERS = [
  "forwarded",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-real-ip",
  "cf-connecting-ip",
];

const HOME_HOST =
  /^(?:[a-z0-9-]+|[a-z0-9-]+\.local|(?:10|127|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.[\d.]+)$/i;

export function isFromHome(request: Request): boolean {
  if (PROXY_HEADERS.some((name) => request.headers.has(name))) {
    return false;
  }
  return HOME_HOST.test(new URL(request.url).hostname);
}

function isPrivate(url: string): boolean {
  const { hostname } = new URL(url);
  return HOME_HOST.test(hostname) || hostname.endsWith(".ts.net");
}

function publicService({ lanUrl: _lanUrl, liveUrl, demoUrl, ...service }: ServiceStatus) {
  return {
    ...service,
    ...(liveUrl && !isPrivate(liveUrl) ? { liveUrl } : {}),
    ...(demoUrl && !isPrivate(demoUrl) ? { demoUrl } : {}),
  };
}

export function withoutPrivateLinks(payload: StatusPayload): StatusPayload {
  const services = Object.fromEntries(
    Object.entries(payload.services).map(([id, service]) => [id, publicService(service)]),
  ) as StatusPayload["services"];
  return { ...payload, services };
}
