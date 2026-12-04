import { Cake, EyeOff, Gift } from "lucide-react";
import { useState } from "react";

interface Member {
  name: string;
  color: string;
}

const MEMBERS: Record<string, Member> = {
  claire: { name: "Claire", color: "#ff8a5c" },
  hugo: { name: "Hugo", color: "#7cc4ff" },
  leo: { name: "Léo", color: "#ffd35c" },
  mamie: { name: "Mamie Jo", color: "#c9a7ff" },
};

interface CalendarEvent {
  day: number;
  title: string;
  who: keyof typeof MEMBERS;
  birthday?: boolean;
}

const EVENTS: readonly CalendarEvent[] = [
  { day: 3, title: "Mamie Jo turns 81", who: "mamie", birthday: true },
  { day: 6, title: "Saint-Nicolas lunch", who: "claire" },
  { day: 12, title: "Léo turns 9", who: "leo", birthday: true },
  { day: 12, title: "Party at 15:00, bring a cake", who: "claire" },
  { day: 19, title: "Tree decorating", who: "hugo" },
  { day: 24, title: "Réveillon at Claire's", who: "claire" },
  { day: 31, title: "New Year's Eve", who: "hugo" },
];

interface Wish {
  id: string;
  label: string;
  price: string;
  reservedBy: string | null;
}

const START_WISHES: readonly Wish[] = [
  { id: "lego", label: "Lego Technic tow truck", price: "≈ 60 €", reservedBy: "Hugo" },
  { id: "book", label: "Le Petit Prince, illustrated edition", price: "≈ 25 €", reservedBy: null },
  { id: "bino", label: "Night-vision binoculars", price: "≈ 45 €", reservedBy: null },
];

const DAYS = 31;
const LEADING_BLANKS = 1;
const DOW = ["M", "T", "W", "T", "F", "S", "S"];

export function FamillyPreview() {
  const [day, setDay] = useState(12);
  const [viewer, setViewer] = useState<"leo" | "claire">("claire");
  const [wishes, setWishes] = useState<Wish[]>([...START_WISHES]);
  const today = EVENTS.filter((event) => event.day === day);

  const toggle = (id: string) => {
    setWishes((list) =>
      list.map((wish) =>
        wish.id === id
          ? {
              ...wish,
              reservedBy: wish.reservedBy === "Claire" ? null : (wish.reservedBy ?? "Claire"),
            }
          : wish,
      ),
    );
  };

  return (
    <div className="fa-layout">
      <div>
        <div className="fa-month">
          <b>December 2026</b>
          <span className="p-label">Live ICS feed</span>
        </div>
        <div className="fa-grid">
          {DOW.map((label, index) => (
            <span key={`${label}-${index * 7}`} className="fa-dow" aria-hidden="true">
              {label}
            </span>
          ))}
          {Array.from({ length: LEADING_BLANKS }, (_, index) => (
            <span key={`blank-${index * 3}`} aria-hidden="true" />
          ))}
          {Array.from({ length: DAYS }, (_, index) => {
            const date = index + 1;
            const events = EVENTS.filter((event) => event.day === date);
            return (
              <button
                key={date}
                type="button"
                className="fa-day"
                aria-pressed={date === day}
                aria-label={`December ${date}${events.length ? `, ${events.length} event${events.length > 1 ? "s" : ""}` : ""}`}
                onClick={() => setDay(date)}
              >
                <span>{date}</span>
                <span className="fa-dots" aria-hidden="true">
                  {events.map((event) => (
                    <span
                      className="fa-dot"
                      key={event.title}
                      style={{ ["--dot" as string]: MEMBERS[event.who]?.color }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="fa-events" aria-live="polite" aria-label={`December ${day}`}>
          {today.length === 0 ? (
            <li className="p-muted">Nothing planned on December {day}.</li>
          ) : (
            today.map((event) => (
              <li key={event.title}>
                <span
                  className="fa-dot"
                  style={{ ["--dot" as string]: MEMBERS[event.who]?.color }}
                  aria-hidden="true"
                />
                {event.birthday ? <Cake size={14} aria-hidden="true" className="p-accent" /> : null}
                <span>{event.title}</span>
                <span className="p-muted ml-auto">{MEMBERS[event.who]?.name}</span>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="p-panel">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="p-label">
            <Gift size={13} aria-hidden="true" className="inline -mt-0.5 mr-1" />
            Léo's wishlist
          </p>
          <fieldset className="flex gap-1" aria-label="View the list as">
            <button
              type="button"
              className="p-btn"
              aria-pressed={viewer === "claire"}
              onClick={() => setViewer("claire")}
            >
              Claire
            </button>
            <button
              type="button"
              className="p-btn"
              aria-pressed={viewer === "leo"}
              onClick={() => setViewer("leo")}
            >
              Léo
            </button>
          </fieldset>
        </div>
        <ul className="fa-wish">
          {wishes.map((wish) => (
            <li key={wish.id} className="fa-item">
              <span>{wish.label}</span>
              {viewer === "leo" ? (
                <span className="p-muted text-xs">{wish.price}</span>
              ) : (
                <button
                  type="button"
                  className="p-btn"
                  aria-pressed={wish.reservedBy === "Claire"}
                  disabled={wish.reservedBy !== null && wish.reservedBy !== "Claire"}
                  onClick={() => toggle(wish.id)}
                >
                  {wish.reservedBy === "Claire"
                    ? "Reserved"
                    : wish.reservedBy
                      ? "Taken"
                      : "Reserve"}
                </button>
              )}
              <small>
                {viewer === "leo"
                  ? "Hidden from you: nobody's gift is spoiled."
                  : wish.reservedBy
                    ? `Reserved by ${wish.reservedBy}, Léo will never see it`
                    : "Nobody has this one yet"}
              </small>
            </li>
          ))}
        </ul>
        {viewer === "leo" ? (
          <p className="p-live">
            <EyeOff size={14} aria-hidden="true" className="inline -mt-0.5 mr-1.5" />
            Léo sees his list, never who reserved what.
          </p>
        ) : null}
      </div>
    </div>
  );
}
