"use client";

import { useEffect, useState, useRef } from "react";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, Sparkles, BookOpen } from "lucide-react";
import FlashcardDeck from "@/components/flashcards/FlashcardDeck";
import type { Flashcard, KnowledgeMap } from "@/types/map";

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ─── shared Three.js node-field background (sized to its own box) ── */
function useStudyBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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

const border = "rgba(139,92,246,.14)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

export default function StudyPage() {
  const [maps,        setMaps]        = useState<KnowledgeMap[]>([]);
  const [selectedMap, setSelectedMap] = useState<string | null>(null);
  const [flashcards,  setFlashcards]  = useState<Flashcard[]>([]);
  const [loading,     setLoading]     = useState(false);
  const [generating,  setGenerating]  = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useStudyBackground(canvasRef);

  useEffect(() => {
    fetch("/api/maps").then((r) => r.json()).then((d) => setMaps(d.maps ?? []));
  }, []);

  /* GSAP: header + selector settle in on mount */
  useEffect(() => {
    gsap.to(["#study-head", "#study-select", "#study-actions"], {
      opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05,
    });
  }, []);

  /* GSAP: reveal content whenever the deck/empty state changes */
  useEffect(() => {
    if (loading) return;
    gsap.fromTo("#study-content", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .55, ease: "power3.out" });
  }, [loading, flashcards.length, selectedMap]);

  const loadFlashcards = async (mapId: string) => {
    setSelectedMap(mapId);
    setLoading(true);
    const res  = await fetch(`/api/flashcards?mapId=${mapId}`);
    const data = await res.json();
    setFlashcards(data.flashcards ?? []);
    setLoading(false);
  };

  const generateQuiz = async () => {
    if (!selectedMap) return;
    setGenerating(true);
    const res  = await fetch("/api/ai/quiz", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ mapId: selectedMap, count: 10 }),
    });
    const data = await res.json();
    setFlashcards(data.flashcards ?? []);
    setGenerating(false);
  };

  const saveSession = async (results: { flashcardId: string; isCorrect: boolean }[]) => {
    if (!selectedMap) return;
    const correct = results.filter((r) => r.isCorrect).length;
    await fetch("/api/quiz-sessions", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ mapId: selectedMap, score: correct, total: results.length, answers: results }),
    });
  };

  return (
    <div style={{ minHeight: "100%", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 640, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        {/* Header */}
        <div id="study-head" style={{ marginBottom: "1.5rem", opacity: 0, transform: "translateY(14px)" }}>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
            Study
          </h1>
          <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
            Review flashcards and test your knowledge
          </p>
        </div>

        {/* Map selector */}
        <div id="study-select" style={{ marginBottom: "1rem", opacity: 0, transform: "translateY(14px)" }}>
          <label style={{ fontSize: ".8rem", fontWeight: 500, color: "rgba(196,181,253,.55)", display: "block", marginBottom: ".4rem" }}>
            Choose a map
          </label>
          <div style={{ position: "relative" }}>
            <select
              value={selectedMap ?? ""}
              onChange={(e) => loadFlashcards(e.target.value)}
              style={{
                width: "100%", borderRadius: 10, border: `1px solid ${border}`,
                background: "rgba(255,255,255,.03)", padding: ".6rem 2.25rem .6rem .75rem",
                fontSize: ".85rem", color: "#f0ebff", outline: "none", cursor: "pointer",
                appearance: "none", WebkitAppearance: "none", backdropFilter: "blur(8px)",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; }}
            >
              <option value="" disabled style={{ background: "#0a0118" }}>Select a map to study...</option>
              {maps.map((m) => (
                <option key={m.id} value={m.id} style={{ background: "#0a0118" }}>{m.title}</option>
              ))}
            </select>
            {/* custom chevron */}
            <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "rgba(167,139,250,.6)", fontSize: ".7rem" }}>▼</span>
          </div>
        </div>

        {/* Action */}
        {selectedMap && (
          <div id="study-actions" style={{ display: "flex", gap: 8, marginBottom: "1.5rem", opacity: 0, transform: "translateY(14px)" }}>
            <button
              onClick={generateQuiz}
              disabled={generating}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".82rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: generating ? "default" : "pointer", opacity: generating ? .5 : 1, boxShadow: "0 0 24px -8px rgba(167,139,250,.6)" }}
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate new quiz
            </button>
          </div>
        )}

        {/* Content */}
        <div id="study-content">
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "5rem 0" }}>
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
            </div>
          ) : flashcards.length > 0 ? (
            <FlashcardDeck flashcards={flashcards} onComplete={saveSession} />
          ) : selectedMap ? (
            <div style={{ textAlign: "center", padding: "4rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <BookOpen className="w-10 h-10" style={{ color: "rgba(167,139,250,.3)" }} />
              <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>No flashcards yet for this map.</p>
              <button onClick={generateQuiz} disabled={generating}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".85rem", fontWeight: 600, color: "#a78bfa", background: "none", border: "none", cursor: generating ? "default" : "pointer", opacity: generating ? .5 : 1 }}>
                <Sparkles className="w-3.5 h-3.5" /> Generate with AI
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}