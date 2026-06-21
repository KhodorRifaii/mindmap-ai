"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, BookOpen, History, Play, ArrowRight } from "lucide-react";
import type { KnowledgeMap } from "@/types/map";

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

function useStudyBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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

    const rand = makeRng(23);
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

const border = "rgba(139,92,246,.14)";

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
    const ctx = gsap.context(() => {
      const targets = ["#study-head", "#study-history"].filter((sel) => document.querySelector(sel));
      if (targets.length) {
        gsap.fromTo(targets, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", clearProps: "opacity,transform" });
      }
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (loadingMaps) return;
    const ctx = gsap.context(() => {
      if (document.querySelector("[data-map-card]")) {
        gsap.fromTo("[data-map-card]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .06, ease: "power3.out", clearProps: "opacity,transform" });
      }
    });
    return () => ctx.revert();
  }, [loadingMaps, maps.length]);

  return (
    <div style={{ minHeight: "calc(100vh - 3.5rem)", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", minHeight: "100vh", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 720, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        <div className="flex items-start justify-between" style={{ marginBottom: "2rem" }}>
          <div id="study-head">
            <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>Study</h1>
            <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
              Choose a map to start a quiz session
            </p>
          </div>
          <button
            id="study-history"
            onClick={() => router.push("/quiz/history")}
            className="inline-flex items-center gap-2 rounded-lg text-sm transition-colors"
            style={{ padding: ".5rem .9rem", color: "rgba(196,181,253,.7)", background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, cursor: "pointer", whiteSpace: "nowrap" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,.35)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = border)}
          >
            <History className="w-4 h-4" /> History
          </button>
        </div>

        {loadingMaps ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "5rem 0" }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
          </div>
        ) : maps.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <BookOpen className="w-10 h-10" style={{ color: "rgba(167,139,250,.3)" }} />
            <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>No maps yet. Create one to start studying.</p>
            <button onClick={() => router.push("/maps")}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".85rem", fontWeight: 600, color: "#a78bfa", background: "none", border: "none", cursor: "pointer" }}>
              Go to My Maps <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
            {maps.map((m) => (
              <button
                key={m.id}
                data-map-card
                onClick={() => router.push(`/quiz/${m.id}`)}
                style={{
                  textAlign: "left", borderRadius: 16, padding: "1.25rem",
                  background: "rgba(255,255,255,.03)", border: `1px solid ${border}`,
                  backdropFilter: "blur(8px)", cursor: "pointer", transition: "all .25s",
                  display: "flex", flexDirection: "column", gap: 14, minHeight: 140,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.34)"; e.currentTarget.style.transform = "translateY(-3px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, borderRadius: 10, background: "rgba(139,92,246,.12)" }}>
                  <BookOpen className="w-4 h-4" style={{ color: "#a78bfa" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: ".95rem", fontWeight: 600, color: "#f0ebff", lineHeight: 1.3 }}>{m.title}</p>
                  {m.description && (
                    <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.4)", marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {m.description}
                    </p>
                  )}
                </div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", fontWeight: 600, color: "#a78bfa" }}>
                  <Play className="w-3.5 h-3.5" /> Start quiz
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}