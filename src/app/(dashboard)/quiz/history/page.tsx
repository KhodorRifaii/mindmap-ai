"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { gsap } from "gsap";
import { Loader2, History, ArrowRight, Trophy, Target, TrendingUp } from "lucide-react";
import { timeAgo } from "@/lib/utils";

interface SessionRow {
  id: string;
  mapId: string;
  mapTitle?: string;
  score: number;
  total: number;
  completedAt: string;
}

/* ---------- self-disposing Three.js node-field background ---------- */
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
      return; // GL unavailable — fail silently, page still works
    }
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    // seeded points
    const COUNT = 90;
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
    const mat = new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.5, transparent: true, opacity: 0.6 });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    // faint connecting lines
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
    const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.12 });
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

    // ---- cleanup: dispose everything so we never leak a WebGL context ----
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
        const res = await fetch("/api/sessions");
        const data = res.ok ? await res.json() : { sessions: [] };
        setSessions(data.sessions ?? []);
      } catch {/* ignore */}
      setLoading(false);
    })();
  }, []);

  // GSAP entrances once data is in
  useEffect(() => {
    if (loading) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(headRef.current, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" });
      gsap.fromTo("[data-stat]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power3.out", delay: 0.1, clearProps: "opacity,transform" });
      gsap.fromTo("[data-row]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power3.out", delay: 0.2, clearProps: "opacity,transform" });
    });
    return () => ctx.revert();
  }, [loading, sessions]);

  // summary stats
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
    <div style={{ position: "relative", minHeight: "100%", overflow: "hidden" }}>
      {/* three.js bg */}
      <div ref={bgRef} style={{ position: "absolute", inset: 0, minHeight: "100%", pointerEvents: "none", opacity: 0.7 }} />

      <div className="relative" style={{ zIndex: 1, padding: "2rem 1.5rem", color: "#f0ebff" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          {/* header */}
          <div ref={headRef} className="flex items-center gap-3 mb-1">
            <History className="w-6 h-6" style={{ color: "#a78bfa" }} />
            <h1 className="text-3xl font-bold">Quiz History</h1>
          </div>
          <p className="text-sm mb-7" style={{ color: "rgba(196,181,253,.5)" }}>Your past quiz sessions</p>

          {/* summary stats */}
          {!loading && totalQuizzes > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-8">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div
                  key={label}
                  data-stat
                  className="rounded-xl p-4"
                  style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.14)", backdropFilter: "blur(8px)" }}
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
                    style={{ padding: "1rem 1.1rem", background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.14)", backdropFilter: "blur(8px)", textDecoration: "none" }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.34)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.14)"; e.currentTarget.style.transform = "translateY(0)"; }}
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