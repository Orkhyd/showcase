import { TOWER_PROJECTS } from "../../../shared/projects";
import type { ProjectId, ProjectItem } from "../../../shared/types";

export const PROJECTS: readonly ProjectItem[] = TOWER_PROJECTS;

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

export function paletteStyle(project: ProjectItem): Record<string, string> {
  return {
    "--p-accent": project.palette.accent,
    "--p-soft": project.palette.accentSoft,
    "--p-surface": project.palette.surface,
    "--p-ink": project.palette.ink,
  };
}

export function floodStyle(project: ProjectItem): Record<string, string> {
  return { "--flood": project.palette.flood, "--on-flood": project.palette.onFlood };
}
