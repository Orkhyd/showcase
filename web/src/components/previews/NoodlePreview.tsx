import { Bell, BellRing, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  CLASS_PROJECTS,
  type ClassProject,
  EVERY_TAG,
  NEW_PROJECT,
  type SiteId,
  addressOf,
  tagsOf,
  withTag,
} from "./noodleProjects";
import { Site } from "./noodleSites";

const PHOTO_MS = 1100;

type Visit = "none" | "opening" | "done";

export function NoodlePreview() {
  const [visit, setVisit] = useState<Visit>("none");
  const [tag, setTag] = useState(EVERY_TAG);
  const [selectedId, setSelectedId] = useState<SiteId>("snake");
  const [followed, setFollowed] = useState<readonly SiteId[]>([]);

  const projects = visit === "none" ? CLASS_PROJECTS : [NEW_PROJECT, ...CLASS_PROJECTS];
  const selected = projects.find(({ id }) => id === selectedId) ?? (projects[0] as ClassProject);
  const opening = visit === "opening" && selected.id === NEW_PROJECT.id;
  const following = followed.includes(selected.id);

  useEffect(() => {
    if (visit !== "opening") {
      return;
    }
    const timer = window.setTimeout(() => setVisit("done"), PHOTO_MS);
    return () => window.clearTimeout(timer);
  }, [visit]);

  const add = () => {
    setVisit("opening");
    setTag(EVERY_TAG);
    setSelectedId(NEW_PROJECT.id);
  };

  const filter = (next: string) => {
    setTag(next);
    const shown = withTag(projects, next);
    if (shown[0] && !shown.some(({ id }) => id === selectedId)) {
      setSelectedId(shown[0].id);
    }
  };

  const follow = () =>
    setFollowed((ids) =>
      following ? ids.filter((id) => id !== selected.id) : [...ids, selected.id],
    );

  return (
    <div className="nd" lang="fr">
      <div className="nd-side">
        <div className="nd-top">
          <img src="./icons/noodle.svg" alt="" width="34" height="34" />
          <b>Noodle</b>
          <button type="button" className="nd-main" onClick={add} disabled={visit !== "none"}>
            <Plus size={16} aria-hidden="true" />
            {visit === "none" ? "Ajouter un projet" : "Projet ajouté"}
          </button>
        </div>
        <fieldset className="nd-tags">
          <legend className="sr-only">Filtrer par étiquette</legend>
          {tagsOf(projects).map((entry) => (
            <button
              type="button"
              key={entry.tag}
              aria-pressed={entry.tag === tag}
              onClick={() => filter(entry.tag)}
            >
              {entry.tag} <span>{entry.count}</span>
            </button>
          ))}
        </fieldset>
        <ul className="nd-list">
          {withTag(projects, tag).map((project) => (
            <li key={project.id}>
              <button
                type="button"
                aria-pressed={project.id === selected.id}
                onClick={() => setSelectedId(project.id)}
              >
                <Site id={project.id} />
                <span>
                  <b>{project.title}</b>
                  <small>
                    {project.author}, {project.when}
                  </small>
                </span>
                <em>{project.tool}</em>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="nd-panel">
        <div className="nd-stage">
          <div className="nd-screen" key={selected.id} data-opening={opening}>
            <p>{addressOf(selected)}</p>
            <Site id={selected.id} />
          </div>
          <output className="nd-push" data-on={following || opening}>
            {opening ? (
              <b>Noodle ouvre le site et prend sa photo…</b>
            ) : following ? (
              <>
                <b>
                  {selected.title} {selected.version}
                </b>
                <span>{selected.news}</span>
              </>
            ) : null}
          </output>
        </div>
        <div className="nd-about">
          <div>
            <h3>{selected.title}</h3>
            <p>{selected.about}</p>
          </div>
          <button type="button" aria-pressed={following} onClick={follow}>
            {following ? (
              <BellRing size={16} aria-hidden="true" />
            ) : (
              <Bell size={16} aria-hidden="true" />
            )}
            {following ? "Suivi" : "Suivre"}
          </button>
        </div>
      </div>
    </div>
  );
}
