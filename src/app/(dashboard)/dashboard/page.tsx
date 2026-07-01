"use client";

import { useEffect, useRef, useState } from "react";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import Link from "next/link";
import { Map, BookOpen, Brain, ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/utils";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

type MapItem = { id: string; title: string; nodeCount: number; updatedAt: string };
type DashboardData = { name: string; mapCount: number; quizCount: number; maps: MapItem[] };

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function useThreeBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>, ready: boolean) {
  const initedRef = useRef(false);

  useEffect(() => {
    if (!ready || initedRef.current || !canvasRef.current) return;
    initedRef.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040308, 0.026);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(5, 0, 18);

    const rand = makeRng(13);
    const N = 60;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.09, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 3 + rand() * 10;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.2, 0.85, 0.68);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    const spTex = (() => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(167,139,250,1)");
      gr.addColorStop(0.35, "rgba(109,40,217,.35)");
      gr.addColorStop(1, "rgba(34,211,238,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nPos.forEach(p => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.4, depthWrite: false }));
      s.position.copy(p);
      const sc = 0.6 + rand() * 1.0;
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.5)
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.18 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.8, 1),
      new THREE.MeshBasicMaterial({ color: 0x6d28d9, wireframe: true, transparent: true, opacity: 0.06 }),
    );
    scene.add(core);

    const pPos = new Float32Array(450 * 3);
    for (let i = 0; i < 450; i++) {
      pPos[i * 3] = (rand() - 0.5) * 45;
      pPos[i * 3 + 1] = (rand() - 0.5) * 45;
      pPos[i * 3 + 2] = (rand() - 0.5) * 45;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.05, transparent: true, opacity: 0.3 }));
    scene.add(parts);

    let mx = 0, my = 0, tx = 5, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      tx += (5 + mx * 0.6 - tx) * 0.04; ty += (-my * 0.3 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
      angle += 0.001;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.08;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.18 * Math.sin(t + nPh[i]));
        nMats[i].opacity = 0.5 + 0.4 * Math.sin(t * 0.8 + nPh[i]);
      });
      core.rotation.y = t * 0.1; core.rotation.z = t * 0.06;
      parts.rotation.y = t * 0.006;
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      renderer.setSize(W(), H(), false);
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      gsap.killTweensOf("*");
      renderer.dispose();
      initedRef.current = false;
    };
  }, [canvasRef, ready]);
}

function Shimmer({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`mm-shimmer ${className}`}
      style={{
        borderRadius: 8,
        background: "linear-gradient(90deg, rgba(255,255,255,.04) 0%, rgba(167,139,250,.1) 50%, rgba(255,255,255,.04) 100%)",
        backgroundSize: "200% 100%",
        animation: "mmShimmerMove 1.4s ease-in-out infinite",
        ...style,
      }}
    />
  );
}

