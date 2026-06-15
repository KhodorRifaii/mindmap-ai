"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { gsap } from "gsap";

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    if (!canvasRef.current) return;
    initialized.current = true;

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    /* ── renderer ───────────────────────────────────────────────────── */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x050410, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050410, 0.022);

    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 1000);
    camera.position.set(0, 0, 28);

    /* ── seeded RNG ─────────────────────────────────────────────────── */
    function seeded(seed: number) {
      let s = seed;
      return () => {
        s = (s * 1664525 + 1013904223) & 0xffffffff;
        return (s >>> 0) / 0xffffffff;
      };
    }
    const rng = seeded(99);

    /* ── nodes ──────────────────────────────────────────────────────── */
    const NODE_COUNT = 80;
    const nodePositions: THREE.Vector3[] = [];
    const nodePhases: number[] = [];

    for (let i = 0; i < NODE_COUNT; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = 6 + rng() * 12;
      nodePositions.push(
        new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ),
      );
      nodePhases.push(rng() * Math.PI * 2);
    }

    const nodeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const nodeMats = nodePositions.map((_, i) => {
      const col = new THREE.Color().setHSL(0.73 - (i / NODE_COUNT) * 0.18, 0.9, 0.72);
      return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
    });
    const nodeMeshes = nodePositions.map((pos, i) => {
      const m = new THREE.Mesh(nodeGeo, nodeMats[i]);
      m.position.copy(pos);
      scene.add(m);
      return m;
    });

    /* ── aura sprites ───────────────────────────────────────────────── */
    const spriteTex = (() => {
      const c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      const g = c.getContext("2d")!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0,   "rgba(167,139,250,1)");
      grad.addColorStop(0.3, "rgba(139,92,246,0.4)");
      grad.addColorStop(1,   "rgba(34,211,238,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();

    nodePositions.forEach(pos => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: spriteTex, transparent: true, opacity: 0.35, depthWrite: false }),
      );
      s.position.copy(pos);
      const sc = 0.8 + rng() * 1.2;
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    /* ── edges ──────────────────────────────────────────────────────── */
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
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.18 });
    scene.add(new THREE.LineSegments(edgeGeo, edgeMat));

    /* ── aura core ──────────────────────────────────────────────────── */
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

    /* ── star field ─────────────────────────────────────────────────── */
    const partPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      partPos[i * 3]     = (rng() - 0.5) * 60;
      partPos[i * 3 + 1] = (rng() - 0.5) * 60;
      partPos[i * 3 + 2] = (rng() - 0.5) * 60;
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute("position", new THREE.BufferAttribute(partPos, 3));
    const particles = new THREE.Points(
      partGeo,
      new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.06, transparent: true, opacity: 0.4 }),
    );
    scene.add(particles);

    /* ── cursor glow tracker ────────────────────────────────────────── */
    let mx = 0, my = 0, tx = 0, ty = 0;
    const gc = document.getElementById("mm-gc") as HTMLElement | null;

    const onMouse = (e: MouseEvent) => {
      mx = (e.clientX / W() - 0.5) * 2;
      my = (e.clientY / H() - 0.5) * 2;
      if (gc) { gc.style.left = e.clientX + "px"; gc.style.top = e.clientY + "px"; }
    };
    window.addEventListener("mousemove", onMouse);

    /* ── render loop ────────────────────────────────────────────────── */
    let autoAngle = 0;
    const clock = new THREE.Clock();
    let raf = 0;

    function tick() {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      tx += (mx * 0.8 - tx) * 0.04;
      ty += (-my * 0.5 - ty) * 0.04;
      camera.position.x = tx;
      camera.position.y = ty;
      camera.lookAt(0, 0, 0);

      autoAngle += 0.0018;
      scene.rotation.y = autoAngle;
      scene.rotation.x = Math.sin(autoAngle * 0.3) * 0.12;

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

      renderer.render(scene, camera);
    }
    tick();

    /* ── resize ─────────────────────────────────────────────────────── */
    const onResize = () => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    /* ── GSAP entrance ──────────────────────────────────────────────── */
    gsap.timeline({ delay: 0.15 })
      .to("#mm-eyebrow", { opacity: 1, y: 0, duration: 0.9,  ease: "power3.out" })
      .to("#mm-h1",      { opacity: 1, y: 0, duration: 1.0,  ease: "power3.out" }, "-=0.5")
      .to("#mm-sub",     { opacity: 1, y: 0, duration: 0.9,  ease: "power3.out" }, "-=0.6")
      .to("#mm-ctas",    { opacity: 1, y: 0, duration: 0.8,  ease: "power3.out" }, "-=0.5")
      .to("#mm-proof",   { opacity: 1,        duration: 0.7,  ease: "power2.out" }, "-=0.3");

    gsap.to(edgeMat, { opacity: 0.28, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });

    /* ── magnetic buttons ───────────────────────────────────────────── */
    document.querySelectorAll<HTMLElement>(".mm-btn").forEach(btn => {
      btn.addEventListener("mousemove", e => {
        const r = btn.getBoundingClientRect();
        gsap.to(btn, {
          x: (e.clientX - r.left - r.width / 2) * 0.12,
          y: (e.clientY - r.top - r.height / 2) * 0.12,
          duration: 0.25,
          ease: "power2.out",
        });
      });
      btn.addEventListener("mouseleave", () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.4)" });
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      initialized.current = false;
    };
  }, []);

  const hidden: React.CSSProperties = { opacity: 0, transform: "translateY(20px)" };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#050410",
        position: "relative",
        overflow: "hidden",
        fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Three.js canvas */}
      <canvas
        ref={canvasRef}
        style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0 }}
      />

      {/* Cursor bloom */}
      <div
        id="mm-gc"
        style={{
          position: "fixed",
          width: 320, height: 320,
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(124,58,237,0.12) 0%,transparent 70%)",
          pointerEvents: "none",
          transform: "translate(-50%,-50%)",
          zIndex: 5,
          transition: "left .08s linear,top .08s linear",
        }}
      />

      {/* UI layer */}
      <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* Nav */}
        <nav
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "1.2rem 2.2rem",
            borderBottom: "1px solid rgba(139,92,246,0.13)",
            backdropFilter: "blur(12px)",
            background: "rgba(5,4,16,0.4)",
          }}
        >
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.03em", color: "#ede9fe" }}>
            MindMap<span style={{ color: "#a78bfa" }}>AI</span>
          </span>
          <div style={{ display: "flex", gap: "2rem" }}>
            {["Features", "Pricing", "Docs"].map(l => (
              <a
                key={l} href="#"
                style={{ fontSize: 12.5, color: "rgba(196,181,253,0.45)", textDecoration: "none", letterSpacing: "0.02em", transition: "color .2s" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#c4b5fd")}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(196,181,253,0.45)")}
              >
                {l}
              </a>
            ))}
          </div>
        </nav>

        {/* Hero */}
        <div
          style={{
            flex: 1, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            padding: "5rem 1.5rem 4rem", textAlign: "center",
          }}
        >
          {/* Eyebrow */}
          <div
            id="mm-eyebrow"
            style={{
              ...hidden,
              display: "inline-flex", alignItems: "center", gap: 7,
              background: "rgba(109,40,217,0.14)",
              border: "1px solid rgba(139,92,246,0.28)",
              borderRadius: 999, padding: "5px 16px 5px 12px",
              marginBottom: "2rem",
            }}
          >
            <span
              style={{
                width: 7, height: 7, borderRadius: "50%", background: "#a78bfa",
                display: "inline-block", boxShadow: "0 0 6px rgba(167,139,250,0.8)",
                animation: "mmPulse 2.4s ease-in-out infinite",
              }}
            />
            <span style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: "0.1em", color: "#c4b5fd", textTransform: "uppercase" }}>
              Now in early access
            </span>
          </div>

          {/* Headline */}
          <h1
            id="mm-h1"
            style={{
              ...hidden,
              fontSize: "clamp(2.6rem,5.5vw,4.6rem)", fontWeight: 800,
              letterSpacing: "-0.045em", lineHeight: 1.04,
              color: "#f0ebff", margin: "0 0 1.4rem", maxWidth: 700,
            }}
          >
            Your knowledge,<br />
            <span
              style={{
                background: "linear-gradient(120deg,#a78bfa 0%,#38bdf8 50%,#22d3ee 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              mapped in 3D.
            </span>
          </h1>

          {/* Sub */}
          <p
            id="mm-sub"
            style={{
              ...hidden,
              fontSize: "clamp(.95rem,1.7vw,1.08rem)", lineHeight: 1.72,
              color: "rgba(196,181,253,0.55)", maxWidth: 430, margin: "0 0 2.6rem",
            }}
          >
            Drop a PDF or paste your notes. MindMap AI builds a living knowledge
            graph — linked, traversable, and always in motion.
          </p>

          {/* CTAs */}
          <div id="mm-ctas" style={{ ...hidden, display: "flex", gap: 11, flexWrap: "wrap", justifyContent: "center" }}>
            <Link
              href="/register"
              className="mm-btn"
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: ".72rem 1.65rem", borderRadius: 9,
                fontSize: 13.5, fontWeight: 700, color: "#f0f9ff",
                background: "linear-gradient(135deg,#7c3aed,#0891b2)",
                letterSpacing: "-0.01em", textDecoration: "none",
                boxShadow: "0 0 32px rgba(109,40,217,0.4),0 1px 0 rgba(255,255,255,0.08) inset",
                transition: "box-shadow .2s,filter .2s",
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1.15)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1)")}
            >
              Get started free
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 6.5h9M7 2l4.5 4.5L7 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>

            <Link
              href="/login"
              className="mm-btn"
              style={{
                display: "inline-flex", alignItems: "center",
                padding: ".72rem 1.65rem", borderRadius: 9,
                fontSize: 13.5, fontWeight: 500,
                color: "rgba(196,181,253,.7)",
                border: "1px solid rgba(139,92,246,.22)",
                background: "rgba(139,92,246,.07)",
                letterSpacing: "-0.01em", textDecoration: "none",
                transition: "border-color .18s,color .18s,background .18s",
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "rgba(139,92,246,.5)";
                el.style.color = "#c4b5fd";
                el.style.background = "rgba(139,92,246,.13)";
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = "rgba(139,92,246,.22)";
                el.style.color = "rgba(196,181,253,.7)";
                el.style.background = "rgba(139,92,246,.07)";
              }}
            >
              Sign in
            </Link>
          </div>

          <p id="mm-proof" style={{ ...hidden, marginTop: "2.2rem", fontSize: 11, color: "rgba(139,92,246,.32)", letterSpacing: "0.05em" }}>
            No credit card required · Free forever tier
          </p>
        </div>

        <footer style={{ textAlign: "center", padding: "1.2rem", borderTop: "1px solid rgba(139,92,246,.07)", fontSize: 11, color: "rgba(139,92,246,.25)", letterSpacing: "0.02em" }}>
          © 2026 MindMap AI · Built for curious minds
        </footer>
      </div>

      <style>{`
        @keyframes mmPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(167,139,250,0.7); }
          50%      { box-shadow: 0 0 0 5px rgba(167,139,250,0); }
        }
      `}</style>
    </main>
  );
}