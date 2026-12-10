import { masteryLabel, type Mastery } from "./mock-data";

export const masteryColor: Record<Mastery, string> = {
  mastered: "var(--rd-ok)",
  learning: "var(--rd-cobalt)",
  review: "var(--rd-warn)",
  new: "var(--rd-faint)",
};

/** Dot + text, so state never relies on color alone. */
export function MasteryTag({ value }: { value: Mastery }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-rd-soft">
      <MasteryDot value={value} />
      {masteryLabel[value]}
    </span>
  );
}

export function MasteryDot({ value, size = 10 }: { value: Mastery; size?: number }) {
  const c = masteryColor[value];
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
      {value === "new" ? (
        <circle cx="5" cy="5" r="4" fill="none" stroke={c} strokeWidth="1.5" />
      ) : value === "learning" ? (
        <>
          <circle cx="5" cy="5" r="4" fill="none" stroke={c} strokeWidth="1.5" />
          <path d="M5 1 A4 4 0 0 1 5 9 Z" fill={c} />
        </>
      ) : (
        <circle cx="5" cy="5" r="4.5" fill={c} />
      )}
    </svg>
  );
}

export function MasteryBar({ value, label, delay = 0 }: { value: number; label: string; delay?: number }) {
  const tone = value >= 70 ? "var(--rd-ok)" : value >= 40 ? "var(--rd-cobalt)" : "var(--rd-warn)";
  return (
    <div className="flex items-center gap-2">
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-rd-sunk"
      >
        <div className="h-full rounded-full" style={{ width: `${value}%` }}>
          <div className="rd-fill h-full rounded-full" style={{ background: tone, animationDelay: `${delay}ms` }} />
        </div>
      </div>
      <span className="w-10 text-end text-sm tabular-nums text-rd-soft">{value}%</span>
    </div>
  );
}
