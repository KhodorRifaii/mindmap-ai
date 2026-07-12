"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import MoleculeLogo from "@/components/MoleculeLogo";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const SECTIONS = [
  { word: "Capture", tint: "from-violet-400 via-sky-400 to-cyan-300", line: "Drop a PDF or paste your notes. Every idea becomes a node." },
  { word: "Connect", tint: "from-cyan-300 via-sky-400 to-violet-400", line: "Watch concepts link into a living 3D knowledge graph." },
  { word: "Learn", tint: "from-violet-400 via-fuchsia-400 to-cyan-300", line: "An AI tutor that knows your material, answering in context." },
  { word: "Master", tint: "from-emerald-300 via-cyan-300 to-violet-400", line: "Auto-generated quizzes turn knowledge into recall." },
];

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    if (!canvasRef.current) return;
    initialized.current = true;

    gsap.registerPlugin(ScrollTrigger);

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040308, 0.02);

    const camera = new THREE.PerspectiveCamera(58, W() / H(), 0.1, 1000);
    camera.position.set(6, 1, 26);

    function seeded(seed: number) {
      let s = seed;
      return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
    }
    const rng = seeded(99);

    const NODE_COUNT = 90;
    const nodePositions: THREE.Vector3[] = [];
    const nodePhases: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = 6 + rng() * 13;
      nodePositions.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nodePhases.push(rng() * Math.PI * 2);
    }

    const nodeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const nodeMats = nodePositions.map((_, i) => {
      const col = new THREE.Color().setHSL(0.73 - (i / NODE_COUNT) * 0.2, 0.92, 0.74);
      return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
    });
    const nodeMeshes = nodePositions.map((pos, i) => {
      const m = new THREE.Mesh(nodeGeo, nodeMats[i]);
      m.position.copy(pos);
      scene.add(m);
      return m;
    });

    const spriteTex = (() => {
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const g = c.getContext("2d")!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(167,139,250,1)");
      grad.addColorStop(0.3, "rgba(139,92,246,0.4)");
      grad.addColorStop(1, "rgba(34,211,238,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nodePositions.forEach(pos => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex, transparent: true, opacity: 0.38, depthWrite: false }));
      s.position.copy(pos);
      const sc = 0.8 + rng() * 1.3;
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    const edgePts: number[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 7.5) {
          edgePts.push(...nodePositions[i].toArray(), ...nodePositions[j].toArray());
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(edgePts), 3));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16 });
    scene.add(new THREE.LineSegments(edgeGeo, edgeMat));

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.5, 1),
      new THREE.MeshBasicMaterial({ color: 0x6d28d9, wireframe: true, transparent: true, opacity: 0.08 }),
    );
    scene.add(core);
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.06 }),
    );
    scene.add(inner);

    const partPos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      partPos[i * 3] = (rng() - 0.5) * 70;
      partPos[i * 3 + 1] = (rng() - 0.5) * 70;
      partPos[i * 3 + 2] = (rng() - 0.5) * 70;
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute("position", new THREE.BufferAttribute(partPos, 3));
    const particles = new THREE.Points(partGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.06, transparent: true, opacity: 0.4 }));
    scene.add(particles);

    // scroll-driven camera path: fly through the graph as you scroll
    const camState = { x: 6, y: 1, z: 26, lookX: -2 };
    const scrollProxy = { p: 0 };

    ScrollTrigger.create({
      trigger: "#mm-scroll-root",
      start: "top top",
      end: "bottom bottom",
      scrub: 1,
      onUpdate: (self) => { scrollProxy.p = self.progress; },
    });

    let mx = 0, my = 0, tx = 6, ty = 1;
    const onMouse = (e: MouseEvent) => {
      mx = (e.clientX / W() - 0.5) * 2;
      my = (e.clientY / H() - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);

    let autoAngle = 0;
    const clock = new THREE.Clock();
    let raf = 0;

    function tick() {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const p = scrollProxy.p;

      // camera dives inward + drifts as you scroll through sections
      const targetZ = 26 - p * 20;      // 26 -> 6, flying into the graph
      const targetX = 6 - p * 12;       // sweep across
      const targetY = 1 + Math.sin(p * Math.PI * 2) * 3;
      tx += (targetX + mx * 0.9 - tx) * 0.04;
      ty += (targetY - my * 0.5 - ty) * 0.04;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.lookAt(-2 + p * 4, 0, 0);

      autoAngle += 0.0016;
      scene.rotation.y = autoAngle + p * Math.PI * 0.5;
      scene.rotation.x = Math.sin(autoAngle * 0.3) * 0.1;

      nodeMeshes.forEach((m, i) => {
        const ph = nodePhases[i];
        m.scale.setScalar(1 + 0.25 * Math.sin(t * 1.2 + ph));
        nodeMats[i].opacity = 0.6 + 0.4 * Math.sin(t * 0.8 + ph);
      });

      core.rotation.y = t * 0.15;
      core.rotation.z = t * 0.08;
      const breathe = 1 + 0.06 * Math.sin(t * 0.5);
      core.scale.setScalar(breathe);
      inner.scale.setScalar(breathe * 0.9);
      particles.rotation.y = t * 0.01;
      particles.rotation.x = t * 0.005;
      edgeMat.opacity = 0.16 + p * 0.18;

      renderer.render(scene, camera);
    }
    tick();

    const onResize = () => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);

    // hero entrance
    gsap.timeline({ delay: 0.2 })
      .to("#mm-logo", { opacity: 1, duration: 0.8, ease: "power2.out" })
      .to("#mm-eyebrow", { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.3")
      .to("#mm-h1-l1", { opacity: 1, y: 0, duration: 1.1, ease: "power4.out" }, "-=0.4")
      .to("#mm-h1-l2", { opacity: 1, y: 0, duration: 1.1, ease: "power4.out" }, "-=0.85")
      .to("#mm-sub", { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, "-=0.7")
      .to("#mm-ctas", { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.6")
      .to("#mm-scroll", { opacity: 1, duration: 0.8, ease: "power2.out" }, "-=0.3")
      .to("#mm-hero-mol", { opacity: 1, duration: 1.2, ease: "power2.out" }, "-=1.2");

    gsap.to("#mm-scroll-dot", { y: 8, duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut" });

    // per-section scroll scenes: pin + reveal the big word
    const sceneCleanup: (() => void)[] = [];
    SECTIONS.forEach((_, i) => {
      const sec = `#sec-${i}`;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sec,
          start: "top top",
          end: "+=100%",
          pin: true,
          scrub: 1,
        },
      });
      tl.fromTo(`${sec} .sec-word`, { opacity: 0, y: 80, letterSpacing: "0.2em" }, { opacity: 1, y: 0, letterSpacing: "-0.01em", duration: 1, ease: "power3.out" })
        .fromTo(`${sec} .sec-line`, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, "-=0.4")
        .to(`${sec} .sec-word`, { opacity: 0, y: -60, duration: 0.8, ease: "power2.in" }, "+=0.6")
        .to(`${sec} .sec-line`, { opacity: 0, y: -30, duration: 0.6, ease: "power2.in" }, "<");
      sceneCleanup.push(() => tl.scrollTrigger?.kill());
    });

    // magnetic buttons
    document.querySelectorAll<HTMLElement>(".mm-btn").forEach(btn => {
      btn.addEventListener("mousemove", e => {
        const r = btn.getBoundingClientRect();
        gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.14, y: (e.clientY - r.top - r.height / 2) * 0.14, duration: 0.25, ease: "power2.out" });
      });
      btn.addEventListener("mouseleave", () => gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.4)" }));
    });

    ScrollTrigger.refresh();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      sceneCleanup.forEach((fn) => fn());
      ScrollTrigger.getAll().forEach((s) => s.kill());
      gsap.killTweensOf("*");
      renderer.dispose();
      initialized.current = false;
    };
  }, []);

  return (
    <div id="mm-scroll-root" className="relative w-full bg-[#040308] font-sans">
      {/* persistent WebGL + overlays fixed behind everything */}
      <canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full" />
      <div className="pointer-events-none fixed inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 80% 60% at 60% 40%, transparent 0%, rgba(4,3,8,0.45) 70%, rgba(4,3,8,0.9) 100%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      {/* fixed nav */}
      <header className="fixed left-0 right-0 top-0 z-30 flex items-center justify-between px-7 pt-7 sm:px-12">
        <span id="mm-logo" className="flex items-center gap-2.5 text-[15px] font-extrabold tracking-[-0.04em] text-[#ede9fe] opacity-0">
          <MoleculeLogo size={32} spin />
          MINDMAP<span className="text-violet-400">·AI</span>
        </span>
        <Link href="/login" className="mm-btn pointer-events-auto rounded-full border border-violet-500/25 bg-violet-500/5 px-5 py-2 text-[12px] font-semibold tracking-[0.04em] text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100">
          Sign in
        </Link>
      </header>

      {/* ── HERO ── */}
      <section className="relative z-10 flex h-screen flex-col">
        <div id="mm-hero-mol" className="pointer-events-none absolute right-[6vw] top-1/2 z-[6] hidden -translate-y-1/2 opacity-0 lg:block">
          <MoleculeLogo size={460} interactive spin />
        </div>

        <div className="flex flex-1 items-end justify-start">
          <div className="w-full max-w-3xl px-7 pb-28 sm:pl-24 sm:pr-12 sm:pb-32">
            <div id="mm-eyebrow" className="mb-5 inline-flex translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" style={{ boxShadow: "0 0 8px rgba(167,139,250,0.9)", animation: "mmPulse 2.4s ease-in-out infinite" }} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Now in early access</span>
            </div>

            <h1 className={`${anton.className} mb-6 uppercase leading-[0.9] tracking-[-0.01em] text-[#f4f0ff]`}>
              <span id="mm-h1-l1" className="block translate-y-8 text-[clamp(2.5rem,8.5vw,7rem)] opacity-0">Your mind,</span>
              <span id="mm-h1-l2" className="block translate-y-8 bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-[clamp(2.5rem,8.5vw,7rem)] text-transparent opacity-0">in motion.</span>
            </h1>

            <p id="mm-sub" className="mb-8 max-w-[42ch] translate-y-5 text-[clamp(0.95rem,1.6vw,1.15rem)] leading-relaxed text-violet-200/55 opacity-0">
              Drop a PDF or paste your notes. MindMap AI builds a living knowledge graph — linked, traversable, and always alive.
            </p>

            <div id="mm-ctas" className="flex translate-y-5 flex-wrap items-center gap-3 opacity-0">
              <Link href="/register" className="mm-btn pointer-events-auto inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 px-7 py-3.5 text-sm font-bold tracking-[-0.01em] text-sky-50 transition-[filter] hover:brightness-110" style={{ boxShadow: "0 0 40px rgba(109,40,217,0.45), inset 0 1px 0 rgba(255,255,255,0.1)" }}>
                Get started free
                <svg width="14" height="14" viewBox="0 0 13 13" fill="none">
                  <path d="M2 6.5h9M7 2l4.5 4.5L7 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <span className="text-[11px] tracking-[0.05em] text-violet-400/40">No credit card · Free forever tier</span>
            </div>
          </div>
        </div>

        <div id="mm-scroll" className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 opacity-0">
          <div className="flex h-9 w-5 items-start justify-center rounded-full border border-violet-400/30 p-1.5">
            <span id="mm-scroll-dot" className="h-1.5 w-1.5 rounded-full bg-violet-300/70" />
          </div>
        </div>
      </section>

      {/* ── WORD-REVEAL SECTIONS ── */}
      {SECTIONS.map((s, i) => (
        <section key={i} id={`sec-${i}`} className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
          <span className="mb-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
            0{i + 1} — MindMap AI
          </span>
          <h2 className={`${anton.className} sec-word bg-gradient-to-r ${s.tint} bg-clip-text text-[clamp(4rem,18vw,15rem)] uppercase leading-[0.85] tracking-[-0.02em] text-transparent`}>
            {s.word}
          </h2>
          <p className="sec-line mt-6 max-w-md text-[clamp(1rem,2vw,1.3rem)] leading-relaxed text-violet-100/70">
            {s.line}
          </p>
        </section>
      ))}

      {/* ── FINAL CTA ── */}
      <section className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
        <h2 className={`${anton.className} bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-[clamp(3rem,12vw,10rem)] uppercase leading-[0.85] tracking-[-0.02em] text-transparent`}>
          Start<br />mapping.
        </h2>
        <Link href="/register" className="mm-btn pointer-events-auto mt-10 inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 px-9 py-4 text-base font-bold text-sky-50 transition-[filter] hover:brightness-110" style={{ boxShadow: "0 0 50px rgba(109,40,217,0.5), inset 0 1px 0 rgba(255,255,255,0.1)" }}>
          Get started free
          <svg width="16" height="16" viewBox="0 0 13 13" fill="none">
            <path d="M2 6.5h9M7 2l4.5 4.5L7 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <p className="mt-16 text-[11px] tracking-[0.2em] text-violet-400/30">© 2026 MINDMAP AI</p>
      </section>

      <style>{`
        @keyframes mmPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(167,139,250,0.7); }
          50%      { box-shadow: 0 0 0 6px rgba(167,139,250,0); }
        }
      `}</style>
    </div>
  );
}