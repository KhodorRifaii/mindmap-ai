import Link from "next/link";
import { BookOpenCheck, FileText, MessageSquareQuote, Users, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/redesign/Logo";
import { ThemeToggle } from "@/components/redesign/ThemeToggle";
import { HeroSpecimen } from "@/components/redesign/HeroSpecimen";
import { MasteryBar, MasteryDot } from "@/components/redesign/Mastery";
import { MiniGraph } from "@/components/redesign/MiniGraph";
import { ExampleTag } from "@/components/redesign/ExampleTag";
import { MobileMenu } from "@/components/redesign/MobileMenu";

const steps = [
  {
    title: "Add what you're studying",
    body: "Upload a PDF or Word file, paste a YouTube link, or type your own notes.",
  },
  {
    title: "Get a map of the ideas",
    body: "MindMap AI pulls out the concepts and how they connect. Walk through them in 3D or the orbital view, and edit anything it got wrong.",
  },
  {
    title: "Study the gaps",
    body: "Ask the tutor about any concept, take quizzes it writes and grades, and watch each concept move from new to mastered.",
  },
];

export default function PreviewLanding() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-rd-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <a href="#how" className="hidden rounded-md px-3 py-2 text-rd-soft hover:text-rd-ink md:inline-block">How it works</a>
          <a href="#features" className="hidden rounded-md px-3 py-2 text-rd-soft hover:text-rd-ink md:inline-block">Features</a>
          <Link href="/login" className="hidden rounded-md px-3 py-2 text-rd-soft hover:text-rd-ink md:inline-block">Log in</Link>
          <ThemeToggle />
          <MobileMenu />
        </nav>
      </header>

      <main id="main">
        {/* Hero: copy left, the page-to-graph specimen right */}
        <section className="mx-auto grid max-w-[1200px] gap-14 overflow-x-clip px-5 pb-24 pt-6 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-32 lg:pt-14">
          <div className="lg:col-span-5">
            <h1 className="font-rd-serif text-[clamp(3rem,8vw,5.5rem)] font-medium leading-[0.98] tracking-[-0.03em] text-balance">
              Your reading, <span className="rd-swipe">mapped.</span>
            </h1>
            <p className="mt-6 max-w-[34rem] text-[1.125rem] leading-[1.65] text-rd-soft">
              Upload a lecture PDF, a Word file or a YouTube talk. MindMap AI finds the concepts, links them into a map
              you can explore, and quizzes you on the parts you haven&apos;t learned yet.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild variant="ink" size="lg" className="rd-lift h-12 w-full rounded-full px-7 text-base shadow-[var(--rd-cta-shadow)] sm:w-auto">
                <Link href="/register">Map your first PDF</Link>
              </Button>
              <a href="#how" className="text-rd-ink underline decoration-rd-line decoration-2 underline-offset-[6px] hover:decoration-rd-cobalt">
                See how it works
              </a>
            </div>
            <p className="mt-6 text-sm text-rd-faint">On the web and on Android.</p>
          </div>
          <div className="lg:col-span-7">
            <HeroSpecimen />
          </div>
        </section>

        {/* How it works: a real sequence, so it is numbered */}
        <section id="how" aria-labelledby="how-h" className="border-y border-rd-line bg-rd-surface">
          <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:py-24">
            <h2 id="how-h" className="max-w-[20ch] font-rd-serif text-[clamp(2rem,4.5vw,3rem)] font-medium leading-[1.1] tracking-[-0.02em]">
              From a file to a study plan in three steps
            </h2>
            <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              <span aria-hidden="true" className="absolute inset-x-0 top-5 hidden h-px bg-rd-line md:block" />
              {steps.map((s, i) => (
                <li key={s.title} className="relative grid grid-cols-[2.5rem_1fr] gap-4 md:block">
                  <span className="relative z-10 flex size-10 items-center justify-center rounded-full border-2 border-rd-ink bg-rd-surface font-rd-serif text-lg font-semibold">
                    {i + 1}
                  </span>
                  <div className="md:mt-6">
                    <h3 className="text-[1.15rem] font-bold leading-snug">{s.title}</h3>
                    <p className="mt-2 max-w-[34ch] leading-[1.65] text-rd-soft">{s.body}</p>
                    <div aria-hidden="true" className="mt-6 flex h-32 max-w-[300px] items-center rounded-[14px] border border-rd-line bg-rd-paper p-4">
                      {i === 0 ? (
                        <div className="relative h-full w-full">
                          {["Lecture 7.pdf", "Chapter 14.docx", "Week 9 notes"].map((f, k) => (
                            <span key={f} className="absolute flex items-center gap-2 rounded-lg border border-rd-line bg-rd-surface px-3 py-2 text-sm" style={{ top: k * 28, insetInlineStart: k * 18, boxShadow: "var(--rd-shadow)" }}>
                              <FileText className="size-4 text-rd-cobalt" />{f}
                            </span>
                          ))}
                        </div>
                      ) : i === 1 ? (
                        <MiniGraph seed="lecture-7" mastery={35} className="h-full w-full" />
                      ) : (
                        <div className="w-full space-y-3 text-sm text-rd-soft">
                          <p className="flex items-center justify-between"><span className="flex items-center gap-2"><MasteryDot value="mastered" />Diffusion</span>Mastered</p>
                          <p className="flex items-center justify-between"><span className="flex items-center gap-2"><MasteryDot value="review" />Osmosis</span>Review</p>
                          <MasteryBar value={72} label="Map mastery" />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <ul className="mt-12 flex flex-wrap gap-3 text-sm text-rd-soft" aria-label="Sources you can add">
              <li className="inline-flex items-center gap-2 rounded-full border border-rd-line px-3 py-1.5"><FileText className="size-4" aria-hidden="true" />PDF</li>
              <li className="inline-flex items-center gap-2 rounded-full border border-rd-line px-3 py-1.5"><FileText className="size-4" aria-hidden="true" />Word</li>
              <li className="inline-flex items-center gap-2 rounded-full border border-rd-line px-3 py-1.5"><MonitorPlay className="size-4" aria-hidden="true" />YouTube link</li>
              <li className="inline-flex items-center gap-2 rounded-full border border-rd-line px-3 py-1.5"><BookOpenCheck className="size-4" aria-hidden="true" />Your notes</li>
            </ul>
          </div>
        </section>

        {/* Features: an index, each row shows a fragment of the real UI */}
        <section id="features" aria-labelledby="feat-h" className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-10">
              <h2 id="feat-h" className="font-rd-serif text-[clamp(2rem,4.5vw,3rem)] font-medium leading-[1.1] tracking-[-0.02em]">
                What a map lets you do
              </h2>
              <p className="mt-4 max-w-[30ch] leading-[1.65] text-rd-soft">Every feature works on the same map, so what you ask, quiz and share stays connected.</p>
              <p className="mt-4 flex items-center gap-2 text-sm text-rd-faint"><ExampleTag />Names and scores below are samples.</p>
              </div>
            </div>
            <div className="divide-y divide-rd-line border-y border-rd-line lg:col-span-8">
              <Feature
                title="Ask a tutor that read your file"
                body="Answers stay inside your material and point to the concepts and pages they come from."
              >
                <div className="max-w-[24rem] rounded-[12px] border border-rd-line bg-rd-surface p-4 text-[0.95rem] leading-relaxed">
                  <p className="flex items-center gap-2 text-sm text-rd-faint"><MessageSquareQuote className="size-4" aria-hidden="true" />Tutor</p>
                  <p className="mt-2">The protein gives the molecule a path; the gradient supplies the energy.</p>
                  <p className="mt-3 flex flex-wrap gap-2 text-sm">
                    <span className="rounded-full bg-rd-cobalt-tint px-2.5 py-0.5 text-rd-ink">Channel proteins</span>
                    <span className="rounded-full bg-rd-cobalt-tint px-2.5 py-0.5 text-rd-ink">Lecture 7, p. 12</span>
                  </p>
                </div>
              </Feature>
              <Feature
                title="Quizzes written from your weak spots"
                body="Active-recall questions come from concepts you haven't mastered, and written answers are graded with feedback."
              >
                <div className="max-w-[24rem] rounded-[12px] border border-rd-line bg-rd-surface p-4">
                  <p className="font-rd-serif text-[1.05rem] leading-snug">Why does osmosis need no ATP?</p>
                  <p className="mt-3 rounded-md bg-rd-sunk p-3 text-[0.95rem] leading-relaxed text-rd-soft">Water moves down its own gradient across the membrane…</p>
                  <p className="mt-3 flex items-center gap-2 text-sm text-rd-ok"><MasteryDot value="mastered" />Correct. Mention aquaporins for full marks.</p>
                </div>
              </Feature>
              <Feature
                title="Study together, live"
                body="Invite classmates to a map. You see who is on it and edits appear for everyone at once."
              >
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {["SH", "RN", "LM"].map((n, i) => (
                      <span
                        key={n}
                        className="flex size-10 items-center justify-center rounded-full border-2 border-rd-paper text-sm font-bold"
                        style={{ background: ["var(--rd-cobalt-tint)", "var(--rd-mark)", "var(--rd-sunk)"][i], color: i === 1 ? "var(--rd-on-mark)" : "var(--rd-ink)" }}
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                  <p className="flex items-center gap-2 text-sm text-rd-soft"><Users className="size-4" aria-hidden="true" />3 people on Cell membrane transport</p>
                </div>
              </Feature>
              <Feature
                title="See what you actually know"
                body="Every concept carries a mastery state, and your week shows how much you studied and what slipped."
              >
                <ul className="grid max-w-[24rem] grid-cols-2 gap-x-6 gap-y-2 text-sm text-rd-soft">
                  <li className="flex items-center gap-2"><MasteryDot value="mastered" />Mastered: 21</li>
                  <li className="flex items-center gap-2"><MasteryDot value="learning" />Learning: 8</li>
                  <li className="flex items-center gap-2"><MasteryDot value="review" />Needs review: 3</li>
                  <li className="flex items-center gap-2"><MasteryDot value="new" />Not studied: 2</li>
                </ul>
              </Feature>
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="cta-h" className="px-5 pb-20 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-6 rounded-[16px] bg-rd-ink px-6 py-12 text-rd-paper sm:px-12 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="cta-h" className="font-rd-serif text-[clamp(1.9rem,4vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.02em]">
                Bring tonight&apos;s reading.
              </h2>
              <p className="mt-3 max-w-[40ch] leading-relaxed opacity-80">Start with one lecture. You can add more sources to the same map later.</p>
            </div>
            <Link
              href="/register"
              className="rd-lift inline-flex h-12 w-full items-center justify-center rounded-full bg-rd-mark px-7 font-bold text-rd-on-mark active:translate-y-px focus-visible:outline-rd-mark sm:w-auto"
            >
              Map your first PDF
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t border-rd-line px-5 py-8 text-sm text-rd-faint sm:px-8">
        <p>MindMap AI, a senior graduation project.</p>
        <nav aria-label="Legal" className="flex gap-4">
          <Link href="/privacy" className="hover:text-rd-ink">Privacy</Link>
          <Link href="/terms" className="hover:text-rd-ink">Terms</Link>
        </nav>
      </footer>
    </>
  );
}

function Feature({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <article className="grid gap-6 py-8 md:grid-cols-2 md:gap-10">
      <div>
        <h3 className="text-[1.2rem] font-bold leading-snug">{title}</h3>
        <p className="mt-2 max-w-[38ch] leading-[1.65] text-rd-soft">{body}</p>
      </div>
      <div>{children}</div>
    </article>
  );
}
