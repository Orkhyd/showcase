import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eye,
  FileDiff,
  PencilRuler,
  RotateCcw,
  Sparkles,
  SquareFunction,
  Table2,
  Type,
} from "lucide-react";
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./timecode";

type ItemId = "company" | "docno" | "billto" | "lines" | "total";
type Align = "left" | "center" | "right";
type View = "design" | "preview" | "compare";

interface Look {
  bold: boolean;
  align: Align;
  fill: boolean;
  x: number;
  y: number;
}

interface Item {
  id: ItemId;
  name: string;
  kind: "Textbox" | "Tablix";
  w: number;
  h: number;
  size: "lg" | "md" | "sm";
  pt: number;
  expression: string;
  value: string;
  target: Look;
}

interface Fix {
  id: ItemId;
  name: string;
  prop: string;
  to: string;
  patch: Partial<Look>;
}

type Looks = Record<ItemId, Look>;

const PAGE = { width: 210, height: 116 };
const BEST = 99.1;
const STEP_MS = 560;
const RENDER_MS = 360;

const LINES = [
  { no: "1896-S", description: "ATHENS Desk", qty: "2", price: "1,000.80", amount: "2,001.60" },
  {
    no: "1900-S",
    description: "PARIS Guest Chair, black",
    qty: "4",
    price: "192.80",
    amount: "771.20",
  },
  { no: "1928-S", description: "AMSTERDAM Lamp", qty: "6", price: "54.90", amount: "329.40" },
] as const;

const COLUMNS = [
  { head: "Description", field: "=Fields!Description.Value", key: "description" },
  { head: "Qty", field: "=Fields!Quantity.Value", key: "qty" },
  { head: "Unit price", field: "=Fields!UnitPrice.Value", key: "price" },
  { head: "Amount", field: "=Fields!LineAmount.Value", key: "amount" },
] as const;

const ITEMS: readonly Item[] = [
  {
    id: "company",
    name: "CompanyName",
    kind: "Textbox",
    w: 110,
    h: 10,
    size: "lg",
    pt: 12,
    expression: "=Fields!CompanyName.Value",
    value: "CRONUS International Ltd.",
    target: { bold: true, align: "left", fill: false, x: 14, y: 12 },
  },
  {
    id: "docno",
    name: "DocumentNo",
    kind: "Textbox",
    w: 70,
    h: 10,
    size: "md",
    pt: 9,
    expression: '="No. " & Fields!No_.Value',
    value: "No. INV-2026-10482",
    target: { bold: false, align: "right", fill: false, x: 126, y: 12 },
  },
  {
    id: "billto",
    name: "BillToName",
    kind: "Textbox",
    w: 110,
    h: 8,
    size: "sm",
    pt: 8,
    expression: "=Fields!BillToName.Value",
    value: "Nordic Design Studio ApS",
    target: { bold: false, align: "left", fill: false, x: 14, y: 26 },
  },
  {
    id: "lines",
    name: "SalesLines",
    kind: "Tablix",
    w: 182,
    h: 44,
    size: "sm",
    pt: 8,
    expression: "=Fields!LineAmount.Value",
    value: "3 rows · SalesLine",
    target: { bold: false, align: "left", fill: true, x: 14, y: 42 },
  },
  {
    id: "total",
    name: "TotalAmount",
    kind: "Textbox",
    w: 84,
    h: 10,
    size: "md",
    pt: 9,
    expression: '="Total EUR " & FormatNumber(Sum(Fields!LineAmount.Value), 2)',
    value: "Total EUR 3,102.20",
    target: { bold: true, align: "right", fill: false, x: 112, y: 92 },
  },
];

const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item])) as Record<ItemId, Item>;

function initialLooks(): Looks {
  const looks = Object.fromEntries(ITEMS.map((item) => [item.id, { ...item.target }])) as Looks;
  looks.total = { ...looks.total, bold: false, align: "left" };
  looks.lines = { ...looks.lines, fill: false };
  return looks;
}

