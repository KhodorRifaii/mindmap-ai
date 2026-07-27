"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, GitFork, ArrowLeft, Globe, AlertCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import MapRating from "@/components/map/MapRating";
import type { PublicMap } from "@/types/explore";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function usePublicMapBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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
    scene.fog = new THREE.FogExp2(0x050409, 0.03);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(4, 0, 19);

    const rand = makeRng(41);
    const N = 54;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nBase: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 12, 12);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 4 + Math.pow(rand(), 0.8) * 9;
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      );
      nPos.push(p);
      nPh.push(rand() * Math.PI * 2);
      const hue = 0.74 - (r / 13) * 0.2;
      const col = new THREE.Color().setHSL(hue, 0.8, 0.64);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 });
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.12 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pulseCount = reduce ? 0 : Math.min(14, edges.length);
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

    const DUST = 420;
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

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: MouseEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    if (!reduce) window.addEventListener("mousemove", onPointer);

    const tmp = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0;
    let angle = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      angle += reduce ? 0.0002 : 0.0008;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      scene.rotation.y = angle + pointer.x * 0.18;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.06 + pointer.y * 0.12;

      for (let i = 0; i < N; i++) {
        nMeshes[i].scale.setScalar(nBase[i] * (1 + 0.13 * Math.sin(t * 0.8 + nPh[i])));
        nMats[i].opacity = 0.35 + 0.3 * Math.sin(t * 0.7 + nPh[i]);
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
      renderer.setSize(W(), H(), false);
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onPointer);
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
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
const cardStyle: React.CSSProperties = {
  borderRadius: 20,
  border: `1px solid ${border}`,
  background: "linear-gradient(180deg, rgba(255,255,255,.058), rgba(255,255,255,.022))",
  backdropFilter: "blur(22px) saturate(140%)",
  WebkitBackdropFilter: "blur(22px) saturate(140%)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.08), 0 24px 60px -34px rgba(0,0,0,.95)",
  padding: "1.75rem",
  position: "relative",
  overflow: "hidden",
};

