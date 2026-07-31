"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import Link from "next/link";
import { Map, BookOpen, Brain, ArrowRight, Sparkles, Plus } from "lucide-react";
import { formatDate } from "@/lib/utils";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

type MapItem = { id: string; title: string; nodeCount: number; updatedAt: string };
type WeekDay = { label: string; studied: boolean };
type DashboardData = {
  name: string;
  mapCount: number;
  quizCount: number;
  streak: number;
  weekDays: WeekDay[];
  maps: MapItem[];
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function useThreeBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>, ready: boolean) {
  const initedRef = useRef(false);

  useEffect(() => {
    if (!ready || initedRef.current || !canvasRef.current) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    initedRef.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.03);
    const camera = new THREE.PerspectiveCamera(58, W() / H(), 0.1, 500);
    camera.position.set(5, 0, 18);

    const rand = makeRng(29);
    const N = 68;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nBase: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.085, 12, 12);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 3 + Math.pow(rand(), 0.75) * 10;
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      );
      nPos.push(p);
      nPh.push(rand() * Math.PI * 2);
      const hue = 0.74 - (r / 13) * 0.22;
      const col = new THREE.Color().setHSL(hue, 0.85, 0.66);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
      nMats.push(mat);
      const sc = 0.6 + rand() * 0.9;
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p);
      const sc = (0.9 + rand() * 1.1) * nBase[i];
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    type Edge = { a: number; b: number; len: number };
    const edges: Edge[] = [];
    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++) {
        const d = nPos[i].distanceTo(nPos[j]);
        if (d < 5.2) {
          edges.push({ a: i, b: j, len: d });
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
        }
      }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.14 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pulseCount = reduce ? 0 : Math.min(14, edges.length);
    const pulseGeo = new THREE.BufferGeometry();
    const pulsePos = new Float32Array(pulseCount * 3);
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulses = Array.from({ length: pulseCount }, () => ({
      e: (rand() * edges.length) | 0,
      t: rand(),
      spd: 0.15 + rand() * 0.35,
    }));
    const pulseMat = new THREE.PointsMaterial({ map: glowTex, color: 0xc4b5fd, size: 0.55, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    if (pulseCount) scene.add(pulsePoints);

    const core = new THREE.Group();
    core.add(new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.85, 1),
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6, wireframe: true, transparent: true, opacity: 0.07 }),
    ));
    core.add(new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.05 }),
    ));
    scene.add(core);

    const DUST = 520;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 46;
      pPos[i * 3 + 1] = (rand() - 0.5) * 46;
      pPos[i * 3 + 2] = (rand() - 0.5) * 46;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.28 }));
    scene.add(dust);

    let mx = 0, my = 0, tx = 5, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);

    const tmp = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      tx += (5 + mx * 0.7 - tx) * 0.045;
      ty += (-my * 0.35 - ty) * 0.045;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.lookAt(0, 0, 0);
      angle += reduce ? 0.0003 : 0.0011;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.08;

      for (let i = 0; i < N; i++) {
        const pulse = 1 + 0.16 * Math.sin(t * 1.1 + nPh[i]);
        nMeshes[i].scale.setScalar(nBase[i] * pulse);
        nMats[i].opacity = 0.45 + 0.45 * Math.sin(t * 0.8 + nPh[i]);
      }

      for (let k = 0; k < pulseCount; k++) {
        const pu = pulses[k];
        pu.t += pu.spd * 0.016;
        if (pu.t >= 1) {
          pu.t = 0;
          pu.e = (Math.random() * edges.length) | 0;
          pu.spd = 0.15 + Math.random() * 0.35;
        }
        const ed = edges[pu.e];
        tmp.copy(nPos[ed.a]).lerp(nPos[ed.b], pu.t);
        pulsePos[k * 3] = tmp.x;
        pulsePos[k * 3 + 1] = tmp.y;
        pulsePos[k * 3 + 2] = tmp.z;
      }
      if (pulseCount) pulseGeo.attributes.position.needsUpdate = true;

      core.rotation.y = t * 0.1;
      core.rotation.z = t * 0.06;
      dust.rotation.y = t * 0.006;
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
      sGeo.dispose();
      glowTex.dispose();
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
        background: "linear-gradient(90deg, rgba(255,255,255,.03) 0%, rgba(167,139,250,.11) 50%, rgba(255,255,255,.03) 100%)",
        backgroundSize: "200% 100%",
        animation: "mmShimmerMove 1.5s ease-in-out infinite",
        ...style,
      }}
    />
  );
}

