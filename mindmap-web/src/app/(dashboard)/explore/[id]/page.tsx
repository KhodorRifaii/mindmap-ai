"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, GitFork, ArrowLeft, Globe } from "lucide-react";
import { formatDate } from "@/lib/utils";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function usePublicMapBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const inited = useRef(false);
  useEffect(() => {
    if (inited.current || !canvasRef.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    inited.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040308, 0.028);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(4, 0, 19);

    const rand = makeRng(41);
    const N = 50;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 4 + rand() * 9;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.18, 0.8, 0.66);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 });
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.34, depthWrite: false }));
      s.position.copy(p);
      const sc = 0.5 + rand() * 0.9;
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.14 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pPos = new Float32Array(340 * 3);
    for (let i = 0; i < 340; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.26 }));
    scene.add(parts);

    const clock = new THREE.Clock();
    let raf = 0; let angle = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      angle += 0.0008;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.06;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.14 * Math.sin(t * 0.8 + nPh[i]));
        nMats[i].opacity = 0.4 + 0.3 * Math.sin(t * 0.7 + nPh[i]);
      });
      parts.rotation.y = t * 0.005;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      gsap.killTweensOf("*");
      renderer.dispose();
      inited.current = false;
    };
  }, [canvasRef]);
}

const border = "rgba(139,92,246,.16)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
const cardStyle: React.CSSProperties = {
  borderRadius: 18, border: `1px solid ${border}`, background: "rgba(255,255,255,.05)",
  backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", padding: "1.5rem", position: "relative", overflow: "hidden",
};

export default function PublicMapPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  usePublicMapBackground(canvasRef);

  const [map, setMap] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [forking, setForking] = useState(false);
  const [forked, setForked] = useState(false);

  useEffect(() => {
    fetch(`/api/maps/${id}`)
      .then((r) => r.json())
      .then((d) => setMap(d.map))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (loading || !map) return;
    gsap.fromTo(["#pm-back", "#pm-hero", "#pm-concepts-title"], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out" });
    gsap.fromTo("[data-concept]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, stagger: .04, ease: "power3.out", delay: .2 });
    gsap.fromTo("#pm-cta", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: "power3.out", delay: .3 });
  }, [loading, map]);

  const handleFork = async () => {
    setForking(true);
    const res = await fetch(`/api/maps/${id}/fork`, { method: "POST" });
    const data = await res.json();
    setForking(false);
    if (data.map) {
      setForked(true);
      setTimeout(() => router.push(`/maps/${data.map.id}`), 800);
    }
  };

  if (loading) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
    </div>
  );

  if (!map) return (
    <div style={{ minHeight: "100%", background: "#040308", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>Map not found.</span>
    </div>
  );

  const initials = (map.owner?.name ?? "?").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const forkBtn = (label: string) => (
    <button
      onClick={handleFork}
      disabled={forking || forked}
      style={{
        display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem",
        fontSize: ".82rem", fontWeight: 600, border: "none", flexShrink: 0,
        cursor: (forking || forked) ? "default" : "pointer",
        ...(forked
          ? { background: "rgba(74,222,128,.12)", color: "#4ade80", border: "1px solid rgba(74,222,128,.25)" }
          : { background: gradient, color: "#0a0118", opacity: forking ? .6 : 1, boxShadow: "0 0 24px -8px rgba(167,139,250,.6)" }),
      }}
    >
      {forking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitFork className="w-3.5 h-3.5" />}
      {label}
    </button>
  );

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 70%, rgba(4,3,8,0.93) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 896, margin: "0 auto", padding: "2rem 1.5rem 3.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>

        <button id="pm-back" onClick={() => router.back()}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: ".8rem", color: "rgba(196,181,253,.5)", background: "none", border: "none", cursor: "pointer", alignSelf: "flex-start", opacity: 0 }}>
          <ArrowLeft className="w-4 h-4" /> Back to explore
        </button>

        <div id="pm-hero" style={{ ...cardStyle, opacity: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <Globe className="w-4 h-4" style={{ color: "rgba(167,139,250,.6)" }} />
                <span style={{ fontSize: ".7rem", color: "rgba(196,181,253,.4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Public map</span>
              </div>
              <h1 className={anton.className} style={{ fontSize: "clamp(1.6rem,3.5vw,2.6rem)", textTransform: "uppercase", letterSpacing: "-.01em", lineHeight: 1, color: "#f4f0ff" }}>{map.title}</h1>
              {map.description && (
                <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.5)", marginTop: 12, lineHeight: 1.6 }}>{map.description}</p>
              )}
            </div>
            {forkBtn(forked ? "Forked! Redirecting…" : "Fork this map")}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16, paddingTop: 16, borderTop: `1px solid ${border}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {map.owner?.avatarUrl ? (
                <img src={map.owner.avatarUrl} style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} alt="" />
              ) : (
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", fontWeight: 700, color: "#0a0118" }}>
                  {initials}
                </div>
              )}
              <span style={{ fontSize: ".78rem", color: "rgba(196,181,253,.55)" }}>{map.owner?.name ?? "Anonymous"}</span>
            </div>
            <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)" }}>{map.nodes?.length ?? 0} nodes</span>
            <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)" }}>{map.edges?.length ?? 0} connections</span>
            <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginLeft: "auto" }}>Published {formatDate(map.createdAt)}</span>
          </div>
        </div>

        <div>
          <h2 id="pm-concepts-title" style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff", marginBottom: 12, opacity: 0 }}>Concepts in this map</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 8 }}>
            {(map.nodes ?? []).map((node: any) => (
              <div key={node.id} data-concept
                style={{ opacity: 0, borderRadius: 14, border: `1px solid ${border}`, background: "rgba(255,255,255,.05)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)", padding: "0.85rem", display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: gradient, marginTop: 6, flexShrink: 0 }} />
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
            <div>
              <p style={{ fontSize: ".85rem", fontWeight: 700, color: "#f0ebff" }}>Like this map?</p>
              <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.45)", marginTop: 2 }}>Fork it to your account and start building on top of it.</p>
            </div>
            {forkBtn(forked ? "Forked!" : "Fork map")}
          </div>
        )}
      </div>
    </div>
  );
}