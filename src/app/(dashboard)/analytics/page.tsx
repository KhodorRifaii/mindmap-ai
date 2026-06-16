"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { Loader2 } from "lucide-react";
import { useAnalytics } from "@/hooks/useAnalytics";
import WeeklyReport   from "@/components/analytics/WeeklyReport";
import ActivityChart  from "@/components/analytics/ActivityChart";
import MasteryHeatmap from "@/components/analytics/MasteryHeatmap";
import ScoreHistory   from "@/components/analytics/ScoreHistory";

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ─── Three.js ambient background ─────────────────────────────────── */
function useThreeBackground(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const initedRef = useRef(false);

  useEffect(() => {
    if (initedRef.current || !canvasRef.current) return;
    initedRef.current = true;

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x050410, 1);

    const scene  = new THREE.Scene();
    scene.fog    = new THREE.FogExp2(0x050410, 0.032);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 18);

    const rand = makeRng(13);
    const N    = 45;
    const nPos:    THREE.Vector3[]           = [];
    const nPh:     number[]                  = [];
    const nMats:   THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[]              = [];
    const sGeo = new THREE.SphereGeometry(0.08, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi   = Math.acos(2 * rand() - 1);
      const r     = 3 + rand() * 9;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.2, 0.8, 0.65);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    /* edges */
    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.5)
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.08 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    /* core */
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.8, 1),
      new THREE.MeshBasicMaterial({ color: 0x6d28d9, wireframe: true, transparent: true, opacity: 0.05 }),
    );
    scene.add(core);

    /* stars */
    const pPos = new Float32Array(400 * 3);
    for (let i = 0; i < 400; i++) {
      pPos[i * 3]     = (rand() - 0.5) * 40;
      pPos[i * 3 + 1] = (rand() - 0.5) * 40;
      pPos[i * 3 + 2] = (rand() - 0.5) * 40;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.25 }));
    scene.add(parts);

    let mx = 0, my = 0, tx = 0, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => { mx = (e.clientX / W() - 0.5) * 2; my = (e.clientY / H() - 0.5) * 2; };
    window.addEventListener("mousemove", onMouse);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      tx += (mx * 0.5 - tx) * 0.04; ty += (-my * 0.3 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
      angle += 0.001;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.08;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.18 * Math.sin(t + nPh[i]));
        nMats[i].opacity = 0.35 + 0.3 * Math.sin(t * 0.8 + nPh[i]);
      });
      core.rotation.y = t * 0.1; core.rotation.z = t * 0.06;
      parts.rotation.y = t * 0.006;
      eMat.opacity = 0.05 + 0.04 * Math.sin(t * 0.5);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      initedRef.current = false;
    };
  }, [canvasRef]);
}

/* ─── shared card styles ──────────────────────────────────────────── */
const cardStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(139,92,246,0.14)",
  borderRadius: 16,
  padding: "1.25rem",
  backdropFilter: "blur(8px)",
  position: "relative",
  overflow: "hidden",
  transition: "border-color .2s, transform .2s",
};

function Card({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      id={id}
      className={className}
      style={{ ...cardStyle, opacity: 0, transform: "translateY(16px)" }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.28)", duration: .25, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0,  borderColor: "rgba(139,92,246,.14)", duration: .3,  ease: "power2.out" })}
    >
      {/* subtle inner gradient */}
      <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: "linear-gradient(135deg,rgba(139,92,246,.04),rgba(34,211,238,.02))", pointerEvents: "none" }} />
      {children}
    </div>
  );
}

const cardTitle: React.CSSProperties = {
  fontSize: ".72rem",
  fontWeight: 600,
  letterSpacing: ".07em",
  textTransform: "uppercase",
  color: "rgba(167,139,250,.5)",
  marginBottom: "1rem",
};

