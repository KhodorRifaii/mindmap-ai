"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import * as THREE from "three";
import { BookOpen, History, Play, ArrowRight, Sparkles } from "lucide-react";
import type { KnowledgeMap } from "@/types/map";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function useStudyBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const inited = useRef(false);
  useEffect(() => {
    if (inited.current || !canvasRef.current) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    inited.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.028);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(5, 0, 18);

    const rand = makeRng(23);
    const N = 58;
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
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p);
      const sc = (0.85 + rand() * 1.0) * nBase[i];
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

    const pulseCount = reduce ? 0 : Math.min(12, edges.length);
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

    const DUST = 440;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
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
      tx += (5 + mx * 0.45 - tx) * 0.04;
      ty += (-my * 0.28 - ty) * 0.04;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.lookAt(0, 0, 0);
      angle += reduce ? 0.0002 : 0.0009;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.07;

      for (let i = 0; i < N; i++) {
        nMeshes[i].scale.setScalar(nBase[i] * (1 + 0.15 * Math.sin(t + nPh[i])));
        nMats[i].opacity = 0.4 + 0.4 * Math.sin(t * 0.8 + nPh[i]);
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

      dust.rotation.y = t * 0.005;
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
      inited.current = false;
    };
  }, [canvasRef]);
}

const border = "rgba(139,92,246,.18)";

const cardBase: React.CSSProperties = {
  textAlign: "left",
  borderRadius: 20,
  padding: "1.4rem",
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.02))",
  border: `1px solid ${border}`,
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
  cursor: "pointer",
  display: "flex",
  flexDirection: "column",
  gap: 14,
  minHeight: 168,
  position: "relative",
  overflow: "hidden",
};

function relTime(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return null;
  const diff = Date.now() - d;
  const day = 86400000;
  if (diff < day) return "today";
  if (diff < 2 * day) return "yesterday";
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  if (diff < 30 * day) return `${Math.floor(diff / (7 * day))}w ago`;
  return `${Math.floor(diff / (30 * day))}mo ago`;
}

function CardSkeleton() {
  return (
    <div style={{ ...cardBase, cursor: "default" }}>
      <div className="mm-shim" style={{ width: 40, height: 40, borderRadius: 11 }} />
      <div style={{ flex: 1 }}>
        <div className="mm-shim" style={{ width: "72%", height: 15, borderRadius: 6 }} />
        <div className="mm-shim" style={{ width: "90%", height: 10, borderRadius: 6, marginTop: 10 }} />
        <div className="mm-shim" style={{ width: "55%", height: 10, borderRadius: 6, marginTop: 7 }} />
      </div>
      <div className="mm-shim" style={{ width: 84, height: 12, borderRadius: 6 }} />
    </div>
  );
}

