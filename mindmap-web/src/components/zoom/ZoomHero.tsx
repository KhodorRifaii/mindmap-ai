"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { buildModel, keySentences, linkedTo, normalizeAr, type Source, type TextModel } from "./extract";
import { GROUP_SHAPE_NAMES, markerPath } from "./geometry";
import { Instrument, type Motion } from "./Instrument";
import { readFileText, ReadError, type ReadErrorCode } from "./readFile";
import { SAMPLES } from "./samples";

export const CAPTION = "Demo page. The app finds key phrases, then links them.";
const AUTOPLAY_MS = 2800;

type Status = { tone: "info" | "error"; text: string; next?: "sample" | "paste" | "both" } | null;

const ERRORS: Record<ReadErrorCode, { text: string; next: "sample" | "paste" | "both" }> = {
  "too-large": { text: "Too large for this demo (limit 10 MB). Paste some text or try a sample.", next: "both" },
  empty: { text: "Nothing to read. Choose another file or paste some text.", next: "paste" },
  scan: { text: "No readable text. This preview can't read scans. Try a text PDF or paste text.", next: "paste" },
  locked: { text: "Can't open this file: it is password-protected. Try a sample instead.", next: "sample" },
  corrupt: { text: "Can't open this file. Try a sample instead.", next: "sample" },
  word: { text: "This demo reads PDF and plain text. Word files work in the app.", next: "both" },
  type: { text: "This demo reads PDF and plain text files. Try a PDF, a .txt file or a sample.", next: "sample" },
  timeout: { text: "This PDF took too long to read here. Try a shorter file or paste text.", next: "paste" },
};

const RM = "(prefers-reduced-motion: reduce)";
const PAUSE_KEY = "zm-paused";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const subscribePaused = (cb: () => void) => {
  window.addEventListener(PAUSE_KEY, cb);
  return () => window.removeEventListener(PAUSE_KEY, cb);
};
const noop = () => () => {};
function staticLite() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return new URLSearchParams(location.search).get("lite") === "1" || !!nav.connection?.saveData || (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
}

function useMotionPrefs(): Motion & { setPaused: (p: boolean) => void } {
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(RM).matches, () => false);
  const paused = useSyncExternalStore(subscribePaused, () => sessionStorage.getItem(PAUSE_KEY) === "1", () => false);
  const liteStatic = useSyncExternalStore(noop, staticLite, () => false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (reduced || liteStatic) return;
    // decided at the end of the intro: a median frame over 24 ms means a weak device
    const frames: number[] = [];
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      frames.push(t - last);
      last = t;
      if (frames.length < 180) raf = requestAnimationFrame(tick);
      else {
        const sorted = frames.slice(10).sort((a, b) => a - b);
        if (sorted[Math.floor(sorted.length / 2)] > 24) setSlow(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, liteStatic]);
  const setPaused = useCallback((p: boolean) => {
    sessionStorage.setItem(PAUSE_KEY, p ? "1" : "0");
    window.dispatchEvent(new Event(PAUSE_KEY));
  }, []);
  return { reduced, paused, lite: liteStatic || slow, setPaused };
}

/** Builds a model and times it (ms) for the status line. */
function timedBuild(src: Source) {
  const t0 = performance.now();
  const model = buildModel(src);
  return { model, ms: Math.round(performance.now() - t0) };
}

