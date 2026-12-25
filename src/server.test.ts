import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TOWER_PROJECTS, getDemoStatusPayload } from "../shared/projects";
import type { ProjectId, StatusPayload } from "../shared/types";
import { type FetchLike, parseUrlOverrides } from "./probes";
import { createApp } from "./server";

const TOTAL = TOWER_PROJECTS.length;
const SECRET = "top-secret-outside-root";

function perProject(build: (id: ProjectId, index: number) => string): Record<ProjectId, string> {
  return Object.fromEntries(
    TOWER_PROJECTS.map((project, index) => [project.id, build(project.id, index)]),
  ) as Record<ProjectId, string>;
}

const PROBES = perProject((_, index) => `http://203.0.113.${10 + index}/health`);
const LIVE = perProject((id) => `https://${id}.example.com`);
const LAN = perProject((id) => `http://${id}.lan.example.com`);
const DEMO = { limblight: "https://demo.example.com/limblight" };

const ENV = {
  TOWER_PROBE_URLS_JSON: JSON.stringify(PROBES),
  TOWER_LIVE_URLS_JSON: JSON.stringify(LIVE),
  TOWER_LAN_URLS_JSON: JSON.stringify(LAN),
  TOWER_DEMO_URLS_JSON: JSON.stringify(DEMO),
};

function without(record: Record<string, string>, id: ProjectId): string {
  const { [id]: _removed, ...rest } = record;
  return JSON.stringify(rest);
}

let sandbox = "";
let staticDir = "";

beforeAll(async () => {
  sandbox = await mkdtemp(join(tmpdir(), "tower-showcase-"));
  staticDir = join(sandbox, "public");
  await mkdir(join(staticDir, "assets"), { recursive: true });
  await writeFile(join(sandbox, "secret.txt"), SECRET);
  await writeFile(join(staticDir, "index.html"), "<!doctype html><title>Tower</title>");
  await writeFile(join(staticDir, "assets", "app.js"), "export const ok = true;");
});

afterAll(async () => {
  await rm(sandbox, { recursive: true, force: true });
});

type Behavior = "ok" | "redirect" | "notfound" | "error500" | "throw" | "hang";

function buildFetch(behaviors: Partial<Record<ProjectId, Behavior>> = {}) {
  const calls: string[] = [];
  const byUrl = new Map<string, ProjectId>();
  for (const [id, url] of Object.entries(PROBES)) {
    byUrl.set(url, id as ProjectId);
  }
  const fetchImpl: FetchLike = async (input) => {
    calls.push(input);
    const id = byUrl.get(input);
    const behavior = (id ? behaviors[id] : undefined) ?? "ok";
    if (behavior === "throw") {
      throw new Error("connect ECONNREFUSED");
    }
    if (behavior === "hang") {
      return new Promise<Response>(() => undefined);
    }
    if (behavior === "redirect") {
      return new Response(null, { status: 302, headers: { location: "/login" } });
    }
    if (behavior === "notfound") {
      return new Response("nope", { status: 404 });
    }
    if (behavior === "error500") {
      return new Response("boom", { status: 503 });
    }
    return new Response("ok", { status: 200 });
  };
  return { fetchImpl, calls };
}

async function getStatus(app: ReturnType<typeof createApp>, path = "/api/status") {
  const response = await app.request(path);
  return { response, payload: (await response.json()) as StatusPayload };
}

describe("GET /api/health", () => {
  test("reports live mode with host and uptime", async () => {
    let clock = 1_000_000;
    const app = createApp({ env: {}, staticDir, host: "tower-test", now: () => clock });
    clock += 5_400;
    const response = await app.request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      mode: "live",
      host: "tower-test",
      uptimeSec: 5,
    });
  });

  test("reports demo mode when DEMO_MODE=true", async () => {
    const app = createApp({ env: { DEMO_MODE: "true" }, staticDir });
    const body = (await (await app.request("/api/health")).json()) as { mode: string };
    expect(body.mode).toBe("demo");
  });
});