export default function StudyPage() {
  const router = useRouter();
  const [maps, setMaps] = useState<KnowledgeMap[]>([]);
  const [loadingMaps, setLoadingMaps] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useStudyBackground(canvasRef);

  useEffect(() => {
    fetch("/api/maps")
      .then((r) => r.json())
      .then((d) => setMaps(d.maps ?? []))
      .finally(() => setLoadingMaps(false));
  }, []);

  useEffect(() => {
    const tl = gsap.timeline({ delay: .05 });
    tl.to("#study-eyebrow", { opacity: 1, y: 0, duration: .6, ease: "power3.out" })
      .to("#study-head", { opacity: 1, y: 0, duration: .9, ease: "power4.out" }, "-=.3")
      .to("#study-sub", { opacity: 1, y: 0, duration: .6, ease: "power3.out" }, "-=.55")
      .to("#study-history", { opacity: 1, y: 0, duration: .6, ease: "power3.out" }, "-=.7");
    return () => { tl.kill(); };
  }, []);

  useEffect(() => {
    if (loadingMaps) return;
    gsap.fromTo("[data-map-card]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .06, ease: "power3.out", delay: .05 });
  }, [loadingMaps, maps.length]);

  const sub = useMemo(() => {
    if (loadingMaps) return "\u00a0";
    if (maps.length === 0) return "Build a map first, then quiz yourself on it.";
    return `${maps.length} ${maps.length === 1 ? "map" : "maps"} ready to quiz. Choose one to begin.`;
  }, [loadingMaps, maps.length]);

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 25%, transparent 0%, rgba(4,3,8,0.45) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pb-14 pt-8">
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "2.25rem", gap: "1rem" }}>
          <div>
            <div id="study-eyebrow" className="mb-4 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 opacity-0 backdrop-blur-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">Pick a map · Start a session</span>
            </div>
            <h1 id="study-head" className={`${anton.className} translate-y-8 text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
              Time to{" "}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">study.</span>
            </h1>
            <p id="study-sub" className="mt-4 max-w-md translate-y-4 text-[0.88rem] leading-relaxed text-violet-200/55 opacity-0">{sub}</p>
          </div>
          <button
            id="study-history"
            onClick={() => router.push("/quiz/history")}
            className="opacity-0"
            style={{ transform: "translateY(14px)", display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".6rem 1rem", fontSize: ".85rem", color: "rgba(196,181,253,.8)", background: "rgba(255,255,255,.05)", border: `1px solid ${border}`, backdropFilter: "blur(16px)", cursor: "pointer", whiteSpace: "nowrap", transition: "border-color .2s, transform .2s" }}
            onMouseEnter={(e) => gsap.to(e.currentTarget, { y: -2, borderColor: "rgba(139,92,246,.45)", duration: .2 })}
            onMouseLeave={(e) => gsap.to(e.currentTarget, { y: 0, borderColor: border, duration: .25 })}
          >
            <History className="w-4 h-4" /> History
          </button>
        </div>

        {loadingMaps ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {[0, 1, 2].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : maps.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4.5rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 18, background: "rgba(139,92,246,.1)", border: `1px solid ${border}` }}>
              <Sparkles className="w-6 h-6" style={{ color: "rgba(167,139,250,.55)" }} />
            </div>
            <p style={{ fontSize: ".9rem", color: "rgba(196,181,253,.5)", maxWidth: 280 }}>No maps to study yet. Create one and it'll show up here, ready to quiz.</p>
            <button onClick={() => router.push("/maps")}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".85rem", fontWeight: 600, color: "#a78bfa", background: "none", border: "none", cursor: "pointer" }}>
              Go to my maps <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {maps.map((m) => {
              const rel = relTime(m.updatedAt);
              return (
                <button
                  key={m.id}
                  data-map-card
                  onClick={() => router.push(`/quiz/${m.id}`)}
                  className="group"
                  style={{ ...cardBase, opacity: 0, transition: "border-color .25s, transform .25s, box-shadow .25s" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.45)"; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.1), 0 26px 55px -30px rgba(124,58,237,.65)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)"; }}
                >
                  <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))", pointerEvents: "none" }} />
                  <div className="relative" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 11, background: "rgba(139,92,246,.16)", border: "1px solid rgba(139,92,246,.2)" }}>
                      <BookOpen className="w-4 h-4" style={{ color: "#c4b5fd" }} />
                    </div>
                    {rel && <span style={{ fontSize: ".62rem", fontWeight: 600, letterSpacing: ".04em", color: "rgba(196,181,253,.45)", background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.14)", padding: "3px 8px", borderRadius: 99 }}>{rel}</span>}
                  </div>
                  <div className="relative" style={{ flex: 1 }}>
                    <p style={{ fontSize: ".98rem", fontWeight: 600, color: "#f0ebff", lineHeight: 1.3 }}>{m.title}</p>
                    {m.description && (
                      <p style={{ fontSize: ".76rem", color: "rgba(196,181,253,.42)", marginTop: 5, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{m.description}</p>
                    )}
                  </div>
                  <div className="relative" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 12, borderTop: "1px solid rgba(139,92,246,.1)" }}>
                    {typeof m.nodeCount === "number" ? (
                      <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)" }}>{m.nodeCount} nodes</span>
                    ) : <span />}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", fontWeight: 600, color: "#a78bfa" }}>
                      <Play className="w-3.5 h-3.5 transition-transform group-hover:scale-110" /> Start quiz
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .mm-shim{background:linear-gradient(90deg,rgba(255,255,255,.03) 0%,rgba(167,139,250,.11) 50%,rgba(255,255,255,.03) 100%);background-size:200% 100%;animation:mmShim 1.5s ease-in-out infinite}
        @keyframes mmShim{0%{background-position:200% 0}100%{background-position:-200% 0}}
      `}</style>
    </div>
  );
}