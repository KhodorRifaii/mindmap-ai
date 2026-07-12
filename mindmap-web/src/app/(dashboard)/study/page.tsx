"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, BookOpen, History, Play, ArrowRight } from "lucide-react";
import type { KnowledgeMap } from "@/types/map";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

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
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040308, 0.026);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(5, 0, 18);

    const rand = makeRng(23);
    const N = 55;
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
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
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
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.38, depthWrite: false }));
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pPos = new Float32Array(400 * 3);
    for (let i = 0; i < 400; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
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
      tx += (5 + mx * 0.4 - tx) * 0.04; ty += (-my * 0.25 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
      angle += 0.0009;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.07;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.16 * Math.sin(t + nPh[i]));
        nMats[i].opacity = 0.45 + 0.35 * Math.sin(t * 0.8 + nPh[i]);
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
      gsap.killTweensOf("*");
      renderer.dispose();
      inited.current = false;
    };
  }, [canvasRef]);
}

const border = "rgba(139,92,246,.16)";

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
    gsap.timeline({ delay: .05 })
      .to("#study-eyebrow", { opacity: 1, y: 0, duration: .6, ease: "power3.out" })
      .to("#study-head", { opacity: 1, y: 0, duration: .9, ease: "power4.out" }, "-=.3")
      .to("#study-history", { opacity: 1, y: 0, duration: .6, ease: "power3.out" }, "-=.6");
  }, []);

  useEffect(() => {
    if (loadingMaps) return;
    gsap.fromTo("[data-map-card]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .06, ease: "power3.out", delay: .05 });
  }, [loadingMaps, maps.length]);

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 60% 25%, transparent 0%, rgba(4,3,8,0.45) 70%, rgba(4,3,8,0.92) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.92) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-6 pb-14 pt-8">

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "2rem", gap: "1rem" }}>
          <div>
            <div id="study-eyebrow" className="mb-4 inline-flex w-fit translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Pick a map · Start a session</span>
            </div>
            <h1 id="study-head" className={`${anton.className} translate-y-8 text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff] opacity-0`}>
              Time to{" "}
              <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">study.</span>
            </h1>
          </div>
          <button
            id="study-history"
            onClick={() => router.push("/quiz/history")}
            className="opacity-0"
            style={{ transform: "translateY(14px)", display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".55rem .95rem", fontSize: ".85rem", color: "rgba(196,181,253,.75)", background: "rgba(255,255,255,.05)", border: `1px solid ${border}`, backdropFilter: "blur(16px)", cursor: "pointer", whiteSpace: "nowrap" }}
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
            {maps.map((m) => (
              <button
                key={m.id}
                data-map-card
                onClick={() => router.push(`/quiz/${m.id}`)}
                style={{ opacity: 0, textAlign: "left", borderRadius: 18, padding: "1.35rem", background: "rgba(255,255,255,.05)", border: `1px solid ${border}`, backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", cursor: "pointer", transition: "all .25s", display: "flex", flexDirection: "column", gap: 14, minHeight: 150 }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.transform = "translateY(-3px)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 38, height: 38, borderRadius: 10, background: "rgba(139,92,246,.14)" }}>
                  <BookOpen className="w-4 h-4" style={{ color: "#a78bfa" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: ".95rem", fontWeight: 600, color: "#f0ebff", lineHeight: 1.3 }}>{m.title}</p>
                  {m.description && (
                    <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.4)", marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{m.description}</p>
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