/** Splits a sentence into plain text and key-phrase runs. */
function markSentence(model: TextModel, sIndex: number) {
  const s = model.sentences[sIndex];
  if (!s) return [];
  const text = s.text;
  const norm = (t: string) => (model.lang === "ar" ? normalizeAr(t) : t.toLowerCase());
  const hay = norm(text);
  const hits: { start: number; end: number; id: number }[] = [];
  for (const p of model.phrases) {
    if (!p.sentences.includes(sIndex)) continue;
    const needle = norm(p.text).replace(/\s+/g, " ");
    // allow plural/hyphen variations by matching the first word stem
    let from = 0;
    while (from < hay.length) {
      const at = hay.indexOf(needle.length > 4 ? needle.slice(0, needle.length - (needle.endsWith("s") ? 1 : 0)) : needle, from);
      if (at < 0) break;
      let end = at + needle.length;
      while (end < hay.length && /[\p{L}-]/u.test(hay[end])) end++;
      if (!hits.some((h) => at < h.end && end > h.start)) hits.push({ start: at, end, id: p.id });
      from = end;
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const out: ({ t: string } | { t: string; id: number })[] = [];
  let i = 0;
  for (const h of hits) {
    if (h.start > i) out.push({ t: text.slice(i, h.start) });
    out.push({ t: text.slice(h.start, h.end), id: h.id });
    i = h.end;
  }
  if (i < text.length) out.push({ t: text.slice(i) });
  return out;
}

export function ZoomHero({ initial }: { initial: TextModel }) {
  const [model, setModel] = useState<TextModel>(initial);
  const [sampleId, setSampleId] = useState<string | null>(SAMPLES[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const keys = useMemo(() => keySentences(model), [model]);
  const [current, setCurrent] = useState<number>(() => keySentences(initial)[0] ?? 0);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [launchFrom, setLaunchFrom] = useState<DOMRect | null>(null);
  const [autoplay, setAutoplay] = useState(true);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const motion = useMotionPrefs();
  const fileRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const pasteRef = useRef<HTMLTextAreaElement>(null);

  const groupLabel = useCallback((g: number) => model.groups[g]?.name ?? "", [model]);

  // pause everything off-screen or in a hidden tab
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const vis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const running = !motion.reduced && !motion.paused && onScreen && tabVisible;

  // autoplay reading: the needle steps through key-phrase sentences (stops for good on interaction)
  useEffect(() => {
    if (!autoplay || !running || motion.lite || keys.length < 2) return;
    const id = window.setInterval(() => {
      setCurrent((c) => {
        const next = keys.find((k) => k > c);
        return next ?? keys[0];
      });
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [autoplay, running, motion.lite, keys]);

  const stopAutoplay = useCallback(() => setAutoplay(false), []);

  const load = useCallback((next: TextModel, from: DOMRect | null, sample: string | null) => {
    setModel(next);
    setSampleId(sample);
    setSelected(null);
    setCurrent(keySentences(next)[0] ?? 0);
    setLaunchFrom(from);
  }, []);

  const runSample = (id: string, el: HTMLElement) => {
    const s = SAMPLES.find((x) => x.id === id)!;
    const { model: m, ms } = timedBuild(s.source);
    load(m, el.getBoundingClientRect(), id);
    setStatus({ tone: "info", text: `Sample lecture, example text (${s.id === "arabic" ? "Arabic" : s.label}). ${m.phrases.length} key phrases in ${m.sentences.length} sentences, found in ${ms} ms.` });
    el.closest("main")?.setAttribute("data-last-ms", String(ms));
  };

  const handleFile = async (file: File, from: DOMRect | null, extraNote?: string) => {
    setBusy(true);
    setStatus({ tone: "info", text: `Reading ${file.name}…` });
    const t0 = performance.now();
    try {
      const res = await readFileText(file);
      const m = buildModel({ key: `file-${Date.now()}`, title: file.name, kind: "file", pages: res.pages, notes: [...res.notes, ...(extraNote ? [extraNote] : [])] });
      const ms = Math.round(performance.now() - t0);
      if (m.sentences.length === 0 || m.phrases.length === 0) {
        setStatus({ tone: "error", text: "No key phrases found in this file. Paste a longer text or try a sample.", next: "both" });
        return;
      }
      load(m, from, null);
      heroRef.current?.setAttribute("data-last-ms", String(ms));
      const pages = res.pagesTotal ? ` from ${Math.min(res.pagesTotal, 20)} ${res.pagesTotal === 1 ? "page" : "pages"}` : "";
      setStatus({ tone: "info", text: [`Read ${file.name}${pages} in ${ms} ms. Found ${m.phrases.length} key phrases.`, ...m.notes].join(" ") });
    } catch (err) {
      const code = err instanceof ReadError ? err.code : "corrupt";
      setStatus({ tone: "error", ...ERRORS[code] });
    } finally {
      setBusy(false);
    }
  };

  const onFiles = (files: FileList | null, from: DOMRect | null) => {
    if (!files || files.length === 0) return;
    const note = files.length > 1 ? `You dropped ${files.length} files; this demo read the first one.` : undefined;
    void handleFile(files[0], from, note);
  };

  const onPaste = () => {
    const text = pasteText.trim();
    if (!text) {
      setStatus({ tone: "error", text: "Nothing to read. Paste some text first.", next: "sample" });
      return;
    }
    const m = buildModel({ key: `paste-${Date.now()}`, title: "Pasted text", kind: "paste", pages: [text] });
    if (m.phrases.length === 0) {
      setStatus({ tone: "error", text: "No key phrases found. Paste a longer text or try a sample.", next: "sample" });
      return;
    }
    load(m, pasteRef.current?.getBoundingClientRect() ?? null, null);
    setStatus({ tone: "info", text: [`Read your text. Found ${m.phrases.length} key phrases.`, ...m.notes].join(" ") });
  };

  const clear = () => {
    setPasteText("");
    if (fileRef.current) fileRef.current.value = "";
    load(buildModel(SAMPLES[0].source), null, SAMPLES[0].id);
    setStatus({ tone: "info", text: "Cleared. Your text is gone from this page; showing the sample lecture." });
  };

  const select = (id: number | null) => {
    setSelected(id);
    stopAutoplay();
    if (id != null) {
      const p = model.phrases[id];
      const here = p.sentences.find((s) => model.sentences[s].part === p.part) ?? p.sentences[0];
      setCurrent(here);
    }
  };

  const step = (delta: number) => {
    stopAutoplay();
    setCurrent((c) => Math.max(0, Math.min(model.sentences.length - 1, c + delta)));
  };
  const jumpKey = (delta: 1 | -1) => {
    stopAutoplay();
    setCurrent((c) => (delta > 0 ? keys.find((k) => k > c) ?? keys[0] : [...keys].reverse().find((k) => k < c) ?? keys[keys.length - 1]));
  };

  const onSliderKey = (e: React.KeyboardEvent) => {
    const rtl = model.dir === "rtl";
    const map: Record<string, () => void> = {
      ArrowRight: () => step(rtl ? -1 : 1),
      ArrowLeft: () => step(rtl ? 1 : -1),
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      PageDown: () => jumpKey(1),
      PageUp: () => jumpKey(-1),
      Home: () => (stopAutoplay(), setCurrent(0)),
      End: () => (stopAutoplay(), setCurrent(model.sentences.length - 1)),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };

  const isSample = model.kind === "sample";
  const sample = SAMPLES.find((s) => s.id === sampleId);
  const sentence = model.sentences[current];
  const marked = useMemo(() => markSentence(model, current), [model, current]);
  const sel = selected != null ? model.phrases[selected] : null;
  const ranked = useMemo(() => [...model.phrases].sort((a, b) => b.score - a.score), [model]);
  const rootCls = `zm${motion.paused ? " zm-paused" : ""}${motion.lite ? " zm-lite" : ""}${!onScreen || !tabVisible ? " zm-offscreen" : ""}`;

  return (
    <main
      id="main"
      ref={heroRef}
      className={rootCls}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        onFiles(e.dataTransfer.files, dropRef.current?.getBoundingClientRect() ?? null);
      }}
    >
      <section className="zm-hero" aria-labelledby="zm-title">
          <h1 id="zm-title" className="zm-h1">
            Drop your notes. Get a map of linked ideas.
          </h1>
          <p className="zm-lede">
            Each ring is a part of your file, each tick a sentence, each mark a key phrase. Links join phrases that share a sentence.
          </p>

        <div className="zm-instrument">
          <div className="zm-dial-wrap" data-drop={dragOver ? "on" : undefined}>
            {!motion.reduced ? (
              <button type="button" className="zm-btn zm-btn-sm zm-pause" onClick={() => motion.setPaused(!motion.paused)}>
                {motion.paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                <span>
                  {motion.paused ? "Play" : "Pause"}
                  <span className="sr-only"> motion</span>
                </span>
              </button>
            ) : null}
            <Instrument
              model={model}
              selected={selected}
              current={current}
              motion={motion}
              launchFrom={launchFrom}
              onSelect={select}
              onScrub={(s) => {
                stopAutoplay();
                setCurrent(s);
              }}
              onInteract={stopAutoplay}
              groupLabel={groupLabel}
            />
            <div
              className="zm-slider"
              role="slider"
              tabIndex={0}
              aria-label="Reading needle"
              aria-valuemin={1}
              aria-valuemax={model.sentences.length}
              aria-valuenow={current + 1}
              aria-valuetext={`Sentence ${current + 1} of ${model.sentences.length}`}
              onKeyDown={onSliderKey}
              onFocus={stopAutoplay}
            />
          </div>

          <div className="zm-captions">
            <p>{CAPTION}</p>
            <p>Quick on-device preview. The real app uses Gemini.</p>
            {!isSample ? (
              <button type="button" className="zm-link" onClick={clear}>
                Clear and show the sample
              </button>
            ) : null}
          </div>
        </div>

          <div ref={dropRef} className={`zm-drop${dragOver ? " is-over" : ""}${busy ? " is-busy" : ""}`} role="region" aria-label="Add your own file">
            <div className="zm-drop-row">
              <label className="zm-btn zm-btn-solid">
                <input
                  ref={fileRef}
                  type="file"
                  name="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                  className="sr-only"
                  onChange={(e) => onFiles(e.target.files, dropRef.current?.getBoundingClientRect() ?? null)}
                />
                {busy ? "Reading…" : "Choose a file"}
              </label>
              <span className="zm-drop-hint">or drop a PDF or .txt here</span>
              <button type="button" className="zm-link" aria-expanded={pasteOpen} aria-controls="zm-paste" onClick={() => setPasteOpen((o) => !o)}>
                {pasteOpen ? "Hide the text box" : "Paste text instead"}
              </button>
            </div>
            <p className="zm-privacy">Your file stays on this device. Nothing is uploaded.</p>
            {pasteOpen ? (
              <div id="zm-paste" className="zm-paste">
                <label htmlFor="zm-paste-box" className="zm-mono-label">
                  Your text
                </label>
                <textarea id="zm-paste-box" name="notes" autoComplete="off" ref={pasteRef} dir="auto" rows={5} value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
                <button type="button" className="zm-btn" onClick={onPaste}>
                  Map this text
                </button>
              </div>
            ) : null}
          </div>

          <div className="zm-samples" role="group" aria-labelledby="zm-samples-label">
            <span id="zm-samples-label" className="zm-mono-label">
              Sample lectures, example text
            </span>
            <div className="zm-sample-row">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`zm-btn zm-chip${isSample && sampleId === s.id ? " is-on" : ""}`}
                  aria-pressed={isSample && sampleId === s.id}
                  onClick={(e) => runSample(s.id, e.currentTarget)}
                  lang={s.id === "arabic" ? "ar" : undefined}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`zm-status${status?.tone === "error" ? " is-error" : ""}`} role="status" aria-live="polite">
            {status ? (
              <>
                <span>{status.text}</span>
                {status.next && status.next !== "paste" ? (
                  <button type="button" className="zm-link" onClick={(e) => runSample(SAMPLES[0].id, e.currentTarget)}>
                    Try a sample
                  </button>
                ) : null}
                {status.next && status.next !== "sample" ? (
                  <button
                    type="button"
                    className="zm-link"
                    onClick={() => {
                      setPasteOpen(true);
                      requestAnimationFrame(() => document.getElementById("zm-paste-box")?.focus());
                    }}
                  >
                    Paste text
                  </button>
                ) : null}
              </>
            ) : null}
          </div>

          <div className="zm-readout" dir={model.dir}>
            <div className="zm-readout-head">
              <span className="zm-mono-label" dir="ltr">
                {isSample ? `Sample · ${sample?.subject ?? model.title}` : model.title}
              </span>
              <span className="zm-mono-label" dir="ltr">
                Sentence {current + 1}/{model.sentences.length} · {model.parts[sentence?.part ?? 0]?.label}
              </span>
            </div>
            <p className="zm-sentence" dir="auto" lang={model.lang === "ar" ? "ar" : undefined}>
              {marked.map((seg, i) =>
                "id" in seg ? (
                  <button
                    key={i}
                    type="button"
                    className={`zm-inline${selected === seg.id ? " is-on" : ""}`}
                    style={{ "--g": `var(--zm-g${model.phrases[seg.id].group})` } as CSSProperties}
                    onClick={() => select(selected === seg.id ? null : seg.id)}
                  >
                    {seg.t}
                  </button>
                ) : (
                  <Fragment key={i}>{seg.t}</Fragment>
                ),
              )}
            </p>
            <div className="zm-readout-foot" dir="ltr">
              <button type="button" className="zm-btn zm-btn-sm" onClick={() => step(-1)}>
                Previous<span className="sr-only"> sentence</span>
              </button>
              <button type="button" className="zm-btn zm-btn-sm" onClick={() => step(1)}>
                Next<span className="sr-only"> sentence</span>
              </button>
              {sel ? (
                <span className="zm-linked" dir="auto">
                  <span className="zm-mono-label">Linked to</span>{" "}
                  {linkedTo(model, sel.id).slice(0, 4).map((id) => (
                    <button key={id} type="button" className="zm-inline" style={{ "--g": `var(--zm-g${model.phrases[id].group})` } as CSSProperties} onClick={() => select(id)}>
                      {model.phrases[id].text}
                    </button>
                  ))}
                  {linkedTo(model, sel.id).length === 0 ? <span>no other phrase</span> : null}
                </span>
              ) : null}
            </div>
          </div>

          <ul className="zm-legend" aria-label="Concept groups">
            {model.groups.map((g) => (
              <li key={g.id}>
                <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                  <path d={markerPath(g.id, 10, 10, 6)} style={{ fill: `var(--zm-g${g.id})` }} />
                </svg>
                <span dir="auto">{g.name}</span>
                <span className="zm-count">
                  {g.phrases.length} {g.phrases.length === 1 ? "phrase" : "phrases"}, {GROUP_SHAPE_NAMES[g.id]}
                </span>
              </li>
            ))}
          </ul>

      </section>

      <section className="zm-list" aria-labelledby="zm-list-title">
        <h2 id="zm-list-title" className="zm-h2">
          Every key phrase on the dial
        </h2>
        <p className="zm-method">
          How this preview works: it counts word groups that repeat, keeps the strongest, and links two phrases when they share a sentence or sit in neighbouring sentences. Groups gather phrases that often appear together.
        </p>
        <ol className="zm-phrases" dir={model.dir}>
          {ranked.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={selected === p.id} className={`zm-phrase${selected === p.id ? " is-on" : ""}`} onClick={() => select(selected === p.id ? null : p.id)}>
                <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                  <path d={markerPath(p.group, 10, 10, 6)} style={{ fill: `var(--zm-g${p.group})` }} />
                </svg>
                <span className="zm-phrase-text" dir="auto">
                  {p.text}
                </span>
                <span className="zm-count" dir="ltr">
                  {p.count} mentions · {model.parts[p.part]?.label} · {groupLabel(p.group)} group
                </span>
                {linkedTo(model, p.id).length ? (
                  <span className="zm-phrase-links" dir="auto">
                    Linked to {linkedTo(model, p.id).slice(0, 3).map((id) => model.phrases[id].text).join(", ")}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