function DetailSkeleton() {
  const shim: React.CSSProperties = { background: "linear-gradient(90deg,rgba(255,255,255,.03) 0%,rgba(167,139,250,.12) 50%,rgba(255,255,255,.03) 100%)", backgroundSize: "200% 100%", animation: "pmShim 1.5s ease-in-out infinite", borderRadius: 8 };
  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <div style={{ position: "relative", zIndex: 10, maxWidth: 896, margin: "0 auto", padding: "2rem 1.5rem 3.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div style={{ ...shim, width: 130, height: 14 }} />
        <div style={{ ...cardStyle }}>
          <div style={{ ...shim, width: 90, height: 12, marginBottom: 16 }} />
          <div style={{ ...shim, width: "60%", height: 40, marginBottom: 14 }} />
          <div style={{ ...shim, width: "90%", height: 12, marginBottom: 8 }} />
          <div style={{ ...shim, width: "75%", height: 12 }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 8 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ borderRadius: 14, border: `1px solid ${border}`, background: "rgba(255,255,255,.04)", padding: "0.85rem" }}>
              <div style={{ ...shim, width: "70%", height: 12, marginBottom: 8 }} />
              <div style={{ ...shim, width: "90%", height: 9 }} />
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes pmShim{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}

export default function PublicMapPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  usePublicMapBackground(canvasRef);

  const [map, setMap] = useState<PublicMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [forking, setForking] = useState(false);
  const [forked, setForked] = useState(false);
  const [forkError, setForkError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/maps/${id}`)
      .then((r) => r.json())
      .then((d) => setMap(d.map ?? null))
      .catch(() => setMap(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (loading || !map) return;
    gsap.fromTo(["#pm-back", "#pm-hero", "#pm-concepts-title"], { opacity: 0, y: 18, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .7, stagger: .09, ease: "power3.out", clearProps: "filter" });
    gsap.fromTo("[data-concept]", { opacity: 0, y: 16, scale: .98 }, { opacity: 1, y: 0, scale: 1, duration: .5, stagger: .045, ease: "power3.out", delay: .22 });
    gsap.fromTo("#pm-cta", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .7, ease: "power3.out", delay: .32 });
  }, [loading, map]);

  const handleFork = async () => {
    if (forking || forked) return;
    setForking(true);
    setForkError(null);
    try {
      const res = await fetch(`/api/maps/${id}/fork`, { method: "POST" });
      if (!res.ok) {
        let msg = "Fork failed. Please try again.";
        if (res.status === 400) msg = "You can't fork your own map";
        else if (res.status === 401) msg = "Please sign in to fork maps";
        try { const body = await res.json(); if (body?.error) msg = body.error; } catch {}
        setForkError(msg);
        return;
      }
      const data = await res.json();
      if (data.map?.id) {
        setForked(true);
        setTimeout(() => router.push(`/maps/${data.map.id}`), 800);
      } else {
        setForkError("Fork failed. Please try again.");
      }
    } catch {
      setForkError("Fork failed. Please try again.");
    } finally {
      setForking(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (!map) return (
    <div style={{ minHeight: "100%", background: "radial-gradient(120% 90% at 50% 0%, #0a0618 0%, #040308 55%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: "2rem" }}>
      <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 20, background: "rgba(139,92,246,.1)", border: `1px solid ${border}`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)" }}>
        <Globe className="w-6 h-6" style={{ color: "rgba(167,139,250,.45)" }} />
      </div>
      <span style={{ fontSize: ".9rem", color: "rgba(196,181,253,.5)", textAlign: "center", maxWidth: 320 }}>This map couldn't be found or is no longer public.</span>
      <button onClick={() => router.push("/explore")}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".82rem", fontWeight: 600, color: "#a78bfa", background: "rgba(255,255,255,.04)", border: `1px solid rgba(139,92,246,.22)`, borderRadius: 12, padding: ".55rem 1.1rem", cursor: "pointer", transition: "background .2s, transform .2s" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.12)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,.04)"; }}>
        <ArrowLeft className="w-3.5 h-3.5" /> Back to explore
      </button>
    </div>
  );

  const initials = (map.owner?.name ?? "?").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const forkBtn = (label: string) => (
    <button
      onClick={handleFork}
      disabled={forking || forked}
      style={{
        display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".62rem 1.15rem",
        fontSize: ".82rem", fontWeight: 700, flexShrink: 0, position: "relative", overflow: "hidden",
        cursor: (forking || forked) ? "default" : "pointer",
        transition: "transform .2s, box-shadow .25s, filter .25s",
        ...(forked
          ? { background: "rgba(74,222,128,.12)", color: "#4ade80", border: "1px solid rgba(74,222,128,.28)" }
          : { background: gradient, color: "#0a0118", border: "none", opacity: forking ? .6 : 1, boxShadow: "0 8px 32px -8px rgba(167,139,250,.65), inset 0 1px 0 rgba(255,255,255,.4)" }),
      }}
      onMouseEnter={(e) => { if (!forking && !forked) { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.filter = "brightness(1.08)"; } }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.filter = "brightness(1)"; }}
    >
      {forking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitFork className="w-3.5 h-3.5" />}
      {label}
    </button>
  );

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 22%, transparent 0%, rgba(4,3,8,0.5) 66%, rgba(4,3,8,0.95) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.95) 0%, rgba(4,3,8,0.4) 45%, transparent 72%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="pm-container" style={{ position: "relative", zIndex: 10, maxWidth: 896, margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <button id="pm-back" onClick={() => router.back()}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: ".8rem", color: "rgba(196,181,253,.55)", background: "none", border: "none", cursor: "pointer", alignSelf: "flex-start", opacity: 0, transition: "color .2s, gap .2s" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "rgba(224,213,255,.85)"; e.currentTarget.style.gap = "10px"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "rgba(196,181,253,.55)"; e.currentTarget.style.gap = "8px"; }}>
          <ArrowLeft className="w-4 h-4" /> Back to explore
        </button>

        <div id="pm-hero" style={{ ...cardStyle, opacity: 0 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.08),rgba(34,211,238,.03))", pointerEvents: "none" }} />
          <div style={{ position: "absolute", top: -60, right: -40, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,58,237,.22), transparent 68%)", pointerEvents: "none", filter: "blur(6px)" }} />
          <div className="relative pm-hero-row" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 12, padding: ".28rem .6rem", borderRadius: 999, background: "rgba(139,92,246,.1)", border: "1px solid rgba(139,92,246,.2)" }}>
                <Globe className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.7)" }} />
                <span style={{ fontSize: ".66rem", color: "rgba(196,181,253,.55)", textTransform: "uppercase", letterSpacing: ".12em", fontWeight: 600 }}>Public map</span>
              </div>
              <h1 className={anton.className} style={{ fontSize: "clamp(1.6rem,3.5vw,2.6rem)", textTransform: "uppercase", letterSpacing: "-.01em", lineHeight: 1, color: "#f4f0ff", overflowWrap: "anywhere", textShadow: "0 0 40px rgba(167,139,250,.25)" }}>{map.title}</h1>
              {map.description && (
                <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.52)", marginTop: 12, lineHeight: 1.6 }}>{map.description}</p>
              )}
            </div>
            {forkBtn(forked ? "Forked! Redirecting…" : "Fork this map")}
          </div>

          {forkError && (
            <div className="relative" style={{ marginTop: 14, padding: ".6rem .85rem", borderRadius: 10, background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.25)", color: "#f87171", fontSize: ".78rem", display: "flex", alignItems: "center", gap: 8 }}>
              <AlertCircle className="w-3.5 h-3.5" style={{ flexShrink: 0 }} /> {forkError}
            </div>
          )}

          <div className="relative" style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16, paddingTop: 16, borderTop: `1px solid ${border}`, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {map.owner?.avatarUrl ? (
                <img src={map.owner.avatarUrl} style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", border: "1px solid rgba(139,92,246,.3)" }} alt="" />
              ) : (
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", fontWeight: 700, color: "#0a0118", boxShadow: "0 0 14px -2px rgba(167,139,250,.5)" }}>
                  {initials}
                </div>
              )}
              <span style={{ fontSize: ".78rem", color: "rgba(196,181,253,.58)" }}>{map.owner?.name ?? "Anonymous"}</span>
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".72rem", color: "rgba(196,181,253,.42)" }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "rgba(167,139,250,.7)" }} />{map.nodes?.length ?? 0} nodes
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".72rem", color: "rgba(196,181,253,.42)" }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "rgba(34,211,238,.7)" }} />{map.edges?.length ?? 0} connections
            </span>
            {map.createdAt && <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginLeft: "auto" }}>Published {formatDate(new Date(map.createdAt))}</span>}
          </div>

          {map.id && (
            <div className="relative" style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${border}` }}>
              <MapRating mapId={map.id} />
            </div>
          )}
        </div>

        <div>
          <h2 id="pm-concepts-title" style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff", marginBottom: 12, opacity: 0 }}>Concepts in this map</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 8 }}>
            {(map.nodes ?? []).map((node) => (
              <div key={node.id} data-concept
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.background = "linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03))"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.background = "linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02))"; }}
                style={{ opacity: 0, borderRadius: 14, border: `1px solid ${border}`, background: "linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02))", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)", padding: "0.9rem", display: "flex", alignItems: "flex-start", gap: 10, transition: "border-color .25s, transform .25s, background .25s" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: gradient, marginTop: 6, flexShrink: 0, boxShadow: "0 0 10px -1px rgba(167,139,250,.7)" }} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: ".82rem", fontWeight: 600, color: "#f0ebff" }}>{node.label}</p>
                  {node.summary && (
                    <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.42)", marginTop: 2, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {node.summary}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {(map.nodes ?? []).length > 0 && (
          <div id="pm-cta" style={{ ...cardStyle, opacity: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "linear-gradient(135deg,rgba(139,92,246,.08),rgba(34,211,238,.03))", pointerEvents: "none" }} />
            <div style={{ position: "absolute", bottom: -50, left: -30, width: 180, height: 180, borderRadius: "50%", background: "radial-gradient(circle, rgba(34,211,238,.16), transparent 70%)", pointerEvents: "none" }} />
            <div className="relative">
              <p style={{ fontSize: ".85rem", fontWeight: 700, color: "#f0ebff" }}>Like this map?</p>
              <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.45)", marginTop: 2 }}>Fork it to your account and start building on top of it.</p>
            </div>
            <div className="relative">{forkBtn(forked ? "Forked!" : "Fork map")}</div>
          </div>
        )}
      </div>

      <style>{`
        .pm-container { padding: 2rem 1.5rem 3.5rem; }
        @media (max-width: 640px) {
          .pm-container { padding: 1.25rem 1rem 2.5rem; }
          .pm-hero-row { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}