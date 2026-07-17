"use client";

import { useEffect, useRef } from "react";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { Layers, Map, Target, Flame } from "lucide-react";
import { useAnalytics } from "@/hooks/useAnalytics";
import WeeklyReport from "@/components/analytics/WeeklyReport";
import ActivityChart from "@/components/analytics/ActivityChart";
import MasteryHeatmap from "@/components/analytics/MasteryHeatmap";
import ScoreHistory from "@/components/analytics/ScoreHistory";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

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

    const rand = makeRng(13);
    const N = 66;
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p);
      const sc = (0.9 + rand() * 1.0) * nBase[i];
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
    const pulseMat = new THREE.PointsMaterial({ map: glowTex, color: 0xc4b5fd, size: 0.5, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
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

    const DUST = 500;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 45;
      pPos[i * 3 + 1] = (rand() - 0.5) * 45;
      pPos[i * 3 + 2] = (rand() - 0.5) * 45;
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
      tx += (5 + mx * 0.5 - tx) * 0.04;
      ty += (-my * 0.3 - ty) * 0.04;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.lookAt(0, 0, 0);
      angle += reduce ? 0.0003 : 0.001;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.08;

      for (let i = 0; i < N; i++) {
        nMeshes[i].scale.setScalar(nBase[i] * (1 + 0.16 * Math.sin(t + nPh[i])));
        nMats[i].opacity = 0.45 + 0.4 * Math.sin(t * 0.8 + nPh[i]);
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

function Card({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      id={id}
      className={`${className} opacity-0`}
      style={{ ...glassCard, transform: "translateY(16px)", transition: "border-color .25s, transform .25s, box-shadow .25s" }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.4)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.55)", duration: .25, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.18)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3, ease: "power2.out" })}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))", pointerEvents: "none" }} />
      <div style={{ position: "relative" }}>{children}</div>
    </div>
  );
}

const cardTitle: React.CSSProperties = {
  fontSize: ".7rem", fontWeight: 700, letterSpacing: ".14em",
  textTransform: "uppercase", color: "rgba(167,139,250,.6)", marginBottom: "1.1rem",
};