const VIEWS: readonly { id: View; label: string; icon: typeof Eye }[] = [
  { id: "design", label: "Design", icon: PencilRuler },
  { id: "preview", label: "Preview", icon: Eye },
  { id: "compare", label: "Compare", icon: FileDiff },
];

const ALIGNS: readonly { id: Align; label: string; icon: typeof AlignLeft }[] = [
  { id: "left", label: "Left", icon: AlignLeft },
  { id: "center", label: "Centre", icon: AlignCenter },
  { id: "right", label: "Right", icon: AlignRight },
];

const TOKEN =
  /("[^"]*")|((?:Fields|Globals|Parameters)![A-Za-z_]+(?:\.Value)?)|([A-Za-z]+)(?=\()|(\d+(?:\.\d+)?)/g;

function tokens(source: string): { at: number; text: string; kind: string }[] {
  const out: { at: number; text: string; kind: string }[] = [];
  let last = 0;
  for (const match of source.matchAll(TOKEN)) {
    const at = match.index ?? 0;
    if (at > last) {
      out.push({ at: last, text: source.slice(last, at), kind: "plain" });
    }
    const kind = match[1] ? "str" : match[2] ? "field" : match[3] ? "func" : "num";
    out.push({ at, text: match[0], kind });
    last = at + match[0].length;
  }
  if (last < source.length) {
    out.push({ at: last, text: source.slice(last), kind: "plain" });
  }
  return out;
}

function Expr({ source }: { source: string }) {
  return (
    <>
      {tokens(source).map((token) => (
        <span key={token.at} data-tok={token.kind}>
          {token.text}
        </span>
      ))}
    </>
  );
}

function cm(mm: number): string {
  return `${(mm / 10).toFixed(2)} cm`;
}

function fixesFor(looks: Looks): Fix[] {
  return ITEMS.flatMap((item) => {
    const look = looks[item.id];
    const goal = item.target;
    const out: Fix[] = [];
    const base = { id: item.id, name: item.name };
    if (look.x !== goal.x || look.y !== goal.y) {
      out.push({
        ...base,
        prop: "Position",
        to: `${cm(goal.x)}, ${cm(goal.y)}`,
        patch: { x: goal.x, y: goal.y },
      });
    }
    if (item.kind === "Tablix") {
      if (look.fill !== goal.fill) {
        out.push({
          ...base,
          prop: "Header.BackgroundColor",
          to: goal.fill ? "#EEF1F5" : "No Color",
          patch: { fill: goal.fill },
        });
      }
      return out;
    }
    if (look.bold !== goal.bold) {
      out.push({
        ...base,
        prop: "FontWeight",
        to: goal.bold ? "Bold" : "Normal",
        patch: { bold: goal.bold },
      });
    }
    if (look.align !== goal.align) {
      const label = ALIGNS.find((entry) => entry.id === goal.align)?.label ?? goal.align;
      out.push({ ...base, prop: "TextAlign", to: label, patch: { align: goal.align } });
    }
    return out;
  });
}

function scoreOf(count: number): string {
  return Math.max(60, BEST - count * 2.6).toFixed(1);
}

function boxStyle(look: Look, item: Item): CSSProperties {
  return {
    left: `${(look.x / PAGE.width) * 100}%`,
    top: `${(look.y / PAGE.height) * 100}%`,
    width: `${(item.w / PAGE.width) * 100}%`,
    height: `${(item.h / PAGE.height) * 100}%`,
  };
}

const CM_TICKS = Array.from({ length: 21 }, (_, index) => index);

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

