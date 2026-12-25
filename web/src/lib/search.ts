import type { ProjectId } from "../../../shared/types";
import { PROJECTS } from "./projects";

export interface MatchRange {
  start: number;
  end: number;
}

export function matchIn(name: string, query: string): MatchRange | null {
  const letters = [...query.replace(/[ -]/g, "")];
  if (letters.length === 0) {
    return null;
  }
  const found = new RegExp(letters.join("[ -]?"), "i").exec(name);
  return found ? { start: found.index, end: found.index + found[0].length } : null;
}

function rank(name: string, query: string): number {
  const match = matchIn(name, query);
  if (!match) {
    return Number.POSITIVE_INFINITY;
  }
  if (match.start === 0) {
    return 0;
  }
  return /[ -]/.test(name.charAt(match.start - 1)) ? 1 : 2;
}

export function findProject(query: string): ProjectId | undefined {
  const ranked = PROJECTS.map(({ id, name }) => ({ id, rank: rank(name, query) }))
    .filter((entry) => Number.isFinite(entry.rank))
    .sort((a, b) => a.rank - b.rank);
  return ranked[0]?.id;
}

export function shortestQuery(id: ProjectId, name: string): string {
  const letters = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (let length = 1; length < letters.length; length++) {
    if (findProject(letters.slice(0, length)) === id) {
      return letters.slice(0, length);
    }
  }
  return letters;
}

export function extendQuery(typed: string, key: string): string | null {
  const char = key.toLowerCase();
  if (typed && /^[a-z0-9 -]$/.test(char) && findProject(typed + char)) {
    return typed + char;
  }
  return /^[a-z]$/.test(char) && findProject(char) ? char : null;
}
