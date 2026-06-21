"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, Compass } from "lucide-react";
import ExploreCard    from "@/components/explore/ExploreCard";
import ExploreFilters from "@/components/explore/ExploreFilters";
import Pagination     from "@/components/explore/Pagination";

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function useExploreBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    if (!canvasRef.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;

    let disposed = false;
    let cleanupFn: (() => void) | null = null;

    const waitForSize = (tries: number) => {
      if (disposed) return;
      if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
        cleanupFn = setupScene();
      } else if (tries < 60) {
        requestAnimationFrame(() => waitForSize(tries + 1));
      }
    };

    const setupScene = (): (() => void) => {
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x050410, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050410, 0.032);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 18);

    const rand = makeRng(37);
    const N = 42;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 3 + rand() * 9;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.2, 0.8, 0.65);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.5)
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.07 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pPos = new Float32Array(350 * 3);
    for (let i = 0; i < 350; i++) {
      pPos[i * 3] = (rand() - 0.5) * 42;
      pPos[i * 3 + 1] = (rand() - 0.5) * 42;
      pPos[i * 3 + 2] = (rand() - 0.5) * 42;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.22 });
    const parts = new THREE.Points(pGeo, pMat);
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
      tx += (mx * 0.4 - tx) * 0.04; ty += (-my * 0.25 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
      angle += 0.0008;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.07;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.15 * Math.sin(t + nPh[i]));
        nMats[i].opacity = 0.3 + 0.25 * Math.sin(t * 0.8 + nPh[i]);
      });
      parts.rotation.y = t * 0.005;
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
        sGeo.dispose(); eGeo.dispose(); pGeo.dispose();
        nMats.forEach((m) => m.dispose()); eMat.dispose(); pMat.dispose();
        renderer.dispose(); renderer.forceContextLoss?.();
      };
    };

    waitForSize(0);

    return () => {
      disposed = true;
      if (cleanupFn) cleanupFn();
    };
  }, [canvasRef]);
}

export default function ExplorePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useExploreBackground(canvasRef);

  const [maps,       setMaps]       = useState<any[]>([]);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page,       setPage]       = useState(1);
  const [query,      setQuery]      = useState("");
  const [sort,       setSort]       = useState("popular");
  const [loading,    setLoading]    = useState(true);
  const [forking,    setForking]    = useState<string | null>(null);
  const [forkError,  setForkError]  = useState<string | null>(null);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: query, sort, page: String(page) });
      const res  = await fetch(`/api/explore?${params}`);
      if (res.ok) {
        const data = await res.json();
        setMaps(data.maps ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } catch {}
    setLoading(false);
  }, [query, sort, page]);

  useEffect(() => { fetchMaps(); }, [fetchMaps]);
  useEffect(() => { setPage(1); }, [query, sort]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const targets = ["#exp-head", "#exp-filters"].filter((sel) => document.querySelector(sel));
      if (targets.length) {
        gsap.fromTo(targets, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", clearProps: "opacity,transform" });
      }
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (loading) return;
    const ctx = gsap.context(() => {
      if (document.querySelector("[data-explore-card]")) {
        gsap.fromTo("[data-explore-card]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: "power3.out", clearProps: "opacity,transform" });
      }
      if (document.querySelector("#exp-empty")) {
        gsap.fromTo("#exp-empty", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: "power3.out", clearProps: "opacity,transform" });
      }
    });
    return () => ctx.revert();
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
        try {
          const body = await res.json();
          if (body?.error) msg = body.error;
        } catch {}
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
    <div style={{ minHeight: "calc(100vh - 3.5rem)", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", minHeight: "100vh", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 1152, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        <div id="exp-head" style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: "1.5rem" }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(139,92,246,.12)", border: "1px solid rgba(139,92,246,.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Compass className="w-6 h-6" style={{ color: "#a78bfa" }} />
          </div>
          <div>
            <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
              Explore
            </h1>
            <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>
              Discover and fork knowledge maps from the community
              {total > 0 && ` · ${total} maps`}
            </p>
          </div>
        </div>

        <div id="exp-filters" style={{ marginBottom: "1.75rem" }}>
          <ExploreFilters query={query} sort={sort} onQuery={setQuery} onSort={setSort} />
        </div>

        {forkError && (
          <div style={{ marginBottom: "1rem", padding: ".7rem 1rem", borderRadius: 10, background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.25)", color: "#f87171", fontSize: ".8rem" }}>
            {forkError}
          </div>
        )}

        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "6rem 0" }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
          </div>
        ) : maps.length === 0 ? (
          <div id="exp-empty" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "6rem 0", gap: 12 }}>
            <Compass className="w-10 h-10" style={{ color: "rgba(167,139,250,.25)" }} />
            <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>
              {query ? `No maps found for "${query}"` : "No public maps yet. Be the first to publish one!"}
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

        <div style={{ marginTop: "2rem" }}>
          <Pagination page={page} totalPages={totalPages} onPage={setPage} />
        </div>
      </div>
    </div>
  );
}