import { stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { Hono } from "hono";
import { getDemoStatusPayload } from "../shared/projects";
import { isFromHome, withoutPrivateLinks } from "./home-network";
import { type FetchLike, type ProbeService, createProbeService } from "./probes";

export interface AppOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: FetchLike;
  staticDir?: string;
  demoMode?: boolean;
  timeoutMs?: number;
  cacheTtlMs?: number;
  host?: string;
  now?: () => number;
  probeService?: ProbeService;
}

export const DEFAULT_PORT = 8080;
export const DEFAULT_BIND_HOST = "0.0.0.0";

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

function resolveStaticPath(root: string, pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0") || decoded.includes("\\")) {
    return null;
  }
  const target = resolve(root, `.${decoded.startsWith("/") ? decoded : `/${decoded}`}`);
  if (target !== root && !target.startsWith(root + sep)) {
    return null;
  }
  return target;
}

function staticResponse(path: string, relative: string): Response {
  const file = Bun.file(path);
  const cacheControl = relative.startsWith("/assets/")
    ? "public, max-age=31536000, immutable"
    : "no-cache";
  return new Response(file, {
    headers: { "content-type": file.type, "cache-control": cacheControl },
  });
}

export function createApp(options: AppOptions = {}): Hono {
  const env = options.env ?? process.env;
  const demoMode = options.demoMode ?? env.DEMO_MODE === "true";
  const host = options.host ?? env.TOWER_HOST ?? "tower";
  const now = options.now ?? Date.now;
  const startedAt = now();
  const staticRoot = resolve(options.staticDir ?? env.STATIC_DIR ?? "web/dist");
  const probes =
    options.probeService ??
    createProbeService({
      env,
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs,
      cacheTtlMs: options.cacheTtlMs,
      host,
      now,
    });

  const app = new Hono();

  app.use("*", async (c, next) => {
    await next();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      c.res.headers.set(name, value);
    }
  });

  app.get("/api/health", (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({
      ok: true,
      mode: demoMode ? "demo" : "live",
      host,
      uptimeSec: Math.max(0, Math.floor((now() - startedAt) / 1000)),
    });
  });

  app.get("/api/status", async (c) => {
    c.header("Cache-Control", "no-store");
    if (demoMode) {
      return c.json(getDemoStatusPayload());
    }
    const payload = await probes.getStatus({ refresh: c.req.query("refresh") === "1" });
    return c.json(isFromHome(c.req.raw) ? payload : withoutPrivateLinks(payload));
  });

  app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));

  app.get("*", async (c) => {
    const pathname = new URL(c.req.url).pathname;
    const target = resolveStaticPath(staticRoot, pathname);
    if (target === null) {
      return c.text("Not found", 404);
    }
    if (target !== staticRoot && (await isFile(target))) {
      return staticResponse(target, pathname);
    }
    if (extname(pathname) !== "") {
      return c.text("Not found", 404);
    }
    const index = resolve(staticRoot, "index.html");
    if (await isFile(index)) {
      return staticResponse(index, "/index.html");
    }
    return c.text("Not found", 404);
  });

  app.notFound((c) =>
    c.req.path.startsWith("/api/") ? c.json({ error: "Not found" }, 404) : c.text("Not found", 404),
  );

  app.onError((_error, c) => c.json({ error: "Internal server error" }, 500));

  return app;
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  const hostname = process.env.HOST ?? DEFAULT_BIND_HOST;
  const app = createApp();
  const server = Bun.serve({ port, hostname, fetch: app.fetch });
  console.log(`tower-showcase listening on http://${server.hostname}:${server.port}`);
}