function StatPill({ id, val, unit, label, tint, icon: Icon }: {
  id: string; val: string; unit?: string; label: string; tint: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}) {
  return (
    <div
      id={id}
      className="opacity-0"
      style={{ ...glassCard, padding: "1.15rem 1rem 1.1rem", transform: "translateY(12px)", transition: "border-color .25s, transform .25s, box-shadow .25s", cursor: "default" }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.45)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 22px 50px -28px rgba(124,58,237,.6)", duration: .2, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.18)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .25, ease: "power2.out" })}
    >
      <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: 9, background: "rgba(139,92,246,.14)", border: "1px solid rgba(139,92,246,.2)" }}>
        <Icon className="w-4 h-4" style={{ color: "rgba(196,181,253,.85)" }} />
      </div>
      <div style={{ marginTop: ".7rem", display: "flex", alignItems: "baseline", gap: ".28rem" }}>
        <span style={{ fontSize: "1.7rem", fontWeight: 800, lineHeight: 1, letterSpacing: "-.045em", background: tint, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{val}</span>
        {unit && <span style={{ fontSize: ".72rem", fontWeight: 600, color: "rgba(196,181,253,.5)" }}>{unit}</span>}
      </div>
      <div style={{ fontSize: ".62rem", color: "rgba(196,181,253,.5)", marginTop: ".4rem", letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function AnalyticsSkeleton() {
  const sk: React.CSSProperties = { ...glassCard };
  const shim: React.CSSProperties = { background: "linear-gradient(90deg,rgba(255,255,255,.03) 0%,rgba(167,139,250,.11) 50%,rgba(255,255,255,.03) 100%)", backgroundSize: "200% 100%", animation: "anShim 1.5s ease-in-out infinite", borderRadius: 8 };
  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pb-14 pt-8">
        <div className="mb-7">
          <div style={{ ...shim, width: 130, height: 26, borderRadius: 99, marginBottom: 18 }} />
          <div style={{ ...shim, width: "55%", height: 54, borderRadius: 12 }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: ".75rem", marginBottom: "1.25rem" }}>
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ ...sk, padding: "1.15rem 1rem" }}>
              <div style={{ ...shim, width: 28, height: 28, borderRadius: 9 }} />
              <div style={{ ...shim, width: "55%", height: 26, marginTop: 14 }} />
              <div style={{ ...shim, width: "72%", height: 9, marginTop: 10 }} />
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
          <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ ...sk, height: 220 }}><div style={{ ...shim, width: 120, height: 12, marginBottom: 20 }} /><div style={{ ...shim, width: "100%", height: 140 }} /></div>
            <div style={{ ...sk, height: 200 }}><div style={{ ...shim, width: 200, height: 12, marginBottom: 20 }} /><div style={{ ...shim, width: "100%", height: 120 }} /></div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ ...sk, height: 220 }}><div style={{ ...shim, width: 110, height: 12, marginBottom: 20 }} /><div style={{ ...shim, width: "100%", height: 140 }} /></div>
            <div style={{ ...sk, height: 200 }}><div style={{ ...shim, width: 130, height: 12, marginBottom: 20 }} /><div style={{ ...shim, width: "100%", height: 120 }} /></div>
          </div>
        </div>
      </div>
      <style>{`@keyframes anShim{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading, error } = useAnalytics();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useThreeBackground(canvasRef, !!data);

  useEffect(() => {
    if (!data) return;
    const tl = gsap.timeline({ delay: 0.1 });
    tl.to("#an-eyebrow", { opacity: 1, y: 0, duration: .7, ease: "power3.out" })
      .to("#an-head", { opacity: 1, y: 0, duration: .9, ease: "power4.out" }, "-=.4")
      .to("#an-sub", { opacity: 1, y: 0, duration: .6, ease: "power3.out" }, "-=.55")
      .to(["#an-sp0", "#an-sp1", "#an-sp2", "#an-sp3"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" }, "-=.4")
      .to(["#an-c0", "#an-c1", "#an-c2", "#an-c3"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
    return () => { tl.kill(); };
  }, [data]);

  if (isLoading) return <AnalyticsSkeleton />;

  if (error) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
      <span style={{ fontSize: ".9rem", color: "rgba(248,113,113,.75)" }}>{error}</span>
    </div>
  );

  if (!data) return null;

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 25%, transparent 0%, rgba(4,3,8,0.45) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pb-14 pt-8">
        <div className="mb-7">
          <div id="an-eyebrow" className="mb-4 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 opacity-0 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">Last 30 days</span>
          </div>
          <h1 id="an-head" className={`${anton.className} translate-y-8 text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
            Analytics{" "}
            <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">overview.</span>
          </h1>
          <p id="an-sub" className="mt-4 max-w-md translate-y-4 text-[0.88rem] leading-relaxed text-violet-200/55 opacity-0">
            {data.overview.streak > 0
              ? `You're on a ${data.overview.streak}-day streak with a ${data.overview.avgScore}% average. Here's the full picture.`
              : "Every session you run adds to the picture below."}
          </p>
        </div>

        <div className="an-stat-grid" style={{ display: "grid", gap: ".75rem", marginBottom: "1.25rem" }}>
          <StatPill id="an-sp0" icon={Layers} val={String(data.overview.totalCards ?? 0)} label="Flashcards" tint="linear-gradient(120deg,#a78bfa,#22d3ee)" />
          <StatPill id="an-sp1" icon={Map} val={String(data.overview.totalMaps ?? 0)} label="Knowledge maps" tint="linear-gradient(120deg,#22d3ee,#38bdf8)" />
          <StatPill id="an-sp2" icon={Target} val={String(data.overview.avgScore ?? 0)} unit="%" label="Avg. score" tint="linear-gradient(120deg,#a78bfa,#c4b5fd)" />
          <StatPill id="an-sp3" icon={Flame} val={String(data.overview.streak ?? 0)} unit="days" label="Day streak" tint="linear-gradient(120deg,#34d399,#22d3ee)" />
        </div>

        <div className="an-chart-grid" style={{ display: "grid", gap: "1rem" }}>
          <div className="an-chart-main" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <Card id="an-c0">
              <div style={cardTitle}>Daily activity</div>
              <ActivityChart data={data.dailyActivity} />
            </Card>
            <Card id="an-c1">
              <div style={cardTitle}>Mastery heatmap · Last 28 days</div>
              <MasteryHeatmap maps={data.mapMastery} />
            </Card>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <Card id="an-c2">
              <div style={cardTitle}>Weekly report</div>
              <WeeklyReport overview={data.overview} />
            </Card>
            <Card id="an-c3">
              <div style={cardTitle}>Recent sessions</div>
              <ScoreHistory sessions={data.recentSessions} />
            </Card>
          </div>
        </div>
      </div>

      <style>{`
        .an-stat-grid { grid-template-columns: repeat(4, 1fr); }
        .an-chart-grid { grid-template-columns: 1fr 1fr 1fr; }
        .an-chart-main { grid-column: span 2; }
        @media (max-width: 860px) {
          .an-chart-grid { grid-template-columns: 1fr; }
          .an-chart-main { grid-column: auto; }
        }
        @media (max-width: 560px) {
          .an-stat-grid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}