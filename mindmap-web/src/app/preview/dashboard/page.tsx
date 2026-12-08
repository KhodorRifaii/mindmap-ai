import Link from "next/link";
import { FileUp, NotebookPen, Plus, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/redesign/AppShell";
import { MiniGraph } from "@/components/redesign/MiniGraph";
import { MasteryBar } from "@/components/redesign/Mastery";
import { activity, dueForReview, maps, studentName, week } from "@/components/redesign/mock-data";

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
    <AppShell active="/preview/dashboard">
      <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-rd-serif text-[clamp(2rem,4vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.02em]">
              {empty ? `Welcome, ${studentName}` : `Welcome back, ${studentName}`}
            </h1>
            <p className="mt-2 text-rd-soft">
              {empty ? "Add a lecture, a chapter or a video to build your first map." : loading ? "Loading your maps…" : `${dueForReview.length} concepts are due for review today.`}
            </p>
          </div>
          {empty ? null : (
            <Button asChild variant="ink" size="lg" className="hidden h-11 rounded-full px-5 sm:inline-flex">
              <a href="#new-map"><Plus aria-hidden="true" />New map</a>
            </Button>
          )}
        </div>

        {loading ? (
          <LoadingDashboard />
        ) : empty ? (
          <EmptyDashboard />
        ) : (
          <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px] xl:grid-rows-[auto_auto_auto_auto_1fr] xl:gap-x-10">
              {/* Continue where you left off */}
              <section aria-labelledby="continue-h" className="min-w-0 xl:col-start-1 xl:row-start-1 rounded-[16px] bg-rd-surface p-5 sm:p-6" style={{ boxShadow: "var(--rd-shadow)" }}>
                <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_260px] sm:items-center">
                  <div className="min-w-0">
                    <p className="text-sm text-rd-faint">Continue where you left off</p>
                    <h2 id="continue-h" className="mt-1 font-rd-serif text-[1.6rem] font-medium leading-tight">{current.title}</h2>
                    <p className="mt-1 text-sm text-rd-soft">{current.source} · {current.concepts} concepts · edited {current.updated}</p>
                    <div className="mt-4 max-w-sm"><MasteryBar value={current.mastery} label={`${current.title} mastery`} delay={100} /></div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button asChild variant="ink" className="rd-lift h-11 rounded-full px-5"><Link href="/preview/map">Open map</Link></Button>
                      <Button asChild variant="paper" className="h-11 rounded-full px-5"><Link href="/quiz/history">Quiz me on it</Link></Button>
                    </div>
                  </div>
                  <MiniGraph seed={current.id} mastery={current.mastery} className="rd-canvas hidden w-full rounded-[12px] border border-rd-line p-2 sm:block" />
                </div>
              </section>

              <section aria-labelledby="due-h" className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
                <h2 id="due-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">Due for review</h2>
                <ul className="-mx-5 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 sm:mx-0 sm:block sm:space-y-3 sm:overflow-visible sm:px-0 sm:pb-0">
                  {dueForReview.map((d) => (
                    <li key={d.concept} className="flex w-[78%] shrink-0 snap-start flex-col justify-between gap-4 rounded-[14px] border border-rd-line bg-rd-surface p-4 sm:w-auto sm:flex-row sm:items-start sm:gap-3 sm:rounded-none sm:border-x-0 sm:border-t-0 sm:bg-transparent sm:p-0 sm:pb-3">
                      <span className="min-w-0">
                        <span className="rd-mark font-bold">{d.concept}</span>
                        <span className="mt-1 block text-sm text-rd-soft">{d.map}</span>
                        <span className="block text-sm text-rd-faint">{d.reason}</span>
                      </span>
                      <Button asChild variant="paper" size="sm" className="h-11 shrink-0 self-start rounded-full px-4 sm:h-9 sm:px-3">
                        <Link href="/quiz/history" aria-label={`Quiz me on ${d.concept}`}>Quiz me</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>

              {/* All maps */}
              <section aria-labelledby="maps-h" className="min-w-0 xl:col-start-1 xl:row-span-4 xl:row-start-2">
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


              <AddSource />

              <section aria-labelledby="week-h" className="xl:col-start-2 xl:row-start-4">
                <h2 id="week-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">This week</h2>
                <p className="mt-1 text-sm text-rd-soft">2 h 45 min studied on 5 of 7 days</p>
                <ol className="mt-4 grid h-28 grid-cols-7 items-end gap-2" aria-label="Minutes studied per day">
                  {week.map((d) => (
                    <li key={d.day} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="sr-only">{d.day}: {d.minutes} minutes</span>
                      <span
                        aria-hidden="true"
                        className="w-full rounded-t-[4px]"
                        style={{ height: `${Math.max(4, (d.minutes / 50) * 100)}%`, background: d.minutes ? "var(--rd-cobalt)" : "var(--rd-line)" }}
                      />
                      <span aria-hidden="true" className="text-xs text-rd-faint">{d.day}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="act-h" className="xl:col-start-2 xl:row-start-5">
                <h2 id="act-h" className="font-rd-serif text-[1.5rem] font-medium text-balance">Recent activity</h2>
                <ul className="mt-3 space-y-3 text-[0.95rem]">
                  {activity.map((a) => (
                    <li key={a.what} className="leading-snug">
                      <span className="font-bold">{a.who}</span> <span className="text-rd-soft">{a.what}</span>
                      <span className="block text-sm text-rd-faint">{a.when}</span>
                    </li>
                  ))}
                </ul>
              </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function AddSource({ variant = "compact" }: { variant?: "compact" | "first-run" }) {
  const large = variant === "first-run";
  return (
    <section id="new-map" aria-labelledby="add-h" className="scroll-mt-20 rounded-[16px] border-2 xl:col-start-2 xl:row-start-3 border-dashed border-rd-line p-5 focus-within:border-rd-cobalt">
      <h2 id="add-h" className={large ? "font-rd-serif text-[1.6rem] font-medium" : "text-[1.05rem] font-bold"}>
        {large ? "Start with something you're reading" : "Start a new map"}
      </h2>
      <p className="mt-1 text-sm text-rd-soft">A PDF, a Word file, a YouTube lecture or your own notes.</p>
      <div className={`mt-4 grid gap-2 ${large ? "sm:grid-cols-3" : ""}`}>
        <label className="relative flex h-11 items-center gap-2 rounded-full bg-rd-cobalt px-4 text-sm font-bold text-rd-on-cobalt hover:bg-rd-cobalt-hover has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rd-cobalt">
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