describe("GET /api/status", () => {
  test("returns the demo payload without probing", async () => {
    const { fetchImpl, calls } = buildFetch();
    const app = createApp({ env: { DEMO_MODE: "true" }, fetchImpl, staticDir });
    const { response, payload } = await getStatus(app);
    expect(response.status).toBe(200);
    expect(payload.mode).toBe("demo");
    expect(payload.totalCount).toBe(TOTAL);
    expect(Object.values(payload.services).every((service) => service.state === "demo")).toBe(true);
    expect(calls).toHaveLength(0);
  });

  test("the demo payload carries no live or LAN link", async () => {
    const { fetchImpl } = buildFetch();
    const app = createApp({ env: { ...ENV, DEMO_MODE: "true" }, fetchImpl, staticDir });
    const response = await app.request("/api/status");
    const raw = await response.text();
    const payload = JSON.parse(raw) as StatusPayload;
    for (const id of Object.keys(LIVE) as ProjectId[]) {
      expect(raw).not.toContain(LIVE[id]);
      expect(raw).not.toContain(LAN[id]);
      expect(raw).not.toContain(PROBES[id]);
      expect(payload.services[id].liveUrl).toBeUndefined();
      expect(payload.services[id].lanUrl).toBeUndefined();
    }
    expect(raw).not.toContain(DEMO.limblight);
    expect(payload.host).toBe("tower");
  });

  test("the first ten projects have consecutive hotkeys, the next ones have none", () => {
    const hotkeys = TOWER_PROJECTS.map((project) => project.hotkey);
    expect(hotkeys.slice(0, 10).join("")).toBe("1234567890");
    expect(hotkeys.slice(10)).toEqual([undefined, undefined]);
    expect(getDemoStatusPayload().totalCount).toBe(12);
  });

  test("getDemoStatusPayload only exposes public demo URLs", () => {
    const payload = getDemoStatusPayload();
    for (const project of TOWER_PROJECTS) {
      const service = payload.services[project.id];
      expect(service.liveUrl).toBeUndefined();
      expect(service.lanUrl).toBeUndefined();
      expect(service.demoUrl).toBe(project.demoUrl);
    }
  });

  test("maps online, degraded and offline states in live mode", async () => {
    const { fetchImpl } = buildFetch({
      limblight: "ok",
      "limb-rum": "notfound",
      "c-limb": "error500",
      "tone-coach": "throw",
      "records-recap": "redirect",
    });
    const app = createApp({ env: ENV, fetchImpl, staticDir, host: "tower-test" });
    const { response, payload } = await getStatus(app);
    expect(response.status).toBe(200);
    expect(payload.mode).toBe("live");
    expect(payload.host).toBe("tower-test");
    expect(payload.totalCount).toBe(TOTAL);
    expect(payload.onlineCount).toBe(TOTAL - 3);
    expect(payload.services.limblight.state).toBe("online");
    expect(payload.services.limblight.httpStatus).toBe(200);
    expect(typeof payload.services.limblight.latencyMs).toBe("number");
    expect(payload.services["records-recap"].state).toBe("online");
    expect(payload.services["records-recap"].httpStatus).toBe(302);
    expect(payload.services["limb-rum"].state).toBe("degraded");
    expect(payload.services["limb-rum"].httpStatus).toBe(404);
    expect(payload.services["c-limb"].state).toBe("offline");
    expect(payload.services["c-limb"].httpStatus).toBe(503);
    expect(payload.services["tone-coach"].state).toBe("offline");
    expect(payload.services["tone-coach"].httpStatus).toBeNull();
    expect(payload.services["tone-coach"].latencyMs).toBeNull();
  });

  test("marks a hanging service offline once the timeout elapses", async () => {
    const { fetchImpl } = buildFetch({ familly: "hang" });
    const app = createApp({ env: ENV, fetchImpl, staticDir, timeoutMs: 40 });
    const started = performance.now();
    const { payload } = await getStatus(app);
    expect(performance.now() - started).toBeLessThan(1000);
    expect(payload.services.familly.state).toBe("offline");
    expect(payload.services.familly.latencyMs).toBeNull();
    expect(payload.onlineCount).toBe(TOTAL - 1);
  });

  test("probes the verified internal endpoints", async () => {
    const { fetchImpl, calls } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    await getStatus(app);
    expect([...calls].sort()).toEqual(Object.values(PROBES).sort());
  });

  test("a project without a probe target is offline and never fetched", async () => {
    const { fetchImpl, calls } = buildFetch();
    const env = { ...ENV, TOWER_PROBE_URLS_JSON: without(PROBES, "familly") };
    const app = createApp({ env, fetchImpl, staticDir });
    const { payload } = await getStatus(app);
    expect(payload.services.familly.state).toBe("offline");
    expect(payload.services.familly.httpStatus).toBeNull();
    expect(payload.services.familly.latencyMs).toBeNull();
    expect(payload.onlineCount).toBe(TOTAL - 1);
    expect(calls).toHaveLength(TOTAL - 1);
    expect(calls).not.toContain(PROBES.familly);
  });

  test("without any environment every project is offline and nothing is fetched", async () => {
    const { fetchImpl, calls } = buildFetch();
    const app = createApp({ env: {}, fetchImpl, staticDir });
    const { payload } = await getStatus(app);
    expect(calls).toHaveLength(0);
    expect(payload.onlineCount).toBe(0);
    for (const service of Object.values(payload.services)) {
      expect(service.state).toBe("offline");
      expect(service.liveUrl).toBeUndefined();
      expect(service.lanUrl).toBeUndefined();
    }
  });
});

