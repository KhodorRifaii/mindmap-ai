import Link from "next/link";

/** Wordmark: two concepts, highlighted and joined. */
export function Logo({ href = "/preview" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-md text-rd-ink" aria-label="MindMap AI home">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect x="2" y="15" width="14" height="8" rx="2" fill="var(--rd-mark)" />
        <line x1="8" y1="19" x2="20" y2="8" stroke="var(--rd-cobalt)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="8" cy="19" r="4" fill="var(--rd-ink)" />
        <circle cx="20" cy="8" r="5" fill="none" stroke="var(--rd-ink)" strokeWidth="2" />
      </svg>
      <span className="font-rd-serif text-[1.2rem] font-semibold tracking-[-0.01em]">MindMap AI</span>
    </Link>
  );
}
