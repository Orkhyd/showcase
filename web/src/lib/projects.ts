import { PROJECT_CATEGORIES, TOWER_PROJECTS } from "../../../shared/projects";
import type { ProjectId, ProjectItem } from "../../../shared/types";

export type CategoryId = (typeof PROJECT_CATEGORIES)[number]["id"];

export const PROJECTS: readonly ProjectItem[] = TOWER_PROJECTS;

export const CATEGORIES = PROJECT_CATEGORIES;

export function projectById(id: ProjectId): ProjectItem {
  const found = PROJECTS.find((project) => project.id === id);
  if (!found) {
    throw new Error(`Unknown project ${id}`);
  }
  return found;
}

export function projectByHotkey(key: string): ProjectItem | undefined {
  return PROJECTS.find((project) => project.hotkey === key);
}

export function iconUrl(id: ProjectId): string {
  return `${import.meta.env.BASE_URL}icons/${id}.svg`;
}

export function paletteStyle(project: ProjectItem): Record<string, string> {
  return {
    "--p-accent": project.palette.accent,
    "--p-soft": project.palette.accentSoft,
    "--p-surface": project.palette.surface,
    "--p-ink": project.palette.ink,
  };
}

export interface ProjectLink {
  from: ProjectId;
  to: ProjectId;
  relations: string[];
}

export function projectLinks(): ProjectLink[] {
  const links = new Map<string, ProjectLink>();
  for (const project of PROJECTS) {
    for (const connection of project.connectsTo) {
      const order = (id: ProjectId) => PROJECTS.findIndex((entry) => entry.id === id);
      const pair = [project.id, connection.target].sort((a, b) => order(a) - order(b)) as [
        ProjectId,
        ProjectId,
      ];
      const key = pair.join("|");
      const existing = links.get(key);
      const relation = `${project.name}: ${connection.relation}`;
      if (existing) {
        existing.relations.push(relation);
      } else {
        links.set(key, { from: pair[0], to: pair[1], relations: [relation] });
      }
    }
  }
  return [...links.values()];
}