/* ─── Stat Pill ───────────────────────────────────────────────────── */
function StatPill({ id, val, label, delta, up, color }: {
  id: string; val: string; label: string; delta: string; up: boolean; color: string;
}) {
  return (
    <div
      id={id}
      style={{
        background: "rgba(255,255,255,.03)",
        border: "1px solid rgba(139,92,246,.12)",
        borderRadius: 12,
        padding: ".85rem .75rem",
        textAlign: "center",
        opacity: 0,
        transform: "translateY(12px)",
        transition: "border-color .2s, transform .2s",
      }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.3)", duration: .2, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0,  borderColor: "rgba(139,92,246,.12)", duration: .25, ease: "power2.out" })}
    >
      <div style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-.04em", background: color, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
        {val}
      </div>
      <div style={{ fontSize: ".65rem", color: "rgba(196,181,253,.38)", marginTop: ".15rem", letterSpacing: ".04em", textTransform: "uppercase" }}>{label}</div>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 3,
        fontSize: ".65rem", fontWeight: 600, padding: "2px 7px", borderRadius: 99, marginTop: ".35rem",
        ...(up
          ? { background: "rgba(34,197,94,.12)", color: "#4ade80", border: "1px solid rgba(34,197,94,.2)" }
          : { background: "rgba(248,113,113,.1)", color: "#f87171", border: "1px solid rgba(248,113,113,.18)" }),
      }}>
        {up ? "↑" : "↓"} {delta}
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────────────────── */
export default function AnalyticsPage() {
  const { data, isLoading, error } = useAnalytics();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useThreeBackground(canvasRef);

  /* GSAP entrance after data loads */
  useEffect(() => {
    if (!data) return;
    const tl = gsap.timeline({ delay: 0.1 });
    tl.to("#an-head",  { opacity: 1, y: 0, duration: .8,  ease: "power3.out" })
      .to(["#an-sp0","#an-sp1","#an-sp2","#an-sp3"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" }, "-=.4")
      .to(["#an-c0","#an-c1","#an-c2","#an-c3"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
  }, [data]);

  /* loading / error states */
  if (isLoading) return (
    <div style={{ minHeight: "100vh", background: "#050410", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0 }} />
      <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
        <span style={{ fontSize: ".75rem", color: "rgba(139,92,246,.4)", letterSpacing: ".05em" }}>Loading analytics…</span>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100vh", background: "#050410", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.7)" }}>{error}</span>
    </div>
  );

  if (!data) return null;

  return (
    <div style={{ minHeight: "100vh", background: "#050410", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif", position: "relative" }}>
      {/* Three.js canvas */}
      <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />

      {/* Content */}
      <div style={{ position: "relative", zIndex: 10, maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        {/* Page header */}
        <div id="an-head" style={{ marginBottom: "1.75rem", opacity: 0, transform: "translateY(14px)" }}>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
            Analytics{" "}
            <span style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              Overview
            </span>
          </h1>
          <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
            Your study progress and performance · Last 30 days
          </p>
        </div>

        {/* Stat pills */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: ".75rem", marginBottom: "1.25rem" }}>
          <StatPill id="an-sp0" val={String(data.overview.totalCards)}  label="Cards studied"  delta="18%" up color="linear-gradient(120deg,#a78bfa,#22d3ee)" />
          <StatPill id="an-sp1" val={data.overview.totalTime}           label="Study time"     delta="6%"  up color="linear-gradient(120deg,#22d3ee,#38bdf8)"  />
          <StatPill id="an-sp2" val={`${data.overview.avgScore}%`}      label="Avg. score"     delta="2%"  up={false} color="linear-gradient(120deg,#a78bfa,#c4b5fd)" />
          <StatPill id="an-sp3" val={String(data.overview.streak)}      label="Day streak"     delta="4"   up color="linear-gradient(120deg,#34d399,#22d3ee)"   />
        </div>

        {/* Main grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>

          {/* Left: 2-col main */}
          <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "1rem" }}>

            {/* Activity chart */}
            <Card id="an-c0">
              <div style={cardTitle}>Daily Activity</div>
              <ActivityChart data={data.dailyActivity} />
            </Card>

            {/* Mastery heatmap */}
            <Card id="an-c1">
              <div style={cardTitle}>Mastery Heatmap · Last 28 days</div>
              <MasteryHeatmap maps={data.mapMastery} />
            </Card>
          </div>

          {/* Right: sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <Card id="an-c2">
              <div style={cardTitle}>Weekly Report</div>
              <WeeklyReport overview={data.overview} />
            </Card>

            <Card id="an-c3">
              <div style={cardTitle}>Recent Sessions</div>
              <ScoreHistory sessions={data.recentSessions} />
            </Card>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spinSlow { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}