describe("status cache", () => {
  test("serves from cache until refresh=1 or the TTL expires", async () => {
    const { fetchImpl, calls } = buildFetch();
    let clock = 0;
    const app = createApp({
      env: ENV,
      fetchImpl,
      staticDir,
      cacheTtlMs: 10_000,
      now: () => clock,
    });
    await getStatus(app);
    expect(calls).toHaveLength(TOTAL);
    clock = 9_999;
    await getStatus(app);
    expect(calls).toHaveLength(TOTAL);
    await getStatus(app, "/api/status?refresh=1");
    expect(calls).toHaveLength(TOTAL * 2);
    clock = 19_998;
    await getStatus(app);
    expect(calls).toHaveLength(TOTAL * 2);
    clock = 19_999;
    await getStatus(app);
    expect(calls).toHaveLength(TOTAL * 3);
  });

  test("shares one probe round between concurrent requests", async () => {
    const { fetchImpl, calls } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    await Promise.all([app.request("/api/status"), app.request("/api/status")]);
    expect(calls).toHaveLength(TOTAL);
  });
});

describe("URL overrides", () => {
  test("TOWER_LIVE_URLS_JSON replaces public live URLs", async () => {
    const { fetchImpl } = buildFetch();
    const env = {
      ...ENV,
      TOWER_LIVE_URLS_JSON: JSON.stringify({
        ...LIVE,
        "tone-coach": "https://tone-coach.example.test",
        familly: "http://familly.example.com",
      }),
    };
    const app = createApp({ env, fetchImpl, staticDir });
    const { payload } = await getStatus(app);
    expect(payload.services["tone-coach"].liveUrl).toBe("https://tone-coach.example.test");
    expect(payload.services.familly.liveUrl).toBe("http://familly.example.com");
    expect(payload.services.limblight.liveUrl).toBe(LIVE.limblight);
  });

  test("live, LAN and demo links come from the environment", async () => {
    const { fetchImpl } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    const { payload } = await getStatus(app);
    for (const project of TOWER_PROJECTS) {
      const service = payload.services[project.id];
      expect(service.liveUrl).toBe(LIVE[project.id]);
      expect(service.lanUrl).toBe(LAN[project.id]);
    }
    expect(payload.services.limblight.demoUrl).toBe(DEMO.limblight);
    expect(payload.services["limb-rum"].demoUrl).toBe(
      TOWER_PROJECTS.find((project) => project.id === "limb-rum")?.demoUrl,
    );
  });

  test("demoUrl falls back to the public catalog value and can be overridden", async () => {
    const { fetchImpl } = buildFetch();
    const catalogDemo = TOWER_PROJECTS.find((project) => project.id === "az900-trainer")?.demoUrl;
    expect(catalogDemo).toBeDefined();
    const plain = createApp({ env: ENV, fetchImpl, staticDir });
    expect((await getStatus(plain)).payload.services["az900-trainer"].demoUrl).toBe(catalogDemo);
    const env = {
      ...ENV,
      TOWER_DEMO_URLS_JSON: JSON.stringify({ "az900-trainer": "https://demo.example.com/az" }),
    };
    const overridden = createApp({ env, fetchImpl, staticDir });
    expect((await getStatus(overridden)).payload.services["az900-trainer"].demoUrl).toBe(
      "https://demo.example.com/az",
    );
  });

  test("TOWER_PROBE_URLS_JSON redirects probes without leaking them", async () => {
    const { fetchImpl, calls } = buildFetch();
    const env = {
      ...ENV,
      TOWER_PROBE_URLS_JSON: JSON.stringify({ "tone-coach": "http://203.0.113.77/healthz" }),
    };
    const app = createApp({ env, fetchImpl, staticDir });
    const response = await app.request("/api/status");
    const raw = await response.text();
    expect(calls).toEqual(["http://203.0.113.77/healthz"]);
    expect(raw).not.toContain("203.0.113");
  });

  test("rejects invalid override URLs and unknown project keys", () => {
    const parsed = parseUrlOverrides(
      JSON.stringify({
        "tone-coach": "javascript:alert(1)",
        familly: "ftp://files.example.com/file",
        "limb-rum": "https://user:pass@limb.example.com",
        "c-limb": "not a url",
        limblight: 42,
        unknown: "https://evil.example.test",
        "az900-trainer": "https://trainer.example.test",
      }),
    );
    expect(parsed).toEqual({ "az900-trainer": "https://trainer.example.test" });
    expect(parseUrlOverrides("{broken")).toEqual({});
    expect(parseUrlOverrides('["https://a.test"]')).toEqual({});
    expect(parseUrlOverrides(undefined)).toEqual({});
    expect(parseUrlOverrides("")).toEqual({});
  });

  test("invalid overrides are ignored at runtime", async () => {
    const { fetchImpl, calls } = buildFetch();
    const env = {
      ...ENV,
      TOWER_PROBE_URLS_JSON: JSON.stringify({ ...PROBES, "tone-coach": "javascript:alert(1)" }),
      TOWER_LIVE_URLS_JSON: JSON.stringify({ ...LIVE, "tone-coach": "ftp://files.example.com" }),
    };
    const app = createApp({ env, fetchImpl, staticDir });
    const { payload } = await getStatus(app);
    expect(calls).toHaveLength(TOTAL - 1);
    expect(payload.services["tone-coach"].state).toBe("offline");
    expect(payload.services["tone-coach"].liveUrl).toBeUndefined();
    expect(payload.services.limblight.liveUrl).toBe(LIVE.limblight);
  });
});

