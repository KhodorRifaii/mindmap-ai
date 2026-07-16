"use client";

import { Suspense, useEffect, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { RotateCcw, Home, Trophy } from "lucide-react";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function useThreeBackground(ref: React.RefObject<HTMLDivElement | null>, tone: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let w = el.clientWidth || 1, h = el.clientHeight || 1;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.012);
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    camera.position.z = 45;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch { return; }
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x040308, 0);
    el.appendChild(renderer.domElement);

    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.4, "rgba(255,255,255,.5)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();

    const COUNT = 150;
    const positions = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    const drift = new Float32Array(COUNT);
    let seed = 21;
    const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (rng() - 0.5) * 100;
      positions[i * 3 + 1] = (rng() - 0.5) * 80;
      positions[i * 3 + 2] = (rng() - 0.5) * 40;
      speeds[i] = 0.02 + rng() * 0.05;
      drift[i] = (rng() - 0.5) * 0.01;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ map: glowTex, color: tone, size: 0.9, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const pos = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < COUNT; i++) {
        pos[i * 3 + 1] += reduce ? speeds[i] * 0.3 : speeds[i];
        pos[i * 3] += drift[i];
        if (pos[i * 3 + 1] > 40) { pos[i * 3 + 1] = -40; }
      }
      geo.attributes.position.needsUpdate = true;
      points.rotation.y += 0.0006;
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
      geo.dispose(); mat.dispose(); glowTex.dispose();
      renderer.dispose(); renderer.forceContextLoss?.();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [ref, tone]);
}

function ResultsInner() {
  const { mapId } = useParams<{ mapId: string }>();
  const router = useRouter();
  const params = useSearchParams();

  const bgRef    = useRef<HTMLDivElement>(null);
  const cardRef  = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<SVGCircleElement>(null);
  const pctRef   = useRef<HTMLParagraphElement>(null);

  const score = Number(params.get("score") ?? 0);
  const total = Number(params.get("total") ?? 0);
  const pct   = Number(params.get("pct") ?? (total ? Math.round((score / total) * 100) : 0));

  const toneHex = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
  const toneNum = pct >= 80 ? 0x4ade80 : pct >= 50 ? 0xfbbf24 : 0xf87171;
  const msg = pct >= 80 ? "Excellent work!" : pct >= 50 ? "Good effort — keep going." : "Keep practicing.";

  useThreeBackground(bgRef, toneNum);

  const r = 52, circ = 2 * Math.PI * r;

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(cardRef.current, { opacity: 0, scale: 0.9, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: "back.out(1.4)", clearProps: "opacity,transform" });
    }
    if (ringRef.current) {
      const obj = { v: 0 };
      gsap.to(obj, { v: (pct / 100) * circ, duration: 1.3, ease: "power2.out", delay: 0.3,
        onUpdate: () => { if (ringRef.current) ringRef.current.style.strokeDasharray = `${obj.v} ${circ}`; } });
    }
    if (pctRef.current) {
      const obj = { v: 0 };
      gsap.to(obj, { v: pct, duration: 1.3, ease: "power2.out", delay: 0.3,
        onUpdate: () => { if (pctRef.current) pctRef.current.textContent = `${Math.round(obj.v)}%`; } });
    }
  }, [pct, circ]);

  return (
    <div className="relative min-h-full overflow-hidden bg-[#040308]">
      <div ref={bgRef} style={{ position: "absolute", inset: 0, minHeight: "100%", pointerEvents: "none" }} />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 70% 60% at 50% 40%, transparent 0%, rgba(4,3,8,0.45) 70%, rgba(4,3,8,0.92) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative flex items-center justify-center" style={{ zIndex: 10, minHeight: "100%", padding: "2rem", color: "#f0ebff" }}>
        <div
          ref={cardRef}
          className="text-center"
          style={{
            maxWidth: 440, width: "100%", padding: "2.75rem 2rem", borderRadius: 24,
            background: "linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.025))",
            border: "1px solid rgba(139,92,246,.2)",
            backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
            boxShadow: `0 30px 80px -25px ${toneHex}55, inset 0 1px 0 rgba(255,255,255,.09)`,
          }}
        >
          <div className="inline-flex mb-3" style={{ color: toneHex, filter: `drop-shadow(0 0 12px ${toneHex}66)` }}><Trophy className="w-9 h-9" /></div>
          <h1 className={`${anton.className} text-[2rem] uppercase leading-none tracking-[-0.01em]`} style={{ color: "#f4f0ff" }}>Complete.</h1>
          <p className="text-sm mb-7 mt-2" style={{ color: "rgba(196,181,253,.5)" }}>{msg}</p>

          <div style={{ position: "relative", width: 150, height: 150, margin: "0 auto 28px" }}>
            <svg width="150" height="150" viewBox="0 0 150 150">
              <circle cx="75" cy="75" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="10" />
              <circle ref={ringRef} cx="75" cy="75" r={r} fill="none" stroke={toneHex} strokeWidth="10"
                strokeDasharray={`0 ${circ}`} strokeLinecap="round" transform="rotate(-90 75 75)"
                style={{ filter: `drop-shadow(0 0 6px ${toneHex}88)` }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <p ref={pctRef} className="font-extrabold" style={{ fontSize: "1.9rem", color: toneHex }}>0%</p>
              <p className="text-xs" style={{ color: "rgba(196,181,253,.5)" }}>{score} / {total} correct</p>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <button
              onClick={() => router.push(`/quiz/${mapId}`)}
              className="inline-flex items-center gap-2 rounded-xl text-sm font-semibold transition-transform"
              style={{ padding: ".7rem 1.2rem", color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", border: "none", cursor: "pointer", boxShadow: "0 0 24px -6px rgba(167,139,250,.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
            >
              <RotateCcw className="w-4 h-4" /> Retry quiz
            </button>
            <button
              onClick={() => router.push("/study")}
              className="inline-flex items-center gap-2 rounded-xl text-sm font-semibold transition-colors"
              style={{ padding: ".7rem 1.2rem", color: "#c4b5fd", background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.2)", cursor: "pointer" }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,.4)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,.2)")}
            >
              <Home className="w-4 h-4" /> Study home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function QuizResultsPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100%", background: "#040308" }} />}>
      <ResultsInner />
    </Suspense>
  );
}