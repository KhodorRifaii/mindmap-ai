"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { Loader2, ArrowRight, Trophy, Target, TrendingUp } from "lucide-react";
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

    const COUNT = 110;
    const positions = new Float32Array(COUNT * 3);
    let seed = 7;
    const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (rng() - 0.5) * 90;
      positions[i * 3 + 1] = (rng() - 0.5) * 60;
      positions[i * 3 + 2] = (rng() - 0.5) * 40;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.55, transparent: true, opacity: 0.85 });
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
    const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22 });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    let raf = 0;
    let t = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      t += 0.0015;
      points.rotation.y = t;
      lines.rotation.y = t;
      points.rotation.x = Math.sin(t * 0.5) * 0.1;
      lines.rotation.x = Math.sin(t * 0.5) * 0.1;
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
      geo.dispose(); mat.dispose();
      lineGeo.dispose(); lineMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, [ref]);
}

export default function QuizHistoryPage() {
  const bgRef   = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading,  setLoading]  = useState(true);

  useThreeBackground(bgRef);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/sessions", { cache: "no-store" });
        const data = res.ok ? await res.json() : { sessions: [] };
        setSessions(data.sessions ?? []);
      } catch {}
      setLoading(false);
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

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 70%, rgba(4,3,8,0.93) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative" style={{ zIndex: 10, padding: "2rem 1.5rem", color: "#f0ebff" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div ref={headRef} className="mb-7">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Your sessions</span>
            </div>
            <h1 className={`${anton.className} text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff]`}>
              Quiz{" "}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">history.</span>
            </h1>
          </div>

          {!loading && totalQuizzes > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-8">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div
                  key={label}
                  data-stat
                  className="rounded-2xl p-4"
                  style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)" }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className="w-4 h-4" style={{ color: tone }} />
                    <span className="text-xs" style={{ color: "rgba(196,181,253,.45)" }}>{label}</span>
                  </div>
                  <p className="text-2xl font-bold" style={{ color: tone }}>{value}</p>
                </div>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#a78bfa" }} />
            </div>
          )}

          {!loading && sessions.length === 0 && (
            <div className="text-center py-12">
              <p className="text-sm mb-4" style={{ color: "rgba(196,181,253,.5)" }}>No quiz sessions yet.</p>
              <Link href="/study" className="text-sm font-semibold" style={{ color: "#a78bfa" }}>Start studying →</Link>
            </div>
          )}

          {!loading && sessions.length > 0 && (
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
                    style={{ padding: "1rem 1.1rem", background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)", textDecoration: "none" }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.16)"; e.currentTarget.style.transform = "translateY(0)"; }}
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
          )}
        </div>
      </div>
    </div>
  );
}