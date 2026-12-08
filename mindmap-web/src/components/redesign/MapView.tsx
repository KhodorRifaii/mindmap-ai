"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileUp, ListChecks, Plus, Send, UserPlus, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "./ThemeToggle";
import { MasteryDot, MasteryTag, masteryColor } from "./Mastery";
import { graphEdges, graphNodes, maps, nodeSummaries, presence, tutorThread, type GraphNode } from "./mock-data";

type View = "3d" | "orbital";

const MAP = maps[0];
const byId = new Map(graphNodes.map((n) => [n.id, n]));

function orbitalLayout(nodes: GraphNode[]): GraphNode[] {
  const [hub, ...rest] = nodes;
  return [
    { ...hub, x: 400, y: 260 },
    ...rest.map((n, i) => {
      const ring = i % 2 === 0 ? 210 : 140;
      const a = (i / rest.length) * Math.PI * 2 - Math.PI / 2;
      return { ...n, x: Math.round(400 + Math.cos(a) * ring * 1.45), y: Math.round(260 + Math.sin(a) * ring) };
    }),
  ];
}

export function MapView({ empty }: { empty: boolean }) {
  const [view, setView] = useState<View>("3d");
  const [selected, setSelected] = useState<string>("facilitated");
  const nodes = useMemo(() => (empty ? [] : view === "orbital" ? orbitalLayout(graphNodes) : graphNodes), [empty, view]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-rd-line bg-rd-surface px-2 sm:gap-3 sm:px-4">
        <Link href="/preview/dashboard" aria-label="Back to dashboard" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-rd-soft hover:bg-rd-sunk hover:text-rd-ink">
          <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-rd-serif text-[1.15rem] font-medium leading-tight sm:text-[1.3rem]">{empty ? "Untitled map" : MAP.title}</h1>
          <p className="truncate text-xs text-rd-faint sm:text-sm">{empty ? "No sources yet" : `${MAP.source} · ${MAP.concepts} concepts`}</p>
        </div>
        <div role="group" aria-label="Map view" className="hidden rounded-full border border-rd-line p-1 md:flex">
          {(["3d", "orbital"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`h-9 rounded-full px-4 text-sm transition-colors ${view === v ? "bg-rd-ink font-bold text-rd-paper" : "text-rd-soft hover:text-rd-ink"}`}
            >
              {v === "3d" ? "3D" : "Orbital"}
            </button>
          ))}
        </div>
        {empty ? null : (
          <ul className="hidden -space-x-2 sm:flex" aria-label="People on this map">
            {presence.map((p) => (
              <li key={p.initials} title={`${p.name} is here`}>
                <span className="flex size-9 items-center justify-center rounded-full border-2 border-rd-surface text-xs font-bold text-rd-ink" style={{ background: p.hue === "ok" ? "var(--rd-mark)" : "var(--rd-cobalt-tint)" }}>
                  <span aria-hidden="true">{p.initials}</span>
                  <span className="sr-only">{p.name}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Button variant="paper" className="hidden h-10 rounded-full px-4 sm:inline-flex">
          <UserPlus aria-hidden="true" />Invite
        </Button>
        <ThemeToggle />
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[260px_minmax(0,1fr)_360px] lg:grid-rows-1">
        <aside aria-label="Concept outline" className="hidden min-h-0 flex-col border-e border-rd-line bg-rd-surface lg:flex">
          <Outline nodes={empty ? [] : graphNodes} selected={selected} onSelect={setSelected} />
        </aside>

        <section aria-label="Map canvas" className="relative min-h-0 overflow-hidden" style={{ backgroundImage: "radial-gradient(var(--rd-line) 1px, transparent 1px)", backgroundSize: "22px 22px" }}>
          {empty ? <EmptyCanvas /> : <Graph nodes={nodes} selected={selected} onSelect={setSelected} />}
          {empty ? null : (
            <>
              <p className="absolute start-3 top-3 rounded-md bg-rd-surface/90 px-2 py-1 text-xs text-rd-faint">
                {view === "3d" ? "Static preview of the 3D scene" : "Orbital view"}
              </p>
              <Legend />
              <Toolbar />
            </>
          )}
        </section>

        {/* Desktop: details and tutor side by side with the canvas */}
        <aside aria-label="Concept and tutor" className="hidden min-h-0 flex-col border-s border-rd-line bg-rd-surface lg:flex">
          <div className="border-b border-rd-line p-5">
            <ConceptDetails id={empty ? null : selected} onSelect={setSelected} />
          </div>
          <Tutor empty={empty} />
        </aside>

        {/* Mobile: one bottom sheet with tabs */}
        <div className="flex h-[46dvh] min-h-0 flex-col rounded-t-[18px] border-t border-rd-line bg-rd-surface lg:hidden" style={{ boxShadow: "0 -8px 24px -16px rgb(0 0 0 / 0.35)" }}>
          <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-full bg-rd-line" />
          <Tabs defaultValue="concept" className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mx-4 mt-2 grid h-11 grid-cols-3 rounded-full border-rd-line text-rd-soft [background:var(--rd-sunk)]">
              {[["concept", "Concept"], ["tutor", "Tutor"], ["outline", "Outline"]].map(([v, l]) => (
                <TabsTrigger
                  key={v}
                  value={v}
                  className="h-9 rounded-full text-sm text-rd-soft hover:text-rd-ink focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-rd-cobalt focus-visible:ring-0 data-[state=active]:font-bold data-[state=active]:text-rd-ink data-[state=active]:shadow-[0_1px_3px_rgb(0_0_0/0.15)] data-[state=active]:[background:var(--rd-surface)]"
                >
                  {l}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="concept" className="min-h-0 flex-1 overflow-y-auto p-4">
              <ConceptDetails id={empty ? null : selected} onSelect={setSelected} />
            </TabsContent>
            <TabsContent value="tutor" className="flex min-h-0 flex-1 flex-col">
              <Tutor empty={empty} />
            </TabsContent>
            <TabsContent value="outline" className="flex min-h-0 flex-1 flex-col">
              <Outline nodes={empty ? [] : graphNodes} selected={selected} onSelect={setSelected} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function Graph({ nodes, selected, onSelect }: { nodes: GraphNode[]; selected: string; onSelect: (id: string) => void }) {
  const pos = new Map(nodes.map((n) => [n.id, n]));
  const pan = useRef<HTMLDivElement>(null);
  // On small screens the map is wider than the canvas: start centred, pan to explore.
  useEffect(() => {
    const el = pan.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  return (
    <div ref={pan} className="absolute inset-0 overflow-auto overscroll-contain pb-16">
    <svg viewBox="-20 0 840 520" preserveAspectRatio="xMidYMid meet" className="h-full w-full min-w-[700px] lg:min-w-0" role="group" aria-label="Concept map">
      {graphEdges.map(([a, b]) => {
        const A = pos.get(a)!;
        const B = pos.get(b)!;
        const hot = a === selected || b === selected;
        return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={hot ? "var(--rd-cobalt)" : "var(--rd-line)"} strokeWidth={hot ? 2.5 : 1.5} />;
      })}
      {nodes.map((n) => {
        const r = n.r ?? 16;
        const on = n.id === selected;
        return (
          <g
            key={n.id}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${n.label}`}
            onClick={() => onSelect(n.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(n.id);
              }
            }}
            className="cursor-pointer outline-none [&:focus-visible>circle.ring]:stroke-rd-cobalt"
          >
            {on ? <circle cx={n.x} cy={n.y} r={r + 12} fill="var(--rd-mark)" opacity="0.9" /> : null}
            <circle className="ring" cx={n.x} cy={n.y} r={r + 5} fill="none" stroke="transparent" strokeWidth="3" />
            <circle cx={n.x} cy={n.y} r={r} fill="var(--rd-surface)" stroke={masteryColor[n.mastery]} strokeWidth="3" />
            {n.mastery === "mastered" ? <circle cx={n.x} cy={n.y} r={r * 0.45} fill={masteryColor[n.mastery]} /> : null}
            <text x={n.x} y={n.y + r + 20} textAnchor="middle" fontSize="16" fontWeight={on ? 700 : 400} fill="var(--rd-ink)" style={{ fontFamily: "var(--font-rd-sans)", paintOrder: "stroke", stroke: "var(--rd-paper)", strokeWidth: 4 }}>
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
    </div>
  );
}

function Legend() {
  return (
    <ul className="absolute end-3 top-3 hidden flex-col gap-1 rounded-lg bg-rd-surface/95 p-3 text-xs text-rd-soft sm:flex" aria-label="Legend">
      {(["mastered", "learning", "review", "new"] as const).map((m) => (
        <li key={m}><MasteryTag value={m} /></li>
      ))}
    </ul>
  );
}

function Toolbar() {
  const items = [
    { label: "Add concept", icon: Plus },
    { label: "Add PDF", icon: FileUp },
    { label: "YouTube", icon: MonitorPlay },
  ];
  return (
    <div role="toolbar" aria-label="Map tools" className="absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-1 rounded-full border border-rd-line bg-rd-surface p-1" style={{ boxShadow: "var(--rd-shadow)" }}>
      {items.map(({ label, icon: Icon }) => (
        <button key={label} type="button" aria-label={label} className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm text-rd-soft hover:bg-rd-sunk hover:text-rd-ink">
          <Icon className="size-[18px]" aria-hidden="true" />
          <span className="hidden xl:inline" aria-hidden="true">{label}</span>
        </button>
      ))}
      <Button asChild variant="ink" className="h-11 rounded-full px-4">
        <Link href="/quiz/history"><ListChecks aria-hidden="true" />Quiz me</Link>
      </Button>
    </div>
  );
}

function Outline({ nodes, selected, onSelect }: { nodes: GraphNode[]; selected: string; onSelect: (id: string) => void }) {
  const id = useId();
  const [q, setQ] = useState("");
  const list = nodes.filter((n) => n.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-4">
        <label htmlFor={id} className="text-sm font-bold">Find a concept</label>
        <input
          id={id}
          type="search"
          name="concept-search"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. osmosis…"
          disabled={nodes.length === 0}
          className="mt-2 h-11 w-full rounded-lg border border-rd-line bg-rd-paper px-3 text-rd-ink placeholder:text-rd-faint focus-visible:border-rd-cobalt disabled:opacity-60"
        />
      </div>
      {nodes.length === 0 ? (
        <p className="px-4 text-sm leading-relaxed text-rd-soft">Concepts appear here once you add a source.</p>
      ) : list.length === 0 ? (
        <p className="px-4 text-sm text-rd-soft">No concept matches &ldquo;{q}&rdquo;.</p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => onSelect(n.id)}
                aria-current={n.id === selected ? "true" : undefined}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-start text-[0.95rem] ${n.id === selected ? "bg-rd-cobalt-tint font-bold text-rd-ink" : "text-rd-soft hover:bg-rd-sunk hover:text-rd-ink"}`}
              >
                <MasteryDot value={n.mastery} />
                {n.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ConceptDetails({ id, onSelect }: { id: string | null; onSelect: (id: string) => void }) {
  if (!id) {
    return <p className="text-sm leading-relaxed text-rd-soft">Select a concept on the map to read its summary and the page it came from.</p>;
  }
  const n = byId.get(id)!;
  const info = nodeSummaries[id];
  const linked = graphEdges.filter(([a, b]) => a === id || b === id).map(([a, b]) => byId.get(a === id ? b : a)!);
  return (
    <div>
      <MasteryTag value={n.mastery} />
      <h2 className="mt-1 font-rd-serif text-[1.5rem] font-medium leading-tight">{n.label}</h2>
      <p className="mt-2 leading-[1.6] text-rd-soft">{info.summary}</p>
      <p className="mt-2 text-sm text-rd-faint">From Lecture 7.pdf, page {info.page}</p>
      <h3 className="mt-4 text-sm font-bold">Linked concepts</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {linked.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => onSelect(l.id)} className="min-h-9 rounded-full border border-rd-line px-3 text-sm text-rd-ink hover:border-rd-ink">
              {l.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tutor({ empty }: { empty: boolean }) {
  const id = useId();
  return (
    <section aria-label="AI tutor" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 lg:p-5">
        <h2 className="text-sm font-bold">Tutor</h2>
        {empty ? (
          <p className="text-sm leading-relaxed text-rd-soft">Add a source first. The tutor answers from the concepts in this map.</p>
        ) : (
          tutorThread.map((m, i) =>
            m.from === "you" ? (
              <p key={i} className="ms-8 rounded-[14px] rounded-ee-[4px] bg-rd-cobalt-tint p-3 text-[0.95rem] leading-relaxed">{m.text}</p>
            ) : (
              <div key={i} className="me-4 text-[0.95rem] leading-relaxed">
                <p>{m.text}</p>
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {m.cites?.map((c) => (
                    <span key={c} className="rounded-full border border-rd-line px-2.5 py-0.5 text-xs text-rd-soft">{c}</span>
                  ))}
                </p>
              </div>
            ),
          )
        )}
      </div>
      <form className="flex items-end gap-2 border-t border-rd-line p-3" onSubmit={(e) => e.preventDefault()}>
        <div className="flex-1">
          <label htmlFor={id} className="sr-only">Ask the tutor about this map</label>
          <input
            id={id}
            name="tutor-question"
            autoComplete="off"
            disabled={empty}
            placeholder="Ask about this map…"
            className="h-11 w-full rounded-full border border-rd-line bg-rd-paper px-4 text-rd-ink placeholder:text-rd-faint focus-visible:border-rd-cobalt disabled:opacity-60"
          />
        </div>
        <button type="submit" disabled={empty} aria-label="Send question" className="inline-flex size-11 items-center justify-center rounded-full bg-rd-cobalt text-rd-on-cobalt hover:bg-rd-cobalt-hover disabled:opacity-50">
          <Send className="size-[18px] rtl:-scale-x-100" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

function EmptyCanvas() {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6">
      <div className="max-w-sm rounded-[16px] bg-rd-surface p-6 text-center" style={{ boxShadow: "var(--rd-shadow)" }}>
        <h2 className="font-rd-serif text-[1.5rem] font-medium leading-tight">This map has no concepts yet</h2>
        <p className="mt-2 leading-relaxed text-rd-soft">Add a source and MindMap AI will pull out the concepts and link them here.</p>
        <div className="mt-5 grid gap-2">
          <Button variant="ink" className="h-11 rounded-full"><FileUp aria-hidden="true" />Add a PDF or Word file</Button>
          <Button variant="paper" className="h-11 rounded-full"><MonitorPlay aria-hidden="true" />Paste a YouTube link</Button>
          <Button variant="quiet" className="h-11 rounded-full"><Plus aria-hidden="true" />Add a concept by hand</Button>
        </div>
      </div>
    </div>
  );
}
