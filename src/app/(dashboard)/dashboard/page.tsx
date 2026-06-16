"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import Link from "next/link";
import { Map, BookOpen, Brain, ArrowRight, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

/* ─── types ───────────────────────────────────────────────────────── */
type MapItem = { id: string; title: string; nodeCount: number; updatedAt: string };
type DashboardData = { name: string; mapCount: number; quizCount: number; maps: MapItem[] };

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ─── Three.js ambient background (sized to its own canvas box) ───── */
function useThreeBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const initedRef = useRef(false);

  useEffect(() => {
    if (initedRef.current || !canvasRef.current) return;
    initedRef.current = true;

    const canvas = canvasRef.current;
    // Size to the canvas's own box, not the viewport — so it fits the
    // content pane (sidebar/navbar are outside this element).
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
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

    // Observe the canvas box so the renderer tracks layout changes
    // (sidebar collapse, window resize) without overflowing the pane.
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
      renderer.dispose();
      initedRef.current = false;
    };
  }, [canvasRef]);
}

/* ─── shared styles ───────────────────────────────────────────────── */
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

function Card({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      style={{ ...cardStyle, opacity: 0, transform: "translateY(16px)" }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.28)", duration: .25, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0,  borderColor: "rgba(139,92,246,.14)", duration: .3,  ease: "power2.out" })}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: "linear-gradient(135deg,rgba(139,92,246,.04),rgba(34,211,238,.02))", pointerEvents: "none" }} />
      {children}
    </div>
  );
}

const cardTitle: React.CSSProperties = {
  fontSize: ".72rem", fontWeight: 600, letterSpacing: ".07em",
  textTransform: "uppercase", color: "rgba(167,139,250,.5)", marginBottom: "1rem",
};

function StatPill({ id, val, label, delta, up, color, icon: Icon }: {
  id: string; val: string; label: string; delta?: string; up?: boolean; color: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}) {
  return (
    <div
      id={id}
      style={{
        background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.12)",
        borderRadius: 12, padding: ".85rem .75rem", textAlign: "center",
        opacity: 0, transform: "translateY(12px)", transition: "border-color .2s, transform .2s",
      }}
      onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.3)", duration: .2, ease: "power2.out" })}
      onMouseLeave={e => gsap.to(e.currentTarget, { y: 0,  borderColor: "rgba(139,92,246,.12)", duration: .25, ease: "power2.out" })}
    >
      <Icon className="w-4 h-4" style={{ color: "rgba(167,139,250,.55)", margin: "0 auto .3rem" }} />
      <div style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-.04em", background: color, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
        {val}
      </div>
      <div style={{ fontSize: ".65rem", color: "rgba(196,181,253,.38)", marginTop: ".15rem", letterSpacing: ".04em", textTransform: "uppercase" }}>{label}</div>
      {delta && (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 3, fontSize: ".65rem", fontWeight: 600,
          padding: "2px 7px", borderRadius: 99, marginTop: ".35rem",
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

/* ─── Page ─────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useThreeBackground(canvasRef);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => r.ok ? r.json() : Promise.reject(new Error("Couldn't load your dashboard. Try refreshing.")))
      .then(setData)
      .catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    const tl = gsap.timeline({ delay: 0.1 });
    tl.to("#db-head", { opacity: 1, y: 0, duration: .8, ease: "power3.out" })
      .to(["#db-sp0","#db-sp1","#db-sp2"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" }, "-=.4")
      .to(["#db-c0","#db-c1"], { opacity: 1, y: 0, duration: .65, stagger: .1, ease: "power3.out" }, "-=.3");
  }, [data]);

  if (error) return (
    <div style={{ minHeight: "100%", background: "#050410", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.7)" }}>{error}</span>
    </div>
  );

  if (!data) return (
    <div style={{ position: "relative", minHeight: "100%", background: "#050410", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />
      <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
        <span style={{ fontSize: ".75rem", color: "rgba(139,92,246,.4)", letterSpacing: ".05em" }}>Loading dashboard…</span>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100%", background: "#050410", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif", position: "relative" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        <div id="db-head" style={{ marginBottom: "1.75rem", opacity: 0, transform: "translateY(14px)" }}>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
            Good to see you,{" "}
            <span style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              {data.name}
            </span>
          </h1>
          <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
            Here&apos;s a summary of your study activity.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: ".75rem", marginBottom: "1.25rem" }}>
          <StatPill id="db-sp0" icon={Map}      val={String(data.mapCount)}  label="Knowledge maps" delta="12%" up color="linear-gradient(120deg,#a78bfa,#22d3ee)" />
          <StatPill id="db-sp1" icon={Brain}    val={String(data.quizCount)} label="Quizzes taken"  delta="8%"  up color="linear-gradient(120deg,#22d3ee,#38bdf8)" />
          <StatPill id="db-sp2" icon={BookOpen} val="3 days"                 label="Study streak"   delta="4"   up color="linear-gradient(120deg,#34d399,#22d3ee)" />
        </div>

        <Card id="db-c0">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
            <div style={cardTitle}>Recent Maps</div>
            <Link href="/maps" style={{ fontSize: ".7rem", color: "rgba(167,139,250,.6)", display: "inline-flex", alignItems: "center", gap: 4 }}>
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {data.maps.length === 0 ? (
            <div style={{ border: "1px dashed rgba(139,92,246,.2)", borderRadius: 12, padding: "2.5rem", textAlign: "center" }}>
              <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)" }}>No maps yet.</p>
              <Link href="/maps" style={{ marginTop: ".5rem", display: "inline-block", fontSize: ".8rem", fontWeight: 500, color: "#a78bfa" }}>
                Create your first map →
              </Link>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".6rem" }}>
              {data.maps.map((map) => (
                <Link
                  key={map.id}
                  href={`/maps/${map.id}`}
                  style={{
                    display: "block", borderRadius: 12, padding: ".85rem",
                    background: "rgba(255,255,255,.02)", border: "1px solid rgba(139,92,246,.1)",
                    transition: "border-color .2s, transform .2s",
                  }}
                  onMouseEnter={e => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.32)", duration: .2 })}
                  onMouseLeave={e => gsap.to(e.currentTarget, { y: 0,  borderColor: "rgba(139,92,246,.1)",  duration: .25 })}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: ".82rem", fontWeight: 600, color: "#e9e3ff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{map.title}</p>
                      <p style={{ fontSize: ".68rem", color: "rgba(196,181,253,.38)", marginTop: ".2rem" }}>
                        {map.nodeCount} nodes · {formatDate(new Date(map.updatedAt))}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.4)", flexShrink: 0 }} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <div style={{ marginTop: "1rem" }}>
          <Card id="db-c1">
            <div style={cardTitle}>Quick Start</div>
            <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
              <Link href="/maps" style={{ flex: 1, minWidth: 140, textAlign: "center", padding: ".7rem", borderRadius: 12, fontSize: ".78rem", fontWeight: 600, color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)" }}>
                + New Map
              </Link>
              <Link href="/quiz" style={{ flex: 1, minWidth: 140, textAlign: "center", padding: ".7rem", borderRadius: 12, fontSize: ".78rem", fontWeight: 600, color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.18)" }}>
                Start a Quiz
              </Link>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}