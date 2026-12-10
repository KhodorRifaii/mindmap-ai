/** Marks preview content as sample data, so names, scores and counts are not read as real. */
export function ExampleTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border border-rd-field px-2 py-0.5 text-xs text-rd-soft ${className}`}>
      Example data
    </span>
  );
}
