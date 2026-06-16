"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";
import * as THREE from "three";
import { useRef } from "react";
import { useMaps } from "@/hooks/useMap";
import MapCard from "@/components/map/MapCard";
import CreateMapModal from "@/components/map/CreateMapModal";
import { Plus, Loader2 } from "lucide-react";

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ─── shared Three.js node-field background (sized to its own box) ── */
function useMapsBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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
    renderer.setClearColor(0x050410, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050410, 0.032);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 18);

    const rand = makeRng(17);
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
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.22 }));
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
      renderer.dispose();
      inited.current = false;
    };
  }, [canvasRef]);
}

export default function MapsPage() {
  const { maps, isLoading, createMap, deleteMap } = useMaps();
  const [modalOpen, setModalOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useMapsBackground(canvasRef);

  /* GSAP: header in, then stagger the grid once maps are loaded */
  useEffect(() => {
    gsap.to("#maps-head", { opacity: 1, y: 0, duration: .7, ease: "power3.out" });
  }, []);

  useEffect(() => {
    if (isLoading) return;
    gsap.fromTo(
      "[data-map-card]",
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: .55, stagger: .06, ease: "power3.out", delay: .05 }
    );
    gsap.fromTo("#maps-empty", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: "power3.out" });
  }, [isLoading, maps.length]);

  return (
    <div style={{ minHeight: "100%", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 1024, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        {/* Header */}
        <div id="maps-head" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.75rem", opacity: 0, transform: "translateY(14px)" }}>
          <div>
            <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
              My{" "}
              <span style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Maps
              </span>
            </h1>
            <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
              {maps.length} {maps.length === 1 ? "map" : "maps"}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".82rem", fontWeight: 600, color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", border: "none", cursor: "pointer", boxShadow: "0 0 24px -8px rgba(167,139,250,.6)" }}
          >
            <Plus className="w-4 h-4" />
            New map
          </button>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "5rem 0" }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
          </div>
        ) : maps.length === 0 ? (
          <div id="maps-empty" style={{ borderRadius: 16, border: "1px dashed rgba(139,92,246,.25)", background: "rgba(255,255,255,.02)", backdropFilter: "blur(8px)", padding: "4rem", textAlign: "center" }}>
            <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>No maps yet — create your first one.</p>
            <button
              onClick={() => setModalOpen(true)}
              style={{ marginTop: ".75rem", fontSize: ".85rem", fontWeight: 600, color: "#a78bfa", background: "none", border: "none", cursor: "pointer" }}
            >
              Create a map →
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: "1rem" }}>
            {maps.map((map) => (
              <div key={map.id} data-map-card style={{ opacity: 0 }}>
                <MapCard map={map} onDelete={deleteMap} />
              </div>
            ))}
          </div>
        )}

        <CreateMapModal open={modalOpen} onClose={() => setModalOpen(false)} onCreate={createMap} />
      </div>
    </div>
  );
}