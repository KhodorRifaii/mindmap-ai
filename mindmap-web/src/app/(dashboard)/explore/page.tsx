"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import * as THREE from "three";
import { Compass, AlertCircle } from "lucide-react";
import ExploreCard from "@/components/explore/ExploreCard";
import ExploreFilters from "@/components/explore/ExploreFilters";
import Pagination from "@/components/explore/Pagination";
import type { ExploreMap } from "@/types/explore";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function useExploreBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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

    const rand = makeRng(37);
    const N = 62;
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

    const pulseCount = reduce ? 0 : Math.min(13, edges.length);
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

    const DUST = 460;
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
      tx += (5 + mx * 0.4 - tx) * 0.04;
      ty += (-my * 0.25 - ty) * 0.04;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.lookAt(0, 0, 0);
      angle += reduce ? 0.0003 : 0.0009;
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

function CardSkeleton() {
  const shim: React.CSSProperties = { background: "linear-gradient(90deg,rgba(255,255,255,.03) 0%,rgba(167,139,250,.11) 50%,rgba(255,255,255,.03) 100%)", backgroundSize: "200% 100%", animation: "expShim 1.5s ease-in-out infinite", borderRadius: 8 };
  return (
    <div style={{ borderRadius: 20, border: "1px solid rgba(139,92,246,.16)", background: "linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02))", backdropFilter: "blur(20px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", padding: "1.4rem", minHeight: 190, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ ...shim, width: 40, height: 40, borderRadius: 11 }} />
      <div style={{ ...shim, width: "70%", height: 16 }} />
      <div style={{ ...shim, width: "95%", height: 10 }} />
      <div style={{ ...shim, width: "60%", height: 10 }} />
      <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
        <div style={{ ...shim, width: 60, height: 22, borderRadius: 99 }} />
        <div style={{ ...shim, width: 72, height: 22, borderRadius: 99 }} />
      </div>
    </div>
  );
}

export default function ExplorePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useExploreBackground(canvasRef);

  const [maps, setMaps] = useState<ExploreMap[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("popular");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [forking, setForking] = useState<string | null>(null);
  const [forkError, setForkError] = useState<string | null>(null);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({ q: query, sort, page: String(page) });
      const res = await fetch(`/api/explore?${params}`);
      if (!res.ok) throw new Error("We couldn't load community maps. Try again.");
      const data = await res.json();
      setMaps(data.maps ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Something went wrong loading maps.");
      setMaps([]);
    } finally {
      setLoading(false);
    }
  }, [query, sort, page]);

  useEffect(() => { fetchMaps(); }, [fetchMaps]);
  useEffect(() => { setPage(1); }, [query, sort]);

  useEffect(() => {
    const tl = gsap.timeline({ delay: .05 });
    tl.to("#exp-eyebrow", { opacity: 1, y: 0, duration: .6, ease: "power3.out" })
      .to("#exp-head", { opacity: 1, y: 0, duration: .9, ease: "power4.out" }, "-=.3")
      .to("#exp-filters", { opacity: 1, y: 0, duration: .6, ease: "power3.out" }, "-=.5");
    return () => { tl.kill(); };
  }, []);

  useEffect(() => {
    if (loading) return;
    gsap.fromTo("[data-explore-card]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: "power3.out" });
  }, [loading, maps.length]);

  const handleFork = async (id: string) => {
    if (forking) return;
    setForking(id);
    setForkError(null);
    try {
      const res = await fetch(`/api/maps/${id}/fork`, { method: "POST" });
      if (!res.ok) {
        let msg = "Fork failed";
        if (res.status === 404) msg = "Fork route not found";
        else if (res.status === 400) msg = "You can't fork your own map";
        else if (res.status === 401) msg = "Please sign in to fork maps";
        try { const body = await res.json(); if (body?.error) msg = body.error; } catch {}
        setForkError(msg);
        return;
      }
      const data = await res.json();
      if (data.map?.id) router.push(`/maps/${data.map.id}`);
    } catch {
      setForkError("Fork failed. Please try again.");
    } finally {
      setForking(null);
    }
  };

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 25%, transparent 0%, rgba(4,3,8,0.45) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pb-14 pt-8">
        <div className="mb-6">
          <div id="exp-eyebrow" className="mb-4 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/20 px-4 py-1.5 opacity-0 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              Community maps{total > 0 ? ` · ${total}` : ""}
            </span>
          </div>
          <h1 id="exp-head" className={`${anton.className} translate-y-8 text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
            Explore &amp;{" "}
            <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">fork.</span>
          </h1>
        </div>

        <div id="exp-filters" style={{ marginBottom: "1.75rem", opacity: 0, transform: "translateY(14px)" }}>
          <ExploreFilters query={query} sort={sort} onQuery={setQuery} onSort={setSort} />
        </div>

        {forkError && (
          <div style={{ marginBottom: "1rem", padding: ".7rem 1rem", borderRadius: 12, background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.25)", color: "#f87171", fontSize: ".8rem", display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle className="w-4 h-4" style={{ flexShrink: 0 }} /> {forkError}
          </div>
        )}

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: "1rem" }}>
            {[0, 1, 2, 3, 4, 5].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : loadError ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5.5rem 0", gap: 14 }}>
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 18, background: "rgba(248,113,113,.08)", border: "1px solid rgba(248,113,113,.2)" }}>
              <AlertCircle className="w-6 h-6" style={{ color: "rgba(248,113,113,.7)" }} />
            </div>
            <p style={{ fontSize: ".88rem", color: "rgba(248,113,113,.7)" }}>{loadError}</p>
            <button onClick={fetchMaps}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".82rem", fontWeight: 600, color: "#a78bfa", background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.22)", borderRadius: 10, padding: ".5rem 1rem", cursor: "pointer" }}>
              Try again
            </button>
          </div>
        ) : maps.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5.5rem 0", gap: 14 }}>
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 18, background: "rgba(139,92,246,.1)", border: "1px solid rgba(139,92,246,.18)" }}>
              <Compass className="w-6 h-6" style={{ color: "rgba(167,139,250,.5)" }} />
            </div>
            <p style={{ fontSize: ".88rem", color: "rgba(196,181,253,.5)", maxWidth: 320, textAlign: "center" }}>
              {query ? `No maps match "${query}". Try a different search.` : "No public maps yet. Be the first to publish one."}
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: "1rem" }}>
            {maps.map((map) => (
              <div key={map.id} data-explore-card style={{ opacity: 0 }}>
                <ExploreCard map={map} onFork={handleFork} />
              </div>
            ))}
          </div>
        )}

        {!loading && !loadError && maps.length > 0 && (
          <div style={{ marginTop: "2rem" }}>
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </div>
        )}
      </div>

      <style>{`@keyframes expShim{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
    </div>
  );
}