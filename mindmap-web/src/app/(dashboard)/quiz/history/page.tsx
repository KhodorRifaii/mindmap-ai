"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { ArrowRight, Trophy, Target, TrendingUp } from "lucide-react";
import { timeAgo } from "@/lib/utils";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

interface SessionRow {
  id: string;
  mapId: string;
  mapTitle?: string;
  score: number;
  total: number;
  completedAt: string;
}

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

    const rand = makeRng(53);
    const N = 52;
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
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82 });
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.13 });
    const lines = new THREE.LineSegments(eGeo, eMat);
    scene.add(lines);

    const pulseCount = reduce ? 0 : Math.min(10, edges.length);
    const pulseGeo = new THREE.BufferGeometry();
    const pulsePos = new Float32Array(pulseCount * 3);
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulses = Array.from({ length: pulseCount }, () => ({
      e: (rand() * edges.length) | 0,
      t: rand(),
      spd: 0.13 + rand() * 0.3,
    }));
    const pulseMat = new THREE.PointsMaterial({ map: glowTex, color: 0xc4b5fd, size: 0.45, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    if (pulseCount) scene.add(pulsePoints);

    const DUST = 340;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.26 }));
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
        nMats[i].opacity = 0.36 + 0.3 * Math.sin(t * 0.7 + nPh[i]);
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

const glassCard: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))",
  border: "1px solid rgba(139,92,246,.18)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
};

function HistorySkeleton() {
  const shim: React.CSSProperties = { background: "linear-gradient(90deg,rgba(255,255,255,.03) 0%,rgba(167,139,250,.11) 50%,rgba(255,255,255,.03) 100%)", backgroundSize: "200% 100%", animation: "qhShim 1.5s ease-in-out infinite", borderRadius: 8 };
  return (
    <>
      <div className="grid grid-cols-3 gap-3 mb-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl p-4" style={glassCard}>
            <div style={{ ...shim, width: "60%", height: 11, marginBottom: 12 }} />
            <div style={{ ...shim, width: "45%", height: 26 }} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl" style={{ ...glassCard, padding: "1rem 1.1rem" }}>
            <div style={{ ...shim, width: 48, height: 48, borderRadius: "50%", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ ...shim, width: "55%", height: 13, marginBottom: 8 }} />
              <div style={{ ...shim, width: "35%", height: 10 }} />
            </div>
          </div>
        ))}
      </div>
      <style>{`@keyframes qhShim{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </>
  );
}

export default function QuizHistoryPage() {
  const bgRef   = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useThreeBackground(bgRef);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/sessions", { cache: "no-store" });
        if (!res.ok) throw new Error("We couldn't load your quiz history. Try again.");
        const data = await res.json();
        setSessions(data.sessions ?? []);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(headRef.current, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" });
      gsap.fromTo("[data-stat]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power3.out", delay: 0.1, clearProps: "opacity,transform" });
      gsap.fromTo("[data-row]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power3.out", delay: 0.2, clearProps: "opacity,transform" });
    });
    return () => ctx.revert();
  }, [loading, sessions]);

  const totalQuizzes = sessions.length;
  const avgPct = totalQuizzes
    ? Math.round(sessions.reduce((a, s) => a + (s.total ? (s.score / s.total) * 100 : 0), 0) / totalQuizzes)
    : 0;
  const best = totalQuizzes
    ? Math.max(...sessions.map((s) => (s.total ? Math.round((s.score / s.total) * 100) : 0)))
    : 0;

  const stats = [
    { label: "Quizzes taken", value: `${totalQuizzes}`, icon: Target,     tone: "#a78bfa" },
    { label: "Average score", value: `${avgPct}%`,      icon: TrendingUp, tone: "#22d3ee" },
    { label: "Best score",    value: `${best}%`,        icon: Trophy,     tone: "#4ade80" },
  ];

  return (
    <div className="relative min-h-full overflow-hidden bg-[#040308]">
      <div ref={bgRef} style={{ position: "absolute", inset: 0, minHeight: "100%", pointerEvents: "none" }} />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative qz-container" style={{ zIndex: 10, color: "#f0ebff" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div ref={headRef} className="mb-7">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 backdrop-blur-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Your sessions</span>
            </div>
            <h1 className={`${anton.className} text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff]`}>
              Quiz{" "}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">history.</span>
            </h1>
          </div>

          {loading ? (
            <HistorySkeleton />
          ) : loadError ? (
            <div className="text-center py-12">
              <p className="text-sm mb-4" style={{ color: "rgba(248,113,113,.7)" }}>{loadError}</p>
              <Link href="/study" className="text-sm font-semibold" style={{ color: "#a78bfa" }}>Back to studying →</Link>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-14 flex flex-col items-center gap-3">
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: 16, background: "rgba(139,92,246,.1)", border: "1px solid rgba(139,92,246,.18)" }}>
                <Target className="w-6 h-6" style={{ color: "rgba(167,139,250,.5)" }} />
              </div>
              <p className="text-sm" style={{ color: "rgba(196,181,253,.5)" }}>No quiz sessions yet. Your results will appear here.</p>
              <Link href="/study" className="text-sm font-semibold" style={{ color: "#a78bfa" }}>Start studying →</Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 mb-8">
                {stats.map(({ label, value, icon: Icon, tone }) => (
                  <div
                    key={label}
                    data-stat
                    className="rounded-2xl p-4"
                    style={glassCard}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="w-4 h-4" style={{ color: tone }} />
                      <span className="text-xs" style={{ color: "rgba(196,181,253,.45)" }}>{label}</span>
                    </div>
                    <p className="text-2xl font-bold" style={{ color: tone }}>{value}</p>
                  </div>
                ))}
              </div>

              <div ref={listRef} className="flex flex-col gap-2.5">
                {sessions.map((s) => {
                  const pct = s.total ? Math.round((s.score / s.total) * 100) : 0;
                  const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
                  return (
                    <Link
                      key={s.id}
                      href={`/quiz/${s.mapId}`}
                      data-row
                      className="flex items-center gap-4 rounded-2xl transition-all"
                      style={{ padding: "1rem 1.1rem", ...glassCard, textDecoration: "none" }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.55)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.18)"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)"; }}
                    >
                      <div
                        className="flex items-center justify-center shrink-0"
                        style={{ width: 48, height: 48, borderRadius: "50%", border: `2px solid ${tone}`, boxShadow: `0 0 14px ${tone}33` }}
                      >
                        <span className="text-xs font-bold" style={{ color: tone }}>{pct}%</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "#f0ebff" }}>{s.mapTitle ?? "Untitled map"}</p>
                        <p className="text-xs mt-0.5" style={{ color: "rgba(196,181,253,.45)" }}>
                          {s.score}/{s.total} correct · {timeAgo(s.completedAt)}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0" style={{ color: "rgba(167,139,250,.4)" }} />
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .qz-container { padding: 2rem 1.5rem; }
        @media (max-width: 640px) { .qz-container { padding: 1.5rem 1rem; } }
      `}</style>
    </div>
  );
}