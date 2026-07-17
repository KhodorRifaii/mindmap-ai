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

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function useThreeBackground(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let w = el.clientWidth || 1;
    let h = el.clientHeight || 1;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.03);
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 500);
    camera.position.set(4, 0, 18);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x040308, 0);
    el.appendChild(renderer.domElement);

    const rand = makeRng(67);
    const N = 50;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nBase: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 12, 12);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 3 + Math.pow(rand(), 0.78) * 10;
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      );
      nPos.push(p);
      nPh.push(rand() * Math.PI * 2);
      const hue = 0.74 - (r / 13) * 0.22;
      const col = new THREE.Color().setHSL(hue, 0.82, 0.65);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 });
      nMats.push(mat);
      const sc = 0.55 + rand() * 0.85;
      nBase.push(sc);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(p);
      m.scale.setScalar(sc);
      scene.add(m);
      nMeshes.push(m);
    }

    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(196,181,253,1)");
      gr.addColorStop(0.3, "rgba(124,58,237,.4)");
      gr.addColorStop(1, "rgba(34,211,238,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nPos.forEach((p, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p);
      const sc = (0.8 + rand() * 0.9) * nBase[i];
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    type Edge = { a: number; b: number };
    const edges: Edge[] = [];
    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.2) {
          edges.push({ a: i, b: j });
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
        }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.12 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pulseCount = reduce ? 0 : Math.min(9, edges.length);
    const pulseGeo = new THREE.BufferGeometry();
    const pulsePos = new Float32Array(pulseCount * 3);
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulses = Array.from({ length: pulseCount }, () => ({
      e: (rand() * edges.length) | 0,
      t: rand(),
      spd: 0.13 + rand() * 0.3,
    }));
    const pulseMat = new THREE.PointsMaterial({ map: glowTex, color: 0xc4b5fd, size: 0.42, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    if (pulseCount) scene.add(pulsePoints);

    const DUST = 320;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.24 }));
    scene.add(dust);

    const tmp = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0;
    let angle = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      angle += reduce ? 0.0002 : 0.0008;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.06;

      for (let i = 0; i < N; i++) {
        nMeshes[i].scale.setScalar(nBase[i] * (1 + 0.13 * Math.sin(t * 0.8 + nPh[i])));
        nMats[i].opacity = 0.34 + 0.3 * Math.sin(t * 0.7 + nPh[i]);
      }

      for (let k = 0; k < pulseCount; k++) {
        const pu = pulses[k];
        pu.t += pu.spd * 0.016;
        if (pu.t >= 1) {
          pu.t = 0;
          pu.e = (Math.random() * edges.length) | 0;
          pu.spd = 0.13 + Math.random() * 0.3;
        }
        const ed = edges[pu.e];
        tmp.copy(nPos[ed.a]).lerp(nPos[ed.b], pu.t);
        pulsePos[k * 3] = tmp.x;
        pulsePos[k * 3 + 1] = tmp.y;
        pulsePos[k * 3 + 2] = tmp.z;
      }
      if (pulseCount) pulseGeo.attributes.position.needsUpdate = true;

      dust.rotation.y = t * 0.005;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      w = el.clientWidth || 1;
      h = el.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      sGeo.dispose();
      eGeo.dispose();
      eMat.dispose();
      dustGeo.dispose();
      glowTex.dispose();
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
      } catch (err) {
        if (!cancelled) {
          setMessage(err instanceof Error ? err.message : "Something went wrong.");
          setStatus("error");
        }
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
    const pct = total ? Math.round((score / total) * 100) : 0;
    router.push(`/quiz/${mapId}/results?score=${score}&total=${total}&pct=${pct}`);
  };

  return (
    <div className="relative min-h-full overflow-hidden bg-[#040308]">
      <div ref={bgRef} style={{ position: "absolute", inset: 0, minHeight: "100%", pointerEvents: "none" }} />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative qz-container" style={{ zIndex: 10, color: "#f0ebff" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <button
            onClick={() => router.push("/study")}
            className="inline-flex items-center gap-1.5 text-sm transition-colors mb-6"
            style={{ color: "rgba(196,181,253,.6)", background: "transparent", border: "none", cursor: "pointer" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#c4b5fd")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(196,181,253,.6)")}
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to study
          </button>

          <div ref={headRef} className="mb-7">
            <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 backdrop-blur-sm">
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
            <div className="flex flex-col items-center gap-4" style={{ padding: "4rem 0" }}>
              {status === "generating" ? (
                <div style={{ position: "relative", width: 56, height: 56, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(167,139,250,.15)" }} />
                  <span className="qz-spin" style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "#a78bfa", borderRightColor: "#22d3ee" }} />
                  <Sparkles className="w-6 h-6 qz-pulse" style={{ color: "#c4b5fd" }} />
                </div>
              ) : (
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#a78bfa" }} />
              )}
              <div style={{ textAlign: "center" }}>
                <p className="text-sm" style={{ color: "rgba(196,181,253,.75)" }}>
                  {status === "generating" ? "Generating your quiz with AI" : "Loading your quiz…"}
                </p>
                {status === "generating" && (
                  <p className="text-xs mt-1.5" style={{ color: "rgba(196,181,253,.4)" }}>Building questions from your map — this takes a few seconds.</p>
                )}
              </div>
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
                Back to study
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

      <style>{`
        @keyframes qzSpin{to{transform:rotate(360deg)}}
        @keyframes qzPulse{0%,100%{opacity:.5;transform:scale(.9)}50%{opacity:1;transform:scale(1.05)}}
        .qz-spin{animation:qzSpin 1s linear infinite}
        .qz-pulse{animation:qzPulse 1.6s ease-in-out infinite}
      `}</style>

      <style>{`
        .qz-container { padding: 2rem 1.5rem; }
        @media (max-width: 640px) { .qz-container { padding: 1.5rem 1rem; } }
      `}</style>
    </div>
  );
}