const NUDGE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function RdlcStudioPreview() {
  const [view, setView] = useState<View>("design");
  const [looks, setLooks] = useState<Looks>(initialLooks);
  const [selected, setSelected] = useState<ItemId>("total");
  const [exprs, setExprs] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const nudgeTimer = useRef<number | undefined>(undefined);
  const renderTimer = useRef<number | undefined>(undefined);
  const viewRef = useRef<View>("design");

  const fixes = fixesFor(looks);
  const score = scoreOf(fixes.length);
  const matched = fixes.length === 0;
  const item = ITEM_BY_ID[selected];
  const look = looks[selected];
  const pending = fixes.filter((fix) => fix.id === selected);
  const diffIds = new Set(fixes.map((fix) => fix.id));
  const showExprs = exprs && view === "design";

  useEffect(
    () => () => {
      for (const timer of timers.current) {
        window.clearTimeout(timer);
      }
      window.clearTimeout(nudgeTimer.current);
      window.clearTimeout(renderTimer.current);
    },
    [],
  );

  const rerender = (next: View) => {
    window.clearTimeout(renderTimer.current);
    if (next === "design" || prefersReducedMotion()) {
      setRendering(false);
      return;
    }
    setRendering(true);
    renderTimer.current = window.setTimeout(() => setRendering(false), RENDER_MS);
  };

  const changeView = (next: View) => {
    viewRef.current = next;
    setView(next);
    rerender(next);
  };

  const patch = (id: ItemId, change: Partial<Look>) => {
    setLooks((prev) => ({ ...prev, [id]: { ...prev[id], ...change } }));
    rerender(viewRef.current);
  };

  const nudge = (event: KeyboardEvent<HTMLButtonElement>, id: ItemId) => {
    const step = NUDGE[event.key];
    if (!step || view !== "design" || busy) {
      return;
    }
    event.preventDefault();
    const size = event.shiftKey ? 5 : 1;
    const box = ITEM_BY_ID[id];
    setSelected(id);
    setLooks((prev) => {
      const current = prev[id];
      const x = Math.min(PAGE.width - box.w, Math.max(0, current.x + step[0] * size));
      const y = Math.min(PAGE.height - box.h, Math.max(0, current.y + step[1] * size));
      return { ...prev, [id]: { ...current, x, y } };
    });
    setNudging(true);
    window.clearTimeout(nudgeTimer.current);
    nudgeTimer.current = window.setTimeout(() => setNudging(false), 900);
  };

  const runAgent = () => {
    if (matched || busy) {
      return;
    }
    const steps: { text: string; fix?: Fix }[] = [
      { text: `compare SalesInvoice.rdlc target.pdf → ${score}%` },
      ...fixes.map((fix) => ({ text: `edit ${fix.name} ${fix.prop}=${fix.to}`, fix })),
      { text: `render · compare → ${BEST}% match` },
    ];
    changeView("compare");
    if (prefersReducedMotion()) {
      for (const step of steps) {
        if (step.fix) {
          patch(step.fix.id, step.fix.patch);
        }
      }
      setLog(steps.slice(-3).map((step) => step.text));
      return;
    }
    setBusy(true);
    setLog([]);
    steps.forEach((step, index) => {
      const timer = window.setTimeout(() => {
        if (step.fix) {
          const { id, patch: change } = step.fix;
          setSelected(id);
          patch(id, change);
        }
        setLog((prev) => [...prev, step.text].slice(-3));
        if (index === steps.length - 1) {
          setBusy(false);
        }
      }, index * STEP_MS);
      timers.current.push(timer);
    });
  };

  const reset = () => {
    for (const timer of timers.current) {
      window.clearTimeout(timer);
    }
    timers.current = [];
    setBusy(false);
    setLooks(initialLooks());
    setLog([]);
    setSelected("total");
    changeView("design");
  };

  const cellText = (column: (typeof COLUMNS)[number], line: (typeof LINES)[number]) =>
    showExprs ? column.field : line[column.key];

  return (
    <div className="rd">
      <div className="rd-app">
        <div className="rd-toolbar">
          <span className="rd-file data">SalesInvoice.rdlc</span>
          <fieldset className="rd-views" aria-label="View">
            {VIEWS.map((entry) => {
              const Icon = entry.icon;
              return (
                <label key={entry.id} className="rd-view">
                  <input
                    type="radio"
                    name="rd-view"
                    value={entry.id}
                    checked={view === entry.id}
                    disabled={busy}
                    onChange={() => changeView(entry.id)}
                  />
                  <Icon size={14} aria-hidden="true" />
                  <span>{entry.label}</span>
                </label>
              );
            })}
          </fieldset>
          <button
            type="button"
            className="rd-tool"
            aria-pressed={showExprs}
            disabled={view !== "design"}
            onClick={() => setExprs(!exprs)}
            title="Show expressions instead of sample values"
          >
            <SquareFunction size={14} aria-hidden="true" />
            <span>Expressions</span>
          </button>
          <output className="rd-match" data-matched={matched} aria-live="polite">
            {score}% {matched ? "MATCH" : "match"}
          </output>
        </div>

        <div className="rd-body">
          <div className="rd-canvas" data-view={view}>
            {view === "design" ? (
              <div className="rd-ruler" aria-hidden="true">
                {CM_TICKS.map((tick) => (
                  <i
                    key={`tick-${tick}`}
                    data-major={tick % 5 === 0}
                    style={{ left: `${(tick * 10 * 100) / PAGE.width}%` }}
                  />
                ))}
                {[0, 5, 10, 15, 20].map((mark) => (
                  <span key={mark} style={{ left: `${(mark * 10 * 100) / PAGE.width}%` }}>
                    {mark}
                  </span>
                ))}
              </div>
            ) : (
              <div className="rd-pane-bar">
                <span className="rd-dot" data-busy={rendering} aria-hidden="true" />
                <span aria-live="polite">
                  {rendering
                    ? "Rendering…"
                    : view === "compare"
                      ? "Render vs target.pdf"
                      : "1 page, 0.4 s"}
                </span>
                <span className="rd-engine">ReportViewerCore</span>
              </div>
            )}
            <div className="rd-page" data-view={view} data-rendering={rendering}>
              {view === "design" ? (
                <span className="rd-band" aria-hidden="true">
                  Body
                </span>
              ) : null}
              {view === "compare"
                ? ITEMS.filter((entry) => {
                    const current = looks[entry.id];
                    return current.x !== entry.target.x || current.y !== entry.target.y;
                  }).map((entry) => (
                    <span
                      key={`ghost-${entry.id}`}
                      className="rd-ghost"
                      style={boxStyle(entry.target, entry)}
                      aria-hidden="true"
                    />
                  ))
                : null}
              {ITEMS.map((entry) => {
                const current = looks[entry.id];
                const isSelected = entry.id === selected;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className="rd-item"
                    data-kind={entry.kind}
                    data-size={entry.size}
                    data-selected={isSelected}
                    data-diff={view === "compare" && diffIds.has(entry.id)}
                    data-exprs={showExprs}
                    aria-pressed={isSelected}
                    aria-label={`${entry.name} ${entry.kind.toLowerCase()}`}
                    style={boxStyle(current, entry)}
                    onClick={() => setSelected(entry.id)}
                    onKeyDown={(event) => nudge(event, entry.id)}
                  >
                    {entry.kind === "Tablix" ? (
                      <span className="rd-tablix" data-fill={current.fill}>
                        {COLUMNS.map((column) => (
                          <span key={column.key} className="rd-cell" data-head="true">
                            {column.head}
                          </span>
                        ))}
                        {LINES.map((line) =>
                          COLUMNS.map((column) => (
                            <span
                              key={`${line.no}-${column.key}`}
                              className="rd-cell"
                              data-expr={showExprs}
                            >
                              {cellText(column, line)}
                            </span>
                          )),
                        )}
                      </span>
                    ) : (
                      <span
                        className="rd-text"
                        data-expr={showExprs}
                        style={{
                          fontWeight: current.bold ? 700 : 400,
                          textAlign: current.align,
                        }}
                      >
                        {showExprs ? entry.expression : entry.value}
                      </span>
                    )}
                    {isSelected && view === "design" ? (
                      <span className="rd-handles" aria-hidden="true">
                        {HANDLES.map((handle) => (
                          <i key={handle} data-h={handle} />
                        ))}
                      </span>
                    ) : null}
                    {isSelected && nudging && view === "design" ? (
                      <span className="rd-drag-label data" aria-hidden="true">
                        {cm(current.x)} · {cm(current.y)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <section className="rd-inspector" aria-label={`Inspector: ${item.name}`}>
            <div className="rd-insp-head">
              {item.kind === "Tablix" ? (
                <Table2 size={15} aria-hidden="true" />
              ) : (
                <Type size={15} aria-hidden="true" />
              )}
              <b>{item.name}</b>
              <span data-kind={item.kind}>{item.kind}</span>
            </div>

            <div className="rd-field">
              <span className="rd-label">
                {item.kind === "Tablix" ? "Amount cell" : "Expression"}
              </span>
              <code className="rd-code">
                <Expr source={item.expression} />
              </code>
              <span className="rd-eval">
                <span aria-hidden="true">=</span>{" "}
                {item.kind === "Tablix" ? "3 rows · total 3,102.20" : item.value}
              </span>
            </div>

            {item.kind === "Tablix" ? (
              <div className="rd-field">
                <span className="rd-label">Header row</span>
                <div className="rd-row">
                  <button
                    type="button"
                    className="rd-tool"
                    aria-pressed={look.fill}
                    disabled={busy}
                    onClick={() => patch(item.id, { fill: !look.fill })}
                  >
                    <span className="rd-swatch" aria-hidden="true" />
                    Fill #EEF1F5
                  </button>
                  <span className="rd-muted">Dataset SalesLine</span>
                </div>
              </div>
            ) : (
              <div className="rd-field">
                <span className="rd-label">Font · Segoe UI {item.pt} pt</span>
                <div className="rd-row">
                  <button
                    type="button"
                    className="rd-tool"
                    aria-pressed={look.bold}
                    aria-label="Bold"
                    title="Bold"
                    disabled={busy}
                    onClick={() => patch(item.id, { bold: !look.bold })}
                  >
                    <Bold size={14} aria-hidden="true" />
                  </button>
                  <fieldset className="rd-aligns" aria-label="Text alignment">
                    {ALIGNS.map((entry) => {
                      const Icon = entry.icon;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          className="rd-tool"
                          aria-pressed={look.align === entry.id}
                          aria-label={entry.label}
                          title={entry.label}
                          disabled={busy}
                          onClick={() => patch(item.id, { align: entry.id })}
                        >
                          <Icon size={14} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </fieldset>
                </div>
              </div>
            )}

            <dl className="rd-geo data">
              <div>
                <dt>Left</dt>
                <dd>{cm(look.x)}</dd>
              </div>
              <div>
                <dt>Top</dt>
                <dd>{cm(look.y)}</dd>
              </div>
              <div>
                <dt>Width</dt>
                <dd>{cm(item.w)}</dd>
              </div>
              <div>
                <dt>Height</dt>
                <dd>{cm(item.h)}</dd>
              </div>
            </dl>

            <p className="rd-diff-note" data-clean={pending.length === 0}>
              {pending.length === 0
                ? "Matches target.pdf"
                : `Differs from target.pdf: ${pending.map((fix) => fix.prop).join(", ")}`}
            </p>
          </section>
        </div>

        <div className="rd-agent">
          <button
            type="button"
            className="p-btn"
            data-variant="accent"
            disabled={matched || busy}
            onClick={runAgent}
          >
            <Sparkles size={15} aria-hidden="true" />
            {busy ? "Agent editing…" : matched ? "Layout matches" : "Fix with agent"}
          </button>
          {log.length > 0 ? (
            <ol className="rd-log data" aria-live="polite">
              {log.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          ) : (
            <p className="rd-hint">
              Click an item, arrows nudge it. Match the signed-off target PDF by hand, or let an
              agent drive the MCP tools.
            </p>
          )}
          <button
            type="button"
            className="rd-tool"
            onClick={reset}
            aria-label="Reset the layout"
            title="Reset"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
