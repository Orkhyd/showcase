import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectId } from "../../../shared/types";
import { PROJECTS, projectByHotkey } from "./projects";
import { extendQuery, findProject } from "./search";

const FORGET_MS = 2200;

const ENTRY = "textarea, select, input:not([type=range], [type=checkbox], [type=radio])";

interface KeyOptions {
  selectedId: ProjectId;
  expanded: boolean;
  wide: boolean;
  reveal: (id: ProjectId) => void;
  open: (id: ProjectId) => void;
}

export function useKeys({ selectedId, expanded, wide, reveal, open }: KeyOptions): string {
  const [query, showQuery] = useState("");
  const typed = useRef("");

  const setQuery = useCallback((next: string) => {
    typed.current = next;
    showQuery(next);
  }, []);

  useEffect(() => {
    if (!query) {
      return;
    }
    const timer = window.setTimeout(() => setQuery(""), FORGET_MS);
    return () => window.clearTimeout(timer);
  }, [query, setQuery]);

  useEffect(() => {
    const go = (id: ProjectId) => {
      reveal(id);
      if (document.activeElement?.closest(".ix-row")) {
        document.querySelector<HTMLElement>(`[data-row="${id}"]`)?.focus();
      }
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.defaultPrevented || event.altKey || target?.closest(ENTRY)) {
        return;
      }
      const command = event.metaKey || event.ctrlKey;
      if (command ? event.key.toLowerCase() === "k" : event.key === "/") {
        event.preventDefault();
        setQuery("");
        return;
      }
      if (command) {
        return;
      }

      const inPreview = target?.closest(".window") != null;
      const longer = inPreview ? null : extendQuery(typed.current, event.key);
      const match = longer ? findProject(longer) : undefined;
      if (longer && match) {
        event.preventDefault();
        setQuery(longer);
        go(match);
        return;
      }

      const numbered = projectByHotkey(event.key);
      if (numbered) {
        event.preventDefault();
        setQuery("");
        if (numbered.id === selectedId && expanded) {
          open(numbered.id);
        } else {
          go(numbered.id);
        }
        return;
      }

      if (inPreview) {
        return;
      }

      if (event.key === "Enter") {
        const control = target?.closest("a, button");
        const onRow = control?.getAttribute("data-row") === selectedId;
        if ((!control || onRow) && (wide || typed.current)) {
          event.preventDefault();
          setQuery("");
          open(selectedId);
        }
      } else if (event.key === "Escape") {
        setQuery("");
      } else if (event.key === "Backspace" && typed.current) {
        event.preventDefault();
        setQuery(typed.current.slice(0, -1));
      } else if (wide && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = PROJECTS[PROJECTS.findIndex(({ id }) => id === selectedId) + step];
        event.preventDefault();
        if (next) {
          setQuery("");
          go(next.id);
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, expanded, wide, reveal, open, setQuery]);

  return query;
}
