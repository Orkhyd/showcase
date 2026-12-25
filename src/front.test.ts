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
import {
  CLASS_PROJECTS,
  NEW_PROJECT,
  addressOf,
  tagsOf,
  withTag,
} from "../web/src/components/previews/noodleProjects";
import {
  ALL_PAGES,
  LABS,
  greyContrast,
  noteName,
  squareWave,
} from "../web/src/components/previews/rubricLabs";
import { healthLine, serviceLine } from "../web/src/lib/health";
import { extendQuery, findProject, matchIn, shortestQuery } from "../web/src/lib/search";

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

  test("sans chiffre, une application montre les lettres qui la choisissent", () => {
    const beyond = TOWER_PROJECTS.filter(({ hotkey }) => hotkey === undefined);
    expect(beyond.map(({ id, name }) => shortestQuery(id, name))).toEqual(["n", "ru"]);
    for (const { id, name } of beyond) {
      expect(findProject(shortestQuery(id, name))).toBe(id);
    }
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

describe("aperçu de Noodle", () => {
  test("les étiquettes comptent et filtrent les projets", () => {
    const projects = [NEW_PROJECT, ...CLASS_PROJECTS];
    for (const { tag, count } of tagsOf(projects)) {
      expect(withTag(projects, tag)).toHaveLength(count);
    }
    expect(tagsOf(projects).map(({ tag }) => tag)).toEqual([
      "Tout",
      "cuisine",
      "jeu",
      "école",
      "nature",
    ]);
  });

  test("chaque projet a une adresse réservée aux exemples", () => {
    const addresses = [NEW_PROJECT, ...CLASS_PROJECTS].map(addressOf);
    expect(addresses).toEqual([
      "frigo.example",
      "serpent.example",
      "fiches.example",
      "planter.example",
      "meteo.example",
    ]);
  });
});

describe("aperçu de Rubric", () => {
  const read = (id: string, first: number, second: number) =>
    LABS.find((lab) => lab.id === id)?.read(first, second);

  test("les pages des cours font le total affiché dans le catalogue", () => {
    const rubric = TOWER_PROJECTS.find(({ id }) => id === "rubric");
    expect(rubric?.metrics.map(({ value }) => value)).toEqual([
      String(LABS.length),
      String(ALL_PAGES),
      "0",
    ]);
  });

  test("le contraste suit la formule WCAG et n'est jamais arrondi vers le haut", () => {
    expect(greyContrast(0, 100)).toBeCloseTo(21, 5);
    expect(greyContrast(40, 40)).toBe(1);
    expect(read("colour", 0, 100)).toStartWith("21.0 to 1.");
  });

  test("les intervalles sont nommés depuis la note choisie", () => {
    expect(noteName(14)).toBe("D");
    expect(read("music", 0, 7)).toStartWith("C to G. A perfect fifth");
    expect(read("music", 9, 3)).toStartWith("A to C. A minor third");
  });

  test("la série de Fourier dépasse au saut et tend vers un carré au milieu", () => {
    expect(squareWave(400, 0.25)).toBeCloseTo(1, 2);
    const peak = Math.max(...Array.from({ length: 2000 }, (_, at) => squareWave(24, at / 4000)));
    expect(peak).toBeGreaterThan(1.17);
    expect(peak).toBeLessThan(1.19);
  });

  test("le déterminant ne dépend pas du cisaillement", () => {
    expect(read("linear", 1.5, 0.5)).toBe(read("linear", 1.5, -1.2));
    expect(read("linear", 0, 1)).toContain("squashed flat");
    expect(read("linear", -1, 0)).toContain("turned over");
  });
});
