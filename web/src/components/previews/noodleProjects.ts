export type SiteId = "snake" | "cards" | "garden" | "weather" | "fridge";

export interface ClassProject {
  id: SiteId;
  title: string;
  about: string;
  author: string;
  when: string;
  tag: string;
  tool: string;
  version: string;
  news: string;
}

export const EVERY_TAG = "Tout";

export const CLASS_PROJECTS: readonly ClassProject[] = [
  {
    id: "snake",
    title: "Serpent de nuit",
    about: "Mange, grandis, ne te mords pas.",
    author: "Zoé",
    when: "aujourd'hui",
    tag: "jeu",
    tool: "Claude Code",
    version: "2.0",
    news: "Un mode deux joueurs",
  },
  {
    id: "cards",
    title: "Fiches de révision",
    about: "Une carte, une question, et on recommence demain.",
    author: "Léa",
    when: "aujourd'hui",
    tag: "école",
    tool: "ChatGPT",
    version: "1.3",
    news: "Les fiches de chimie",
  },
  {
    id: "garden",
    title: "Que planter en mars ?",
    about: "Un potager qui change avec le mois.",
    author: "Tom",
    when: "hier",
    tag: "nature",
    tool: "Claude",
    version: "1.1",
    news: "Les semis sous abri",
  },
  {
    id: "weather",
    title: "Météo à vélo",
    about: "Faut-il prendre le vélo ce matin ?",
    author: "Malik",
    when: "20 décembre",
    tag: "nature",
    tool: "Cursor",
    version: "1.4",
    news: "Le vent de face",
  },
];

export const NEW_PROJECT: ClassProject = {
  id: "fridge",
  title: "Frigo vide, ventre plein",
  about: "Trois restes, une recette.",
  author: "Vous",
  when: "à l'instant",
  tag: "cuisine",
  tool: "Claude",
  version: "1.0",
  news: "Première version",
};

export function addressOf(project: ClassProject): string {
  const word = project.title.split(" ").find((part) => part.length > 3) ?? project.id;
  return `${word
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toLowerCase()}.example`;
}

export function tagsOf(projects: readonly ClassProject[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const { tag } of projects) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const tags = [...counts].map(([tag, count]) => ({ tag, count }));
  return [{ tag: EVERY_TAG, count: projects.length }, ...tags];
}

export function withTag(projects: readonly ClassProject[], tag: string): readonly ClassProject[] {
  return tag === EVERY_TAG ? projects : projects.filter((project) => project.tag === tag);
}
