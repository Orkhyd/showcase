import { Brain, Eye } from "lucide-react";
import { useState } from "react";

interface Card {
  domain: string;
  question: string;
  answer: string;
  stability: number;
}

const CARDS: readonly Card[] = [
  {
    domain: "Concepts cloud",
    question: "Dans quel modèle de service gérez-vous vous-même le système d'exploitation des VM ?",
    answer: "IaaS. Azure gère le matériel physique, vous gérez l'OS, le runtime et les données.",
    stability: 4.2,
  },
  {
    domain: "Architecture Azure",
    question:
      "Combien de zones de disponibilité au minimum dans une région qui les prend en charge ?",
    answer:
      "Trois zones, physiquement séparées, chacune avec alimentation, refroidissement et réseau propres.",
    stability: 2.6,
  },
  {
    domain: "Gestion et gouvernance",
    question: "Quel service impose une règle comme « seules les VM de série B sont autorisées » ?",
    answer:
      "Azure Policy. Il évalue et bloque les ressources non conformes, contrairement à RBAC qui gère qui peut agir.",
    stability: 7.9,
  },
  {
    domain: "Architecture Azure",
    question: "Quel niveau d'accès Blob coûte le moins en stockage mais exige une réhydratation ?",
    answer: "Archive. La lecture demande une réhydratation qui peut prendre plusieurs heures.",
    stability: 1.4,
  },
];

const GRADES = [
  { id: "again", label: "Encore", factor: 0 },
  { id: "good", label: "Bien", factor: 2.4 },
  { id: "easy", label: "Facile", factor: 4.6 },
] as const;

function interval(stability: number, factor: number): string {
  if (factor === 0) {
    return "1 min";
  }
  const days = Math.max(1, Math.round(stability * factor * 0.6));
  return days >= 30 ? `${Math.round(days / 30)} mois` : `${days} j`;
}

export function AzPreview() {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [due, setDue] = useState(12);
  const [log, setLog] = useState<string | null>(null);
  const card = CARDS[index % CARDS.length] as Card;

  const grade = (label: string, factor: number) => {
    setLog(`${label} : prochaine révision dans ${interval(card.stability, factor)}`);
    setDue((value) => (factor === 0 ? value : Math.max(0, value - 1)));
    setRevealed(false);
    setIndex((value) => value + 1);
  };

  return (
    <div lang="fr">
      <div className="az-top">
        <span className="az-domain">
          <Brain size={14} aria-hidden="true" />
          {card.domain}
        </span>
        <span className="p-label">
          Carte {(index % CARDS.length) + 1} / {CARDS.length} · FSRS v6
        </span>
      </div>

      <div className="az-card">
        <p className="az-q">{card.question}</p>
        {revealed ? (
          <>
            <p className="az-a">{card.answer}</p>
            <fieldset className="az-grades" aria-label="Évaluer votre rappel">
              {GRADES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="az-grade"
                  onClick={() => grade(entry.label, entry.factor)}
                >
                  <b>{entry.label}</b>
                  <span>{interval(card.stability, entry.factor)}</span>
                </button>
              ))}
            </fieldset>
          </>
        ) : (
          <button
            type="button"
            className="p-btn justify-self-start"
            data-variant="accent"
            onClick={() => setRevealed(true)}
          >
            <Eye size={15} aria-hidden="true" />
            Afficher la réponse
          </button>
        )}
      </div>

      <p className="az-stats">
        <span>
          À réviser <b className="data">{due}</b>
        </span>
        <span>
          Stabilité <b className="data">{card.stability.toFixed(1)} j</b>
        </span>
        <span>
          Rétention cible <b className="data">90 %</b>
        </span>
      </p>
      <output className="p-live mt-2 block">
        {log ?? "Explication Gemini disponible après chaque carte dans l'app."}
      </output>
    </div>
  );
}
