"use client";

import { useEffect, useRef } from "react";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { Loader2 } from "lucide-react";
import { useAnalytics } from "@/hooks/useAnalytics";
import WeeklyReport from "@/components/analytics/WeeklyReport";
import ActivityChart from "@/components/analytics/ActivityChart";
import MasteryHeatmap from "@/components/analytics/MasteryHeatmap";
import ScoreHistory from "@/components/analytics/ScoreHistory";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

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
      tx += (5 + mx * 0.5 - tx) * 0.04; ty += (-my * 0.3 - ty) * 0.04;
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

    const onResize = () => { renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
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

const glassCard: React.CSSProperties = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(139,92,246,0.16)",
  borderRadius: 18,
  padding: "1.35rem",
  backdropFilter: "blur(16px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)",
  position: "relative",
  overflow: "hidden",
};

function Card({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      id={id}
      className={`${className} opacity-0`}
      style={{ ...glassCard, transform: "translateY(16px)", transition: "border-color .2s, transform .2s" }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.32)", duration: .25, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.16)", duration: .3, ease: "power2.out" })}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: "linear-gradient(135deg,rgba(139,92,246,.05),rgba(34,211,238,.02))", pointerEvents: "none" }} />
      <div style={{ position: "relative" }}>{children}</div>
    </div>
  );
}

const cardTitle: React.CSSProperties = {
  fontSize: ".72rem", fontWeight: 700, letterSpacing: ".1em",
  textTransform: "uppercase", color: "rgba(167,139,250,.55)", marginBottom: "1rem",
};

function StatPill({ id, val, label, delta, up, color }: {
  id: string; val: string; label: string; delta: string; up: boolean; color: string;
}) {
  return (
    <div
      id={id}
      className="opacity-0"
      style={{
        background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)",
        borderRadius: 16, padding: "1rem .85rem", textAlign: "center",
        transform: "translateY(12px)", backdropFilter: "blur(16px)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", transition: "border-color .2s, transform .2s",
      }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.4)", duration: .2, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0, borderColor: "rgba(139,92,246,.16)", duration: .25, ease: "power2.out" })}
    >
      <div style={{ fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-.04em", background: color, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
        {val}
      </div>
      <div style={{ fontSize: ".65rem", color: "rgba(196,181,253,.45)", marginTop: ".15rem", letterSpacing: ".04em", textTransform: "uppercase" }}>{label}</div>
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 3,
        fontSize: ".65rem", fontWeight: 600, padding: "2px 7px", borderRadius: 99, marginTop: ".4rem",
        ...(up
          ? { background: "rgba(34,197,94,.12)", color: "#4ade80", border: "1px solid rgba(34,197,94,.2)" }
          : { background: "rgba(248,113,113,.1)", color: "#f87171", border: "1px solid rgba(248,113,113,.18)" }),
      }}>
        {up ? "↑" : "↓"} {delta}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading, error } = useAnalytics();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useThreeBackground(canvasRef, !!data);

  useEffect(() => {
    if (!data) return;
    gsap.timeline({ delay: 0.1 })
      .to("#an-eyebrow", { opacity: 1, y: 0, duration: .7, ease: "power3.out" })
      .to("#an-head", { opacity: 1, y: 0, duration: .9, ease: "power4.out" }, "-=.4")
      .to(["#an-sp0", "#an-sp1", "#an-sp2", "#an-sp3"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" }, "-=.4")
      .to(["#an-c0", "#an-c1", "#an-c2", "#an-c3"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
  }, [data]);

  if (isLoading) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
        <span style={{ fontSize: ".75rem", color: "rgba(139,92,246,.4)", letterSpacing: ".05em" }}>Loading analytics…</span>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.7)" }}>{error}</span>
    </div>
  );

  if (!data) return null;

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 25%, transparent 0%, rgba(4,3,8,0.45) 70%, rgba(4,3,8,0.92) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-6 pb-14 pt-8">

        <div className="mb-7">
          <div id="an-eyebrow" className="mb-4 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Last 30 days</span>
          </div>
          <h1 id="an-head" className={`${anton.className} translate-y-8 text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
            Analytics{" "}
            <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">overview.</span>
          </h1>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: ".75rem", marginBottom: "1.25rem" }}>
          <StatPill id="an-sp0" val={String(data.overview.totalCards)} label="Cards studied" delta="18%" up color="linear-gradient(120deg,#a78bfa,#22d3ee)" />
          <StatPill id="an-sp1" val={data.overview.totalTime} label="Study time" delta="6%" up color="linear-gradient(120deg,#22d3ee,#38bdf8)" />
          <StatPill id="an-sp2" val={`${data.overview.avgScore}%`} label="Avg. score" delta="2%" up={false} color="linear-gradient(120deg,#a78bfa,#c4b5fd)" />
          <StatPill id="an-sp3" val={String(data.overview.streak)} label="Day streak" delta="4" up color="linear-gradient(120deg,#34d399,#22d3ee)" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
          <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <Card id="an-c0">
              <div style={cardTitle}>Daily Activity</div>
              <ActivityChart data={data.dailyActivity} />
            </Card>
            <Card id="an-c1">
              <div style={cardTitle}>Mastery Heatmap · Last 28 days</div>
              <MasteryHeatmap maps={data.mapMastery} />
            </Card>
          </div>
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
    </div>
  );
}