describe("internal URL exposure", () => {
  test("never leaks probe URLs in the status payload", async () => {
    const { fetchImpl } = buildFetch({ "tone-coach": "throw", "limb-rum": "notfound" });
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    const raw = await (await app.request("/api/status")).text();
    for (const probeUrl of Object.values(PROBES)) {
      expect(raw).not.toContain(probeUrl);
    }
    expect(raw).not.toContain("203.0.113");
    const payload = JSON.parse(raw) as StatusPayload;
    for (const project of TOWER_PROJECTS) {
      expect(payload.services[project.id].liveUrl).toBe(LIVE[project.id]);
    }
  });
});

describe("private links stay at home", () => {
  const octets = (...parts: number[]) => parts.join(".");
  const status = async (url: string, headers: Record<string, string> = {}) => {
    const { fetchImpl } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    const response = await app.request(url, { headers });
    const body = await response.text();
    return { body, payload: JSON.parse(body) as StatusPayload };
  };

  test("a public host name gets no LAN link, even with refresh, and keeps the rest", async () => {
    for (const path of ["/api/status", "/api/status?refresh=1"]) {
      const { body, payload } = await status(`https://showcase.example.com${path}`);
      expect(body).not.toContain("lanUrl");
      expect(body).not.toContain(".lan.example.com");
      expect(payload.services.limblight.liveUrl).toBe(LIVE.limblight);
      expect(payload.services.limblight.demoUrl).toBe(DEMO.limblight);
    }
  });

  test("a tailnet or private live link is replaced by nothing in public, and kept at home", async () => {
    const tailnet = `https://${["homebox", "example", "ts", "net"].join(".")}:8444`;
    const { fetchImpl } = buildFetch();
    const live = { ...LIVE, "records-recap": tailnet, familly: `http://${octets(10, 0, 0, 5)}` };
    const env = { ...ENV, TOWER_LIVE_URLS_JSON: JSON.stringify(live) };
    const app = createApp({ env, fetchImpl, staticDir });
    const read = async (url: string) =>
      ((await (await app.request(url)).json()) as StatusPayload).services;
    const outside = await read("https://showcase.example.com/api/status");
    expect(outside["records-recap"].liveUrl).toBeUndefined();
    expect(outside["records-recap"].demoUrl).toBeDefined();
    expect(outside["records-recap"].state).toBe("online");
    expect(outside.familly.liveUrl).toBeUndefined();
    expect(outside.limblight.liveUrl).toBe(LIVE.limblight);
    const home = await read("http://homebox/api/status");
    expect(home["records-recap"].liveUrl).toBe(tailnet);
  });

  test("a proxied request gets none, whatever host it claims", async () => {
    for (const header of ["x-forwarded-for", "x-forwarded-host", "x-real-ip", "forwarded"]) {
      const { body } = await status("http://homebox/api/status", { [header]: "visitor" });
      expect(body).not.toContain("lanUrl");
    }
  });

  test("look-alike and public addresses get none", async () => {
    for (const host of ["10.example.com", "homebox.local.example.com", octets(8, 8, 8, 8)]) {
      const { body } = await status(`http://${host}/api/status`);
      expect(body).not.toContain("lanUrl");
    }
  });

  test("a direct request at home keeps them", async () => {
    for (const host of [
      "homebox",
      "homebox.local",
      octets(192, 168, 1, 20),
      octets(100, 90, 1, 2),
    ]) {
      const { payload } = await status(`http://${host}/api/status`);
      expect(payload.services.limblight.lanUrl).toBe(LAN.limblight);
    }
  });

  test("a public request does not strip the cached payload for the next one at home", async () => {
    const { fetchImpl } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    await app.request("https://showcase.example.com/api/status");
    const response = await app.request("http://homebox/api/status");
    expect(await response.text()).toContain("lanUrl");
  });
});

