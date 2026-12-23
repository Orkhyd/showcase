import { ArrowRight, Check, X } from "lucide-react";
import { useState } from "react";

interface Answer {
  text: string;
  why: string;
}

interface Question {
  topic: string;
  area: number;
  cell: number;
  text: string;
  right: number;
  answers: readonly Answer[];
}

type Memory = "new" | "weak" | "known" | "solid" | "due";

const QUESTIONS: readonly Question[] = [
  {
    topic: "Core architecture",
    area: 1,
    cell: 3,
    text: "One datacentre in your region loses power. What keeps your app running?",
    right: 1,
    answers: [
      {
        text: "A region pair",
        why: "A region pair covers a whole region going down, not one building.",
      },
      {
        text: "Availability zones",
        why: "Zones are separate datacentres in one region, each with its own power, cooling and network.",
      },
      {
        text: "An availability set",
        why: "A set spreads machines over racks inside one datacentre, so it goes dark with it.",
      },
    ],
  },
  {
    topic: "Compliance",
    area: 2,
    cell: 7,
    text: "Nobody should be able to create resources outside Europe. What enforces it?",
    right: 0,
    answers: [
      {
        text: "Azure Policy",
        why: "Policy checks what a resource looks like, including where it lives, and can refuse it.",
      },
      { text: "RBAC", why: "RBAC decides who may act, not what the result must look like." },
      {
        text: "Resource locks",
        why: "A lock only stops changes and deletion of something that already exists.",
      },
    ],
  },
  {
    topic: "Service types",
    area: 0,
    cell: 19,
    text: "You bring code and data. Azure looks after the servers and the system. What is this?",
    right: 1,
    answers: [
      { text: "IaaS", why: "With IaaS you still patch the operating system yourself." },
      {
        text: "PaaS",
        why: "The platform is run for you. You look after the app and its data.",
      },
      { text: "SaaS", why: "With SaaS the app itself is made for you." },
    ],
  },
];

const SURE = ["Guessing", "Fairly", "Certain"] as const;
const LETTERS = ["A", "B", "C"] as const;
const STAGES: readonly Memory[] = [
  "solid",
  "known",
  "solid",
  "due",
  "weak",
  "solid",
  "known",
  "new",
  "solid",
  "weak",
];
const AREAS = [
  { name: "Cloud concepts", cells: 21, shift: 0 },
  { name: "Architecture", cells: 48, shift: 3 },
  { name: "Governance", cells: 27, shift: 6 },
] as const;
const START: readonly (readonly Memory[])[] = AREAS.map(({ cells, shift }) =>
  Array.from(
    { length: cells },
    (_, at) => STAGES[(at * 7 + Math.floor(at / 3) + shift) % STAGES.length] ?? "new",
  ),
);

function comesBack(right: boolean, sure: number): string {
  if (!right) {
    return sure === 2
      ? "You were certain, so this one comes back in 10 minutes."
      : "Not this time. It comes back later today.";
  }
  return sure === 0
    ? "Right, but you were guessing. Back in 2 days."
    : `Right. Back in ${sure === 1 ? 9 : 16} days.`;
}

export function AzPreview() {
  const [turn, setTurn] = useState(0);
  const [sure, setSure] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [memory, setMemory] = useState(START);
  const [due, setDue] = useState(12);
  const question = QUESTIONS[turn % QUESTIONS.length] as Question;
  const answered = picked !== null;

  const answer = (at: number) => {
    const right = at === question.right;
    const stage: Memory = right ? (sure === 0 ? "known" : "solid") : "due";
    setPicked(at);
    setDue((value) => Math.max(0, value - 1));
    setMemory((areas) =>
      areas.map((cells, area) =>
        area === question.area
          ? cells.map((cell, index) => (index === question.cell ? stage : cell))
          : cells,
      ),
    );
  };

  const next = () => {
    setPicked(null);
    setTurn((value) => value + 1);
  };

  return (
    <div className="az">
      <p className="az-topic">
        <b>{question.topic}</b>
        <span>
          <b>{due}</b> due today
        </span>
      </p>
      <h3>{question.text}</h3>
      <fieldset className="az-sure" disabled={answered}>
        <legend>Before you answer, how sure are you?</legend>
        <div>
          {SURE.map((label, at) => (
            <label key={label}>
              <input
                type="radio"
                name="az-sure"
                className="sr-only"
                checked={at === sure}
                onChange={() => setSure(at)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="az-answers">
        {question.answers.map(({ text, why }, at) => {
          const right = at === question.right;
          const state = answered ? (right ? "right" : at === picked ? "wrong" : "other") : "open";
          return (
            <button
              key={text}
              type="button"
              data-state={state}
              disabled={answered}
              onClick={() => answer(at)}
            >
              <kbd>
                {state === "right" ? (
                  <Check size={14} aria-label="Right answer" />
                ) : state === "wrong" ? (
                  <X size={14} aria-label="Your answer" />
                ) : (
                  LETTERS[at]
                )}
              </kbd>
              <b>{text}</b>
              {answered ? <span>{why}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="az-after">
        <output>
          {answered
            ? comesBack(picked === question.right, sure)
            : "One tap answers. How sure you were decides when it comes back."}
        </output>
        {answered ? (
          <button type="button" onClick={next}>
            Next question <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="az-map">
        {AREAS.map(({ name, cells }, area) => {
          const stages = memory[area] ?? [];
          const solid = stages.filter((stage) => stage === "solid" || stage === "known").length;
          return (
            <section key={name} style={{ flexGrow: cells }}>
              <p>
                {name}{" "}
                <b>
                  {solid} of {cells} solid
                </b>
              </p>
              <div aria-hidden="true">
                {stages.map((stage, at) => (
                  <i
                    key={`${name}-${at + 1}`}
                    data-memory={stage}
                    data-here={area === question.area && at === question.cell}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