function DashboardSkeleton() {
  const skelCard: React.CSSProperties = {
    background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.14)",
    borderRadius: 18, padding: "1.35rem", backdropFilter: "blur(16px)",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)",
  };
  return (
    <div className="mx-auto max-w-5xl px-6 pb-16">
      <div className="flex min-h-[42vh] flex-col justify-end pb-8 pt-16">
        <Shimmer style={{ width: 150, height: 26, borderRadius: 99, marginBottom: 20 }} />
        <Shimmer style={{ width: "70%", height: 64, borderRadius: 14, marginBottom: 12 }} />
        <Shimmer style={{ width: "45%", height: 64, borderRadius: 14 }} />
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...skelCard, textAlign: "center", padding: "1rem .85rem" }}>
            <Shimmer style={{ width: 18, height: 18, borderRadius: 6, margin: "0 auto .6rem" }} />
            <Shimmer style={{ width: "55%", height: 26, margin: "0 auto .5rem" }} />
            <Shimmer style={{ width: "70%", height: 10, margin: "0 auto" }} />
          </div>
        ))}
      </div>

      <div style={{ ...skelCard, marginBottom: "1rem" }}>
        <Shimmer style={{ width: 110, height: 12, marginBottom: "1.1rem" }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".6rem" }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ borderRadius: 12, padding: ".85rem", background: "rgba(255,255,255,.02)", border: "1px solid rgba(139,92,246,.1)" }}>
              <Shimmer style={{ width: "75%", height: 13, marginBottom: 8 }} />
              <Shimmer style={{ width: "45%", height: 10 }} />
            </div>
          ))}
        </div>
      </div>

      <div style={skelCard}>
        <Shimmer style={{ width: 90, height: 12, marginBottom: "1.1rem" }} />
        <div style={{ display: "flex", gap: ".6rem" }}>
          <Shimmer style={{ flex: 1, height: 44, borderRadius: 12 }} />
          <Shimmer style={{ flex: 1, height: 44, borderRadius: 12 }} />
        </div>
      </div>

      <style>{`
        @keyframes mmShimmerMove {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}

function StatPill({ id, val, label, delta, up, color, icon: Icon }: {
  id: string; val: string; label: string; delta?: string; up?: boolean; color: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}) {
  return (
    <div
      id={id}
      className="opacity-0"
      style={{
        background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)",
        borderRadius: 16, padding: "1rem .85rem", textAlign: "center",
        transform: "translateY(14px)", backdropFilter: "blur(16px)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", transition: "border-color .2s, transform .2s",
      }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.4)", duration: .2, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.16)", duration: .25, ease: "power2.out" })}
    >
      <Icon className="w-4 h-4" style={{ color: "rgba(167,139,250,.6)", margin: "0 auto .4rem" }} />
      <div style={{ fontSize: "1.6rem", fontWeight: 800, letterSpacing: "-.04em", background: color, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
        {val}
      </div>
      <div style={{ fontSize: ".65rem", color: "rgba(196,181,253,.45)", marginTop: ".2rem", letterSpacing: ".05em", textTransform: "uppercase" }}>{label}</div>
      {delta && (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 3, fontSize: ".65rem", fontWeight: 600,
          padding: "2px 7px", borderRadius: 99, marginTop: ".4rem",
          ...(up
            ? { background: "rgba(34,197,94,.12)", color: "#4ade80", border: "1px solid rgba(34,197,94,.2)" }
            : { background: "rgba(248,113,113,.1)", color: "#f87171", border: "1px solid rgba(248,113,113,.18)" }),
        }}>
          {up ? "↑" : "↓"} {delta}
        </div>
      )}
    </div>
  );
}

const glassCard: React.CSSProperties = {
  background: "rgba(255,255,255,.05)",
  border: "1px solid rgba(139,92,246,.16)",
  borderRadius: 18,
  padding: "1.35rem",
  backdropFilter: "blur(16px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)",
  position: "relative",
  overflow: "hidden",
};

const cardTitle: React.CSSProperties = {
  fontSize: ".72rem", fontWeight: 700, letterSpacing: ".1em",
  textTransform: "uppercase", color: "rgba(167,139,250,.55)", marginBottom: "1rem",
};

export default function DashboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useThreeBackground(canvasRef, !!data);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => r.ok ? r.json() : Promise.reject(new Error("Couldn't load your dashboard. Try refreshing.")))
      .then(setData)
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    gsap.timeline({ delay: 0.15 })
      .to("#db-eyebrow", { opacity: 1, y: 0, duration: .7, ease: "power3.out" })
      .to("#db-hero", { opacity: 1, y: 0, duration: 1.0, ease: "power4.out" }, "-=.4")
      .to(["#db-sp0", "#db-sp1", "#db-sp2"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" }, "-=.5")
      .to(["#db-c0", "#db-c1"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
  }, [data]);

  if (error) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.7)" }}>{error}</span>
    </div>
  );

  if (!data) return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <DashboardSkeleton />
    </div>
  );

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 30%, transparent 0%, rgba(4,3,8,0.4) 70%, rgba(4,3,8,0.92) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.3) 40%, transparent 65%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-6 pb-16">

        <div className="flex min-h-[42vh] flex-col justify-end pb-8 pt-16">
          <div id="db-eyebrow" className="mb-5 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px rgba(52,211,153,0.9)" }} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Your study hub</span>
          </div>
          <h1 id="db-hero" className={`${anton.className} translate-y-8 text-[clamp(2.4rem,7vw,5.5rem)] uppercase leading-[0.9] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
            Good to see you,<br />
            <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
              {data.name}.
            </span>
          </h1>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-3">
          <StatPill id="db-sp0" icon={Map} val={String(data.mapCount)} label="Knowledge maps" delta="12%" up color="linear-gradient(120deg,#a78bfa,#22d3ee)" />
          <StatPill id="db-sp1" icon={Brain} val={String(data.quizCount)} label="Quizzes taken" delta="8%" up color="linear-gradient(120deg,#22d3ee,#38bdf8)" />
          <StatPill id="db-sp2" icon={BookOpen} val="3 days" label="Study streak" delta="4" up color="linear-gradient(120deg,#34d399,#22d3ee)" />
        </div>

        <div id="db-c0" className="opacity-0" style={{ ...glassCard, transform: "translateY(16px)", marginBottom: "1rem" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: "linear-gradient(135deg,rgba(139,92,246,.05),rgba(34,211,238,.02))", pointerEvents: "none" }} />
          <div className="relative" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
            <div style={cardTitle}>Recent Maps</div>
            <Link href="/maps" style={{ fontSize: ".72rem", color: "rgba(167,139,250,.65)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {data.maps.length === 0 ? (
            <div className="relative" style={{ border: "1px dashed rgba(139,92,246,.2)", borderRadius: 12, padding: "2.5rem", textAlign: "center" }}>
              <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)" }}>No maps yet.</p>
              <Link href="/maps" style={{ marginTop: ".5rem", display: "inline-block", fontSize: ".8rem", fontWeight: 500, color: "#a78bfa" }}>
                Create your first map →
              </Link>
            </div>
          ) : (
            <div className="relative" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".6rem" }}>
              {data.maps.map((map) => (
                <Link
                  key={map.id}
                  href={`/maps/${map.id}`}
                  style={{
                    display: "block", borderRadius: 12, padding: ".85rem",
                    background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.12)",
                    transition: "border-color .2s, transform .2s",
                  }}
                  onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.36)", duration: .2 })}
                  onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.12)", duration: .25 })}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: ".82rem", fontWeight: 600, color: "#e9e3ff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{map.title}</p>
                      <p style={{ fontSize: ".68rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
                        {map.nodeCount} nodes · {formatDate(new Date(map.updatedAt))}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.45)", flexShrink: 0 }} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div id="db-c1" className="opacity-0" style={{ ...glassCard, transform: "translateY(16px)" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: "linear-gradient(135deg,rgba(139,92,246,.05),rgba(34,211,238,.02))", pointerEvents: "none" }} />
          <div className="relative" style={cardTitle}>Quick Start</div>
          <div className="relative" style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
            <Link href="/maps" style={{ flex: 1, minWidth: 140, textAlign: "center", padding: ".8rem", borderRadius: 12, fontSize: ".8rem", fontWeight: 700, color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 28px rgba(109,40,217,.35)" }}>
              + New Map
            </Link>
            <Link href="/quiz" style={{ flex: 1, minWidth: 140, textAlign: "center", padding: ".8rem", borderRadius: 12, fontSize: ".8rem", fontWeight: 700, color: "#c4b5fd", background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.2)" }}>
              Start a Quiz
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}