describe("routing", () => {
  test("unknown /api routes return a JSON 404", async () => {
    const app = createApp({ env: ENV, staticDir });
    for (const path of ["/api/unknown", "/api", "/api/status/extra"]) {
      const response = await app.request(path);
      expect(response.status).toBe(404);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(await response.json()).toEqual({ error: "Not found" });
    }
    const post = await app.request("/api/unknown", { method: "POST" });
    expect(post.status).toBe(404);
  });

  test("security headers are set on every kind of response", async () => {
    const { fetchImpl } = buildFetch();
    const app = createApp({ env: ENV, fetchImpl, staticDir });
    const paths = [
      "/api/health",
      "/api/status",
      "/api/unknown",
      "/",
      "/assets/app.js",
      "/missing.png",
      "/some/route",
    ];
    for (const path of paths) {
      const { headers } = await app.request(path);
      expect(headers.get("x-content-type-options")).toBe("nosniff");
      expect(headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(headers.get("x-frame-options")).toBe("DENY");
      expect(headers.get("permissions-policy")).toContain("camera=()");
    }
  });
});

describe("static files", () => {
  test("serves index.html, assets and the SPA fallback", async () => {
    const app = createApp({ env: ENV, staticDir });
    const index = await app.request("/");
    expect(index.status).toBe(200);
    expect(await index.text()).toContain("<title>Tower</title>");
    expect(index.headers.get("cache-control")).toBe("no-cache");

    const asset = await app.request("/assets/app.js");
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type")).toContain("javascript");
    expect(asset.headers.get("cache-control")).toContain("immutable");
    expect(await asset.text()).toContain("export const ok");

    const spa = await app.request("/projects/limblight");
    expect(spa.status).toBe(200);
    expect(await spa.text()).toContain("<title>Tower</title>");
  });

  test("returns 404 for missing files with an extension", async () => {
    const app = createApp({ env: ENV, staticDir });
    const response = await app.request("/assets/missing.js");
    expect(response.status).toBe(404);
  });

  test("blocks path traversal attempts", async () => {
    const app = createApp({ env: ENV, staticDir });
    const attempts = [
      "/..%2fsecret.txt",
      "/..%2f..%2fsecret.txt",
      "/assets/..%2f..%2fsecret.txt",
      "/%2e%2e%2fsecret.txt",
      "/..%5csecret.txt",
      "/%00",
      "/%zz",
      "/../secret.txt",
      "/assets/../../secret.txt",
    ];
    for (const path of attempts) {
      const response = await app.request(path);
      const body = await response.text();
      expect(body).not.toContain(SECRET);
      expect(response.status).not.toBe(500);
    }
    const encoded = await app.request("/..%2fsecret.txt");
    expect(encoded.status).toBe(404);
  });

  test("returns 404 when the static directory is empty", async () => {
    const empty = join(sandbox, "empty");
    await mkdir(empty, { recursive: true });
    const app = createApp({ env: ENV, staticDir: empty });
    expect((await app.request("/")).status).toBe(404);
  });
});
