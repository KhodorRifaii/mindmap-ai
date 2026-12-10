import Link from "next/link";
import { FileUp, NotebookPen, Plus, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/redesign/AppShell";
import { MiniGraph } from "@/components/redesign/MiniGraph";
import { MasteryBar } from "@/components/redesign/Mastery";
import { activity, dueForReview, maps, studentName, week } from "@/components/redesign/mock-data";
import { ExampleTag } from "@/components/redesign/ExampleTag";

export default async function PreviewDashboard({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { state } = await searchParams;
  const empty = state === "empty";
  const loading = state === "loading";
  const current = maps[0];

  return (
    <AppShell
      active="/preview/dashboard"
      mobileAction={
        empty || loading ? undefined : (
          <Button asChild variant="ink" className="h-12 w-full rounded-full text-base">
            <Link href="/quiz/history">Start review · {dueForReview.length} concepts</Link>
          </Button>
        )
      }
    >
      <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="font-rd-serif text-[clamp(2rem,4vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.02em]">
                {empty ? `Welcome, ${studentName}` : `Welcome back, ${studentName}`}
              </h1>
              <ExampleTag />
            </div>
            <p className="mt-2 text-rd-soft">
              {empty ? "Add a lecture, a chapter or a video to build your first map." : loading ? "Loading your maps…" : `${dueForReview.length} concepts are due for review today.`}
            </p>
          </div>
          {empty ? null : (
            <Button asChild variant="paper" size="lg" className="hidden h-11 rounded-full px-5 sm:inline-flex">
              <a href="#new-map"><Plus aria-hidden="true" />New map</a>
            </Button>
          )}
        </div>

        {loading ? (
          <LoadingDashboard />
        ) : empty ? (
          <EmptyDashboard />
        ) : (
          <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-12">
            <div className="min-w-0 space-y-12">
              {/* The one thing to do next comes first */}
              <section aria-labelledby="next-h" className="rounded-[16px] bg-rd-surface p-5 sm:p-6" style={{ boxShadow: "var(--rd-shadow)" }}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 id="next-h" className="font-rd-serif text-[1.6rem] font-medium leading-tight text-balance">Next up: review {dueForReview.length} concepts</h2>
                    <p className="mt-1 text-sm text-rd-soft">About 6 minutes, picked from your last quizzes and what you haven&apos;t seen lately.</p>
                  </div>
                  <Button asChild variant="ink" className="rd-lift hidden h-11 rounded-full px-5 sm:inline-flex">
                    <Link href="/quiz/history">Start review</Link>
                  </Button>
                </div>
                <ol className="mt-5 divide-y divide-rd-line border-t border-rd-line">
                  {dueForReview.map((d, i) => (
                    <li key={d.concept} className="flex items-center gap-3 py-3 sm:gap-4">
                      <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-rd-field text-sm font-bold tabular-nums text-rd-soft">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="rd-mark font-bold">{d.concept}</span>
                        <span className="mt-0.5 block text-sm text-rd-soft">{d.map} · {d.reason}</span>
                      </span>
                      <Button asChild variant="paper" size="sm" className="hidden h-9 shrink-0 rounded-full px-3 sm:inline-flex">
                        <Link href="/quiz/history" aria-label={`Quiz me on ${d.concept}`}>Quiz me</Link>
                      </Button>
                    </li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="maps-h" className="min-w-0">
                <div className="flex items-baseline justify-between">
                  <h2 id="maps-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">Your maps</h2>
                  <span className="text-sm text-rd-faint">{maps.length} maps</span>
                </div>
                <ul className="mt-4 divide-y divide-rd-line border-y border-rd-line">
                  {maps.map((m, i) => (
                    <li key={m.id}>
                      <Link
                        href="/preview/map"
                        className="group grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-4 gap-y-2 rounded-lg px-2 py-4 transition-colors hover:bg-rd-surface active:bg-rd-sunk md:grid-cols-[88px_minmax(0,1fr)_150px_92px]"
                      >
                        <MiniGraph seed={m.id} mastery={m.mastery} className="row-span-2 w-full rounded-md bg-rd-surface md:row-span-1" />
                        <span className="min-w-0">
                          <span className="block font-bold leading-snug decoration-rd-cobalt decoration-2 underline-offset-4 group-hover:underline">{m.title}</span>
                          <span className="block truncate text-sm text-rd-soft">{m.source} · {m.concepts} concepts</span>
                        </span>
                        <span className="min-w-0"><MasteryBar value={m.mastery} label={`${m.title} mastery`} delay={200 + i * 90} /></span>
                        <span className="hidden text-end text-sm text-rd-faint md:block">{m.updated}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Secondary: quieter type, nothing here competes with "Next up" */}
            <div className="min-w-0 space-y-8 xl:border-s xl:border-rd-line xl:ps-8">
              <section aria-labelledby="continue-h">
                <h2 id="continue-h" className="text-sm font-bold text-rd-soft">Continue where you left off</h2>
                <p className="mt-2 font-bold leading-snug">{current.title}</p>
                <p className="text-sm text-rd-faint">{current.source} · edited {current.updated}</p>
                <div className="mt-3"><MasteryBar value={current.mastery} label={`${current.title} mastery`} delay={100} /></div>
                <Button asChild variant="paper" className="mt-3 h-11 rounded-full px-4 xl:h-9">
                  <Link href="/preview/map">Open map</Link>
                </Button>
              </section>

              <section aria-labelledby="week-h">
                <h2 id="week-h" className="text-sm font-bold text-rd-soft">This week</h2>
                <p className="mt-2 text-sm text-rd-ink">2 h 45 min on 5 of 7 days</p>
                <ol className="mt-3 grid h-16 grid-cols-7 items-end gap-1.5" aria-label="Minutes studied per day">
                  {week.map((d) => (
                    <li key={d.day} className="flex h-full flex-col items-center justify-end gap-1">
                      <span className="sr-only">{d.day}: {d.minutes} minutes</span>
                      <span
                        aria-hidden="true"
                        className="w-full rounded-t-[3px]"
                        style={{ height: `${Math.max(6, (d.minutes / 50) * 100)}%`, background: d.minutes ? "var(--rd-cobalt)" : "var(--rd-line)", opacity: d.minutes ? 0.75 : 1 }}
                      />
                      <span aria-hidden="true" className="text-[0.7rem] text-rd-faint">{d.day.slice(0, 1)}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="act-h">
                <h2 id="act-h" className="text-sm font-bold text-rd-soft">Recent activity</h2>
                <ul className="mt-2 space-y-2 text-sm">
                  {activity.slice(0, 2).map((a) => (
                    <li key={a.what} className="leading-snug">
                      <span className="font-bold">{a.who}</span> <span className="text-rd-soft">{a.what}</span>
                      <span className="block text-rd-faint">{a.when}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <AddSource />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function AddSource({ variant = "compact" }: { variant?: "compact" | "first-run" }) {
  const large = variant === "first-run";
  return (
    <section id="new-map" aria-labelledby="add-h" className={`scroll-mt-20 rounded-[16px] border-2 border-dashed border-rd-line focus-within:border-rd-cobalt ${large ? "p-5" : "p-4"}`}>
      <h2 id="add-h" className={large ? "font-rd-serif text-[1.6rem] font-medium" : "text-sm font-bold text-rd-soft"}>
        {large ? "Start with something you're reading" : "Start a new map"}
      </h2>
      <p className="mt-1 text-sm text-rd-soft">A PDF, a Word file, a YouTube lecture or your own notes.</p>
      <div className={`mt-4 grid gap-2 ${large ? "sm:grid-cols-3" : ""}`}>
        <label className={`relative flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold ${large ? "bg-rd-cobalt text-rd-on-cobalt hover:bg-rd-cobalt-hover" : "border border-rd-field bg-rd-surface text-rd-ink hover:bg-rd-sunk"} has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rd-cobalt`}>
          <FileUp className="size-[18px]" aria-hidden="true" />
          Upload a file
          <input type="file" accept=".pdf,.doc,.docx" className="sr-only" />
        </label>
        <Button asChild variant="paper" className="h-11 justify-start rounded-full px-4">
          <Link href="/preview/map"><MonitorPlay aria-hidden="true" />Paste a YouTube link</Link>
        </Button>
        <Button asChild variant="paper" className="h-11 justify-start rounded-full px-4">
          <Link href="/preview/map?state=empty"><NotebookPen aria-hidden="true" />Write notes</Link>
        </Button>
      </div>
    </section>
  );
}

function EmptyDashboard() {
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-8">
        <AddSource variant="first-run" />
        <section aria-labelledby="maps-empty-h" className="rounded-[16px] bg-rd-surface p-6" style={{ boxShadow: "var(--rd-shadow)" }}>
          <h2 id="maps-empty-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">Your maps</h2>
          <p className="mt-2 max-w-[52ch] leading-relaxed text-rd-soft">
            No maps yet. Each file you add becomes a map of its concepts, and you can add more files to the same map later.
          </p>
          <svg viewBox="0 0 360 90" className="mt-6 w-full max-w-md" aria-hidden="true">
            <line x1="40" y1="45" x2="170" y2="30" stroke="var(--rd-line)" strokeWidth="2" strokeDasharray="4 6" />
            <line x1="170" y1="30" x2="310" y2="58" stroke="var(--rd-line)" strokeWidth="2" strokeDasharray="4 6" />
            <circle cx="40" cy="45" r="12" fill="var(--rd-mark)" />
            <circle cx="170" cy="30" r="9" fill="none" stroke="var(--rd-faint)" strokeWidth="2" strokeDasharray="3 4" />
            <circle cx="310" cy="58" r="9" fill="none" stroke="var(--rd-faint)" strokeWidth="2" strokeDasharray="3 4" />
          </svg>
        </section>
      </div>
      <section aria-labelledby="act-empty-h">
        <h2 id="act-empty-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">Recent activity</h2>
        <p className="mt-2 text-rd-soft">Quizzes, tutor questions and edits from people you invite will show up here.</p>
      </section>
    </div>
  );
}

function LoadingDashboard() {
  return (
    <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
      <div className="space-y-8">
        <div className="rounded-[16px] bg-rd-surface p-6" style={{ boxShadow: "var(--rd-shadow)" }}>
          <div className="rd-skeleton h-4 w-40 rounded" />
          <div className="rd-skeleton mt-3 h-7 w-72 max-w-full rounded" />
          <div className="rd-skeleton mt-4 h-2 w-64 max-w-full rounded-full" />
          <div className="rd-skeleton mt-6 h-11 w-36 rounded-full" />
        </div>
        <ul className="divide-y divide-rd-line border-y border-rd-line">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-4 px-2 py-4">
              <div className="rd-skeleton h-12 w-[72px] rounded-md" />
              <div className="flex-1 space-y-2">
                <div className="rd-skeleton h-4 w-3/5 rounded" />
                <div className="rd-skeleton h-3 w-2/5 rounded" />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => <div key={i} className="rd-skeleton h-16 rounded-[12px]" />)}
      </div>
    </div>
  );
}
