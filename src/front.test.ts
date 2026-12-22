import { describe, expect, test } from "bun:test";
import { TOWER_PROJECTS, getDemoStatusPayload } from "../shared/projects";
import type { ProjectId, ServiceState, StatusPayload } from "../shared/types";
import {
  FIRST_DAY,
  HABITS,
  depthOf,
  isWhole,
  layerOf,
  nextDay,
  toggle,
} from "../web/src/components/previews/corporeHabits";
import { healthLine, serviceLine } from "../web/src/lib/health";
import { extendQuery, findProject, matchIn } from "../web/src/lib/search";

describe("recherche au clavier", () => {
  test("le début du nom passe avant le début d'un mot, puis avant le milieu", () => {
    expect(findProject("l")).toBe("limblight");
    expect(findProject("co")).toBe("corpore");
    expect(findProject("coa")).toBe("tone-coach");
    expect(findProject("studio")).toBe("rdlc-studio");
    expect(findProject("graffe")).toBe("paragraffe");
    expect(findProject("zz")).toBeUndefined();
  });

  test("les tirets et espaces du nom sont facultatifs", () => {
    expect(findProject("az900")).toBe("az900-trainer");
    expect(findProject("limb-r")).toBe("limb-rum");
    expect(findProject("limbr")).toBe("limb-rum");
    expect(matchIn("AZ-900 Trainer", "az900t")).toEqual({ start: 0, end: 8 });
  });

  test("une lettre sans suite possible recommence la recherche", () => {
    expect(extendQuery("", "p")).toBe("p");
    expect(extendQuery("lim", "f")).toBe("f");
  });

  test("un chiffre isolé reste un raccourci d'application", () => {
    expect(extendQuery("", "5")).toBeNull();
    expect(extendQuery("lim", "5")).toBeNull();
    expect(extendQuery("az", "9")).toBe("az9");
  });

  test("les touches de contrôle sont ignorées", () => {
    expect(extendQuery("lim", "Enter")).toBeNull();
    expect(extendQuery("", "Shift")).toBeNull();
  });
});

function services(states: Partial<Record<ProjectId, ServiceState>>): StatusPayload["services"] {
  const base = getDemoStatusPayload().services;
  return Object.fromEntries(
    Object.values(base).map((service) => [
      service.id,
      { ...service, state: states[service.id] ?? "online" },
    ]),
  ) as StatusPayload["services"];
}

describe("phrase d'état", () => {
  test("tout répond", () => {
    expect(healthLine(services({}))).toBe("Every app is up.");
  });

  test("nomme les applications en panne et celles en erreur", () => {
    expect(healthLine(services({ "c-limb": "offline", familly: "degraded" }))).toBe(
      "c-limb is down. Familly answers with an error.",
    );
    expect(healthLine(services({ "c-limb": "offline", "limb-rum": "offline" }))).toBe(
      "limb-rum and c-limb are down.",
    );
  });

  test("compte au lieu de nommer au-delà de trois", () => {
    expect(
      healthLine(
        services({
          "c-limb": "offline",
          "limb-rum": "offline",
          familly: "offline",
          paragraffe: "offline",
        }),
      ),
    ).toBe("4 apps are down.");
  });

  test("tout est arrêté", () => {
    const ids = Object.keys(getDemoStatusPayload().services) as ProjectId[];
    const all = Object.fromEntries(ids.map((id) => [id, "offline" as const]));
    expect(healthLine(services(all))).toBe("Every app is down.");
  });

  test("une application en erreur donne son code HTTP, pas une lenteur", () => {
    const [service] = Object.values(getDemoStatusPayload().services);
    if (!service) {
      throw new Error("catalogue vide");
    }
    const line = serviceLine({ ...service, state: "degraded", httpStatus: 429, latencyMs: 12 });
    expect(line).toStartWith("HTTP 429 error, 12 ms, checked at ");
    expect(serviceLine({ ...service, state: "offline" })).toStartWith("Not answering, checked at ");
  });
});

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("couleurs du catalogue", () => {
  test("le texte reste lisible (4,5:1) sur la couleur de chaque application", () => {
    for (const { id, palette } of TOWER_PROJECTS) {
      const [light = 0, dark = 0] = [luminance(palette.flood), luminance(palette.onFlood)].sort(
        (a, b) => b - a,
      );
      expect({ id, ok: (light + 0.05) / (dark + 0.05) >= 4.5 }).toEqual({ id, ok: true });
    }
  });
});

describe("aperçu de Corpore", () => {
  const habit = (id: string) => {
    const found = HABITS.find((entry) => entry.id === id);
    if (!found) {
      throw new Error(id);
    }
    return found;
  };

  test("muscle à 7 jours, os à 30", () => {
    expect([6, 7, 29, 30].map(layerOf)).toEqual(["skin", "muscle", "muscle", "bone"]);
    const read = toggle(FIRST_DAY, habit("read"));
    expect(read.news).toBe("Read has reached bone, after 30 days.");
    expect(depthOf(toggle(read, habit("read")), "read")).toBe(29);
  });

  test("un jour manqué en retire deux et l'os se fait tout seul", () => {
    const next = nextDay(FIRST_DAY);
    expect(depthOf(next, "read")).toBe(27);
    expect(depthOf(next, "piano")).toBe(1);
    expect(depthOf(next, "stretch")).toBe(13);
    expect(next.today).toEqual(["water", "bed"]);
    expect(next.news).toBe("A new day. 4 habits lost two days for being missed.");
  });

  test("la journée complète est reconnue", () => {
    const whole = HABITS.filter(({ id }) => !FIRST_DAY.today.includes(id)).reduce(
      toggle,
      FIRST_DAY,
    );
    expect(isWhole(whole)).toBe(true);
    expect(nextDay(whole).news).toBe("A new day. Nothing was missed, and bone does itself.");
  });
});