const glassCard: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))",
  border: "1px solid rgba(139,92,246,.18)",
  borderRadius: 20,
  padding: "1.5rem",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
  position: "relative",
  overflow: "hidden",
};

const cardTitle: React.CSSProperties = {
  fontSize: ".7rem",
  fontWeight: 700,
  letterSpacing: ".14em",
  textTransform: "uppercase",
  color: "rgba(167,139,250,.6)",
};

function DashboardSkeleton() {
  const skelCard: React.CSSProperties = {
    ...glassCard,
    padding: "1.5rem",
  };
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pb-16">
      <div className="flex min-h-[42vh] flex-col justify-end pb-8 pt-16">
        <Shimmer style={{ width: 150, height: 28, borderRadius: 99, marginBottom: 22 }} />
        <Shimmer style={{ width: "68%", height: 66, borderRadius: 14, marginBottom: 12 }} />
        <Shimmer style={{ width: "44%", height: 66, borderRadius: 14 }} />
      </div>
      <div className="mb-4 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...skelCard, textAlign: "center", padding: "1.15rem .85rem" }}>
            <Shimmer style={{ width: 20, height: 20, borderRadius: 6, margin: "0 auto .7rem" }} />
            <Shimmer style={{ width: "55%", height: 28, margin: "0 auto .55rem" }} />
            <Shimmer style={{ width: "70%", height: 10, margin: "0 auto" }} />
          </div>
        ))}
      </div>
      <div style={{ ...skelCard, marginBottom: "1rem" }}>
        <Shimmer style={{ width: 120, height: 12, marginBottom: "1.2rem" }} />
        <div className="db-maps-grid" style={{ display: "grid", gap: ".65rem" }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ borderRadius: 14, padding: ".95rem", background: "rgba(255,255,255,.02)", border: "1px solid rgba(139,92,246,.1)" }}>
              <Shimmer style={{ width: "75%", height: 13, marginBottom: 9 }} />
              <Shimmer style={{ width: "45%", height: 10 }} />
            </div>
          ))}
        </div>
      </div>
      <div style={skelCard}>
        <Shimmer style={{ width: 100, height: 12, marginBottom: "1.2rem" }} />
        <div style={{ display: "flex", gap: ".65rem" }}>
          <Shimmer style={{ flex: 1, height: 48, borderRadius: 14 }} />
          <Shimmer style={{ flex: 1, height: 48, borderRadius: 14 }} />
        </div>
      </div>
      <style>{`@keyframes mmShimmerMove{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}

function Sparkline({ points, color }: { points: number[]; color: string }) {
  const path = useMemo(() => {
    const w = 100, h = 30, max = Math.max(...points, 1);
    const step = w / (points.length - 1 || 1);
    const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${(h - (p / max) * (h - 4) - 2).toFixed(1)}`).join(" ");
    return { line: d, area: `${d} L${w},${h} L0,${h} Z` };
  }, [points]);
  const gid = useMemo(() => `spg-${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" style={{ width: "100%", height: 26, marginTop: ".55rem", display: "block" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path.area} fill={`url(#${gid})`} />
      <path d={path.line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function StatPill({ id, val, unit, label, tint, spark, footer, icon: Icon }: {
  id: string; val: string; unit?: string; label: string; tint: string; spark?: number[]; footer?: React.ReactNode;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}) {
  return (
    <div
      id={id}
      className="opacity-0"
      style={{
        ...glassCard,
        padding: "1.15rem 1rem 1rem",
        transform: "translateY(14px)",
        transition: "border-color .25s, transform .25s, box-shadow .25s",
        cursor: "default",
      }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -4, borderColor: "rgba(139,92,246,.45)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.6)", duration: .22, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.18)", boxShadow: glassCard.boxShadow as string, duration: .28, ease: "power2.out" })}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: 9, background: "rgba(139,92,246,.14)", border: "1px solid rgba(139,92,246,.2)" }}>
          <Icon className="w-4 h-4" style={{ color: "rgba(196,181,253,.85)" }} />
        </div>
      </div>
      <div style={{ marginTop: ".7rem", display: "flex", alignItems: "baseline", gap: ".28rem" }}>
        <span style={{ fontSize: "2rem", fontWeight: 800, lineHeight: 1, letterSpacing: "-.045em", background: tint, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{val}</span>
        {unit && <span style={{ fontSize: ".72rem", fontWeight: 600, color: "rgba(196,181,253,.5)" }}>{unit}</span>}
      </div>
      <div style={{ fontSize: ".62rem", color: "rgba(196,181,253,.5)", marginTop: ".4rem", letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>{label}</div>
      {footer ?? (spark ? <Sparkline points={spark} color="rgba(167,139,250,.9)" /> : null)}
    </div>
  );
}

function StreakDots({ weekDays }: { weekDays: WeekDay[] }) {
  const fallback: WeekDay[] = ["M", "T", "W", "T", "F", "S", "S"].map((label) => ({ label, studied: false }));
  const days = weekDays && weekDays.length ? weekDays : fallback;
  return (
    <div style={{ display: "flex", gap: 5, marginTop: ".55rem" }}>
      {days.map((d, i) => {
        const on = d.studied;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: 1 }}>
            <div style={{
              width: "100%", height: 20, borderRadius: 6,
              background: on ? "linear-gradient(180deg,#34d399,#22d3ee)" : "rgba(255,255,255,.05)",
              border: on ? "none" : "1px solid rgba(139,92,246,.14)",
              boxShadow: on ? "0 0 12px rgba(52,211,153,.4)" : "none",
            }} />
            <span style={{ fontSize: ".5rem", color: on ? "rgba(52,211,153,.8)" : "rgba(196,181,253,.3)", fontWeight: 600 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function DashboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useThreeBackground(canvasRef, !!data);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => (r.ok ? r.json() : Promise.reject(new Error("We couldn't load your study hub. Refresh to try again."))))
      .then(setData)
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    const tl = gsap.timeline({ delay: 0.12 });
    tl.to("#db-eyebrow", { opacity: 1, y: 0, duration: .7, ease: "power3.out" })
      .to("#db-hero", { opacity: 1, y: 0, duration: 1.0, ease: "power4.out" }, "-=.42")
      .to("#db-sub", { opacity: 1, y: 0, duration: .7, ease: "power3.out" }, "-=.6")
      .to(["#db-sp0", "#db-sp1", "#db-sp2"], { opacity: 1, y: 0, duration: .6, stagger: .09, ease: "power3.out" }, "-=.45")
      .to(["#db-c0", "#db-c1"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
    return () => { tl.kill(); };
  }, [data]);

  if (error)
    return (
      <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
        <span style={{ fontSize: ".9rem", color: "rgba(248,113,113,.75)" }}>{error}</span>
      </div>
    );

  if (!data)
    return (
      <div className="relative min-h-full bg-[#040308] font-sans">
        <DashboardSkeleton />
      </div>
    );

  const first = data.name?.split(" ")[0] || data.name;
  const totalNodes = data.maps.reduce((s, m) => s + m.nodeCount, 0);

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 62% 28%, transparent 0%, rgba(4,3,8,0.4) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.3) 42%, transparent 66%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pb-16">
        <div className="flex min-h-[44vh] flex-col justify-end pb-9 pt-16">
          <div id="db-eyebrow" className="mb-5 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 opacity-0 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px rgba(52,211,153,0.9)" }} />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">Your study hub</span>
          </div>
          <h1 id="db-hero" className={`${anton.className} translate-y-8 text-[clamp(2.5rem,7.5vw,5.75rem)] uppercase leading-[0.88] tracking-[-0.015em] text-[#f4f0ff] opacity-0`}>
            Welcome back,<br />
            <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">{first}.</span>
          </h1>
          <p id="db-sub" className="mt-5 max-w-md translate-y-4 text-[0.9rem] leading-relaxed text-violet-200/55 opacity-0">
            {totalNodes > 0
              ? `${totalNodes} ideas connected across ${data.mapCount} ${data.mapCount === 1 ? "map" : "maps"}. Pick up where you left off.`
              : "Start building your first knowledge map and watch the connections grow."}
          </p>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <StatPill id="db-sp0" icon={Map} val={String(data.mapCount)} label="Knowledge maps" tint="linear-gradient(120deg,#a78bfa,#22d3ee)" spark={[2, 3, 3, 5, 4, 6, data.mapCount || 6]} />
          <StatPill id="db-sp1" icon={Brain} val={String(data.quizCount)} label="Quizzes taken" tint="linear-gradient(120deg,#22d3ee,#38bdf8)" spark={[1, 2, 4, 3, 5, 5, data.quizCount || 7]} />
          <StatPill id="db-sp2" icon={BookOpen} val={String(data.streak ?? 0)} unit={data.streak === 1 ? "day" : "days"} label="Study streak" tint="linear-gradient(120deg,#34d399,#22d3ee)" footer={<StreakDots weekDays={data.weekDays ?? []} />} />
        </div>

        <div id="db-c0" className="opacity-0" style={{ ...glassCard, transform: "translateY(16px)", marginBottom: "1rem" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))", pointerEvents: "none" }} />
          <div className="relative" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.15rem" }}>
            <div style={cardTitle}>Recent maps</div>
            <Link href="/maps" className="group" style={{ fontSize: ".72rem", color: "rgba(167,139,250,.7)", display: "inline-flex", alignItems: "center", gap: 4, transition: "color .2s" }}>
              View all
              <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {data.maps.length === 0 ? (
            <div className="relative" style={{ border: "1px dashed rgba(139,92,246,.22)", borderRadius: 14, padding: "2.75rem", textAlign: "center" }}>
              <Sparkles className="w-5 h-5" style={{ color: "rgba(167,139,250,.5)", margin: "0 auto .6rem" }} />
              <p style={{ fontSize: ".82rem", color: "rgba(196,181,253,.5)" }}>No maps yet. Your first one is a click away.</p>
              <Link href="/maps" style={{ marginTop: ".7rem", display: "inline-block", fontSize: ".8rem", fontWeight: 600, color: "#a78bfa" }}>
                Create a map →
              </Link>
            </div>
          ) : (
            <div className="relative db-maps-grid" style={{ display: "grid", gap: ".65rem" }}>
              {data.maps.map((map) => (
                <Link
                  key={map.id}
                  href={`/maps/${map.id}`}
                  style={{
                    display: "block", borderRadius: 14, padding: ".95rem 1rem",
                    background: "linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015))",
                    border: "1px solid rgba(139,92,246,.14)",
                    transition: "border-color .2s, transform .2s, box-shadow .2s",
                  }}
                  onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.4)", boxShadow: "0 18px 40px -26px rgba(124,58,237,.7)", duration: .2 })}
                  onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.14)", boxShadow: "none", duration: .25 })}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: ".84rem", fontWeight: 600, color: "#e9e3ff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{map.title}</p>
                      <p style={{ fontSize: ".68rem", color: "rgba(196,181,253,.45)", marginTop: ".3rem" }}>
                        {map.nodeCount} nodes · {formatDate(new Date(map.updatedAt))}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.5)", flexShrink: 0, marginTop: 2 }} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div id="db-c1" className="opacity-0" style={{ ...glassCard, transform: "translateY(16px)" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))", pointerEvents: "none" }} />
          <div className="relative" style={{ ...cardTitle, marginBottom: "1.1rem" }}>Quick start</div>
          <div className="relative" style={{ display: "flex", gap: ".65rem", flexWrap: "wrap" }}>
            <Link
              href="/maps"
              style={{ flex: 1, minWidth: 150, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: ".95rem", borderRadius: 14, fontSize: ".82rem", fontWeight: 700, color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 34px rgba(109,40,217,.4)", transition: "transform .2s, box-shadow .2s" }}
              onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, boxShadow: "0 0 46px rgba(109,40,217,.6)", duration: .2 })}
              onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, boxShadow: "0 0 34px rgba(109,40,217,.4)", duration: .25 })}
            >
              <Plus className="w-4 h-4" /> New map
            </Link>
            <Link
              href="/quiz"
              style={{ flex: 1, minWidth: 150, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, padding: ".95rem", borderRadius: 14, fontSize: ".82rem", fontWeight: 700, color: "#c4b5fd", background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.22)", transition: "border-color .2s, transform .2s" }}
              onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.5)", duration: .2 })}
              onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.22)", duration: .25 })}
            >
              <Brain className="w-4 h-4" /> Start a quiz
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        .db-maps-grid { grid-template-columns: 1fr 1fr; }
        @media (max-width: 560px) { .db-maps-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}