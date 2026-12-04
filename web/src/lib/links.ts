import { TOWER_PROJECTS } from "../../../shared/projects";
import type { ProjectId, ProjectItem, ServiceStatus, StatusPayload } from "../../../shared/types";
import type { RoutePreference } from "./routes";

export interface ProjectLinks {
  live?: string;
  lan?: string;
  demo?: string;
  repo?: string;
}

export type LinkKind = "live" | "lan" | "demo" | "repo";

export interface LaunchTarget {
  url: string;
  kind: LinkKind;
}

export type LinkMap = Record<ProjectId, ProjectLinks>;

export function linksFor(
  project: ProjectItem,
  service: ServiceStatus | undefined,
  visitor: boolean,
): ProjectLinks {
  const links: ProjectLinks = {};
  const demo = visitor ? project.demoUrl : (service?.demoUrl ?? project.demoUrl);
  if (!visitor && service?.liveUrl) {
    links.live = service.liveUrl;
  }
  if (!visitor && service?.lanUrl) {
    links.lan = service.lanUrl;
  }
  if (demo) {
    links.demo = demo;
  }
  if (project.repoUrl) {
    links.repo = project.repoUrl;
  }
  return links;
}

export function buildLinks(services: StatusPayload["services"] | null, visitor: boolean): LinkMap {
  return Object.fromEntries(
    TOWER_PROJECTS.map((project) => [
      project.id,
      linksFor(project, services?.[project.id], visitor),
    ]),
  ) as LinkMap;
}

export function launchTarget(links: ProjectLinks, route: RoutePreference): LaunchTarget | null {
  const ordered: Array<[LinkKind, string | undefined]> =
    route === "lan"
      ? [
          ["lan", links.lan],
          ["live", links.live],
          ["demo", links.demo],
          ["repo", links.repo],
        ]
      : [
          ["live", links.live],
          ["lan", links.lan],
          ["demo", links.demo],
          ["repo", links.repo],
        ];
  for (const [kind, url] of ordered) {
    if (url) {
      return { url, kind };
    }
  }
  return null;
}

export function lanPort(links: ProjectLinks): string | null {
  if (!links.lan) {
    return null;
  }
  try {
    return new URL(links.lan).port || null;
  } catch {
    return null;
  }
}

export function openLabel(name: string, target: LaunchTarget | null): string {
  if (target === null) {
    return `${name} runs privately`;
  }
  if (target.kind === "demo") {
    return `Open ${name} demo`;
  }
  if (target.kind === "repo") {
    return `View ${name} source`;
  }
  return `Open ${name}`;
}
