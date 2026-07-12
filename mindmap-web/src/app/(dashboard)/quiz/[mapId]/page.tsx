"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { Loader2, Sparkles, ArrowLeft } from "lucide-react";
import FlashcardDeck from "@/components/flashcards/FlashcardDeck";
import type { Flashcard } from "@/types/map";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function useThreeBackground(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let w = el.clientWidth || 1;
    let h = el.clientHeight || 1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    camera.position.z = 40;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    const COUNT = 95;
    const positions = new Float32Array(COUNT * 3);
    let seed = 13;
    const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (rng() - 0.5) * 90;
      positions[i * 3 + 1] = (rng() - 0.5) * 60;
      positions[i * 3 + 2] = (rng() - 0.5) * 40;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.55, transparent: true, opacity: 0.8 });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const linePos: number[] = [];
    for (let i = 0; i < COUNT; i++) {
      for (let j = i + 1; j < COUNT; j++) {
        const dx = positions[i*3]-positions[j*3], dy = positions[i*3+1]-positions[j*3+1], dz = positions[i*3+2]-positions[j*3+2];
        if (Math.sqrt(dx*dx+dy*dy+dz*dz) < 14) {
          linePos.push(positions[i*3],positions[i*3+1],positions[i*3+2], positions[j*3],positions[j*3+1],positions[j*3+2]);
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linePos), 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.18 });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    let raf = 0, t = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      t += 0.0014;
      points.rotation.y = t; lines.rotation.y = t;
      points.rotation.x = Math.sin(t * 0.5) * 0.1; lines.rotation.x = Math.sin(t * 0.5) * 0.1;
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      w = el.clientWidth || 1; h = el.clientHeight || 1;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose(); mat.dispose(); lineGeo.dispose(); lineMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [ref]);
}

export default function QuizSessionPage() {
  const { mapId } = useParams<{ mapId: string }>();
  const router = useRouter();

  const bgRef    = useRef<HTMLDivElement>(null);
  const headRef  = useRef<HTMLDivElement>(null);
  const bodyRef  = useRef<HTMLDivElement>(null);

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [mapTitle,   setMapTitle]   = useState("");
  const [status,     setStatus]     = useState<"loading" | "generating" | "ready" | "error">("loading");
  const [message,    setMessage]    = useState("");

  useThreeBackground(bgRef);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        try {
          const mapRes = await fetch(`/api/maps/${mapId}`);
          if (mapRes.ok) {
            const m = await mapRes.json();
            if (!cancelled) setMapTitle(m.map?.title ?? m.title ?? "");
          }
        } catch {}

        const res = await fetch(`/api/flashcards?mapId=${mapId}`);
        const data = res.ok ? await res.json().catch(() => ({ flashcards: [] })) : { flashcards: [] };
        let cards: Flashcard[] = data.flashcards ?? [];

        if (cards.length === 0) {
          if (!cancelled) setStatus("generating");
          const gen = await fetch("/api/ai/quiz", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mapId, count: 10 }),
          });
          if (!gen.ok) {
            const msg = gen.status === 404
              ? "Quiz generator not found. Check the API route name."
              : "Failed to generate quiz. Please try again.";
            throw new Error(msg);
          }
          const genData = await gen.json().catch(() => ({ flashcards: [] }));
          cards = genData.flashcards ?? [];
        }

        if (cards.length === 0) throw new Error("No flashcards available for this map.");
        if (!cancelled) { setFlashcards(cards); setStatus("ready"); }
      } catch (err: any) {
        if (!cancelled) { setMessage(err.message ?? "Something went wrong."); setStatus("error"); }
      }
    })();
    return () => { cancelled = true; };
  }, [mapId]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(headRef.current, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", clearProps: "opacity,transform" });
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (status === "ready" && bodyRef.current) {
      gsap.fromTo(bodyRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", clearProps: "opacity,transform" });
    }
  }, [status]);

  const handleComplete = async (results: { flashcardId: string; isCorrect: boolean }[]) => {
    const score = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId, score, total, answers: results }),
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.error("Session save failed:", res.status, detail);
      }
    } catch (err) {
      console.error("Session save request threw:", err);
    }
    const pct = Math.round((score / total) * 100);
    router.push(`/quiz/${mapId}/results?score=${score}&total=${total}&pct=${pct}`);
  };

  return (
    <div className="relative min-h-full overflow-hidden bg-[#040308]">
      <div ref={bgRef} style={{ position: "absolute", inset: 0, minHeight: "100%", pointerEvents: "none" }} />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 70%, rgba(4,3,8,0.93) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative" style={{ zIndex: 10, padding: "2rem 1.5rem", color: "#f0ebff" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <button
            onClick={() => router.push("/study")}
            className="inline-flex items-center gap-1.5 text-sm transition-colors mb-6"
            style={{ color: "rgba(196,181,253,.6)", background: "transparent", border: "none", cursor: "pointer" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#c4b5fd")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(196,181,253,.6)")}
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Study
          </button>

          <div ref={headRef} className="mb-7">
            <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 backdrop-blur-sm">
              <Sparkles className="w-3 h-3" style={{ color: "#a78bfa" }} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Flashcard quiz</span>
            </div>
            <h1 className={`${anton.className} text-[clamp(1.8rem,4.5vw,3.2rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff]`}>
              Quiz{" "}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">session.</span>
            </h1>
            {mapTitle && <p className="text-sm mt-2" style={{ color: "rgba(196,181,253,.5)" }}>{mapTitle}</p>}
          </div>

          {(status === "loading" || status === "generating") && (
            <div className="flex flex-col items-center gap-3.5" style={{ padding: "4rem 0" }}>
              {status === "generating"
                ? <Sparkles className="w-8 h-8" style={{ color: "#a78bfa" }} />
                : <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#a78bfa" }} />}
              <p className="text-sm" style={{ color: "rgba(196,181,253,.6)" }}>
                {status === "generating" ? "Generating quiz with AI…" : "Loading your quiz…"}
              </p>
            </div>
          )}

          {status === "error" && (
            <div className="text-center" style={{ padding: "3rem 0" }}>
              <p className="text-sm mb-4" style={{ color: "#f87171" }}>{message}</p>
              <button
                onClick={() => router.push("/study")}
                className="rounded-lg text-sm font-semibold"
                style={{ padding: ".55rem 1.1rem", color: "#c4b5fd", background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.2)", cursor: "pointer" }}
              >
                Back to Study
              </button>
            </div>
          )}

          {status === "ready" && (
            <div ref={bodyRef}>
              <FlashcardDeck flashcards={flashcards} onComplete={handleComplete} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}