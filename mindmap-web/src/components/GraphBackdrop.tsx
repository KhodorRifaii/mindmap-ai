"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

export type Tint = "violet" | "teal" | "cyan";

const PALETTE: Record<Tint, {
  seed: number;
  hue: (i: number, n: number, rand: () => number) => number;
  glow: [string, string, string, string];
  edge: number;
  core: number;
  dust: number;
  rings: boolean;
}> = {
  violet: {
    seed: 77,
    hue: (i, n) => 0.73 - (i / n) * 0.2,
    glow: ["rgba(167,139,250,1)", "rgba(109,40,217,0.35)", "rgba(56,189,248,0.1)", "rgba(34,211,238,0)"],
    edge: 0x7c3aed, core: 0x6d28d9, dust: 0xa78bfa, rings: false,
  },
  teal: {
    seed: 42,
    hue: (_i, _n, rand) => 0.5 + rand() * 0.25,
    glow: ["rgba(34,211,238,1)", "rgba(20,184,166,0.4)", "rgba(109,40,217,0.15)", "rgba(109,40,217,0)"],
    edge: 0x14b8a6, core: 0x0d9488, dust: 0x5eead4, rings: true,
  },
  cyan: {
    seed: 108,
    hue: (i, n) => 0.55 - (i / n) * 0.12,
    glow: ["rgba(103,232,249,1)", "rgba(56,189,248,0.38)", "rgba(139,92,246,0.12)", "rgba(139,92,246,0)"],
    edge: 0x0891b2, core: 0x155e75, dust: 0x67e8f9, rings: true,
  },
};

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

export default function GraphBackdrop({
  tint,
  density = "normal",
  parallax = true,
}: {
  tint: Tint;
  density?: "normal" | "rich";
  parallax?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current || !canvasRef.current) return;
    booted.current = true;

    const cfg = PALETTE[tint];
    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const N = density === "rich" ? 120 : 80;
    const DUST = density === "rich" ? 1100 : 700;
    const LINK_DIST = density === "rich" ? 6.4 : 6.0;

    const renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040308, 0.023);

    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(5, 0, 19);

    const rand = makeRng(cfg.seed);

    const pos: THREE.Vector3[] = [];
    const phase: number[] = [];
    const base: number[] = [];

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 4 + Math.pow(rand(), 0.75) * 12;
      pos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 0.8,
        r * Math.cos(phi),
      ));
      phase.push(rand() * Math.PI * 2);
      base.push(0.75 + rand() * 0.7);
    }

    const nodeGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const nodeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 });
    const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, N);
    nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const colors = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      new THREE.Color().setHSL(cfg.hue(i, N, rand), 0.86, 0.7).toArray(colors, i * 3);
    }
    nodes.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    scene.add(nodes);

    const dummy = new THREE.Object3D();

    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = 128; c.height = 128;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, cfg.glow[0]);
      gr.addColorStop(0.3, cfg.glow[1]);
      gr.addColorStop(0.65, cfg.glow[2]);
      gr.addColorStop(1, cfg.glow[3]);
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();

    const glows: THREE.Sprite[] = [];
    pos.forEach((p, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, transparent: true, opacity: 0.4,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      s.position.copy(p);
      const sc = 0.7 + rand() * 1.2;
      s.scale.set(sc, sc, 1);
      s.userData = { base: sc, ph: phase[i] };
      scene.add(s);
      glows.push(s);
    });

    const edgePts: number[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (pos[i].distanceTo(pos[j]) < LINK_DIST) {
          edgePts.push(...pos[i].toArray(), ...pos[j].toArray());
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePts, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: cfg.edge, transparent: true, opacity: 0.2,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    scene.add(new THREE.LineSegments(edgeGeo, edgeMat));

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.6, 1),
      new THREE.MeshBasicMaterial({ color: cfg.core, wireframe: true, transparent: true, opacity: 0.08 }),
    );
    scene.add(core);

    let ring1: THREE.Mesh | null = null;
    let ring2: THREE.Mesh | null = null;
    if (cfg.rings) {
      ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(5.5, 0.015, 8, 120),
        new THREE.MeshBasicMaterial({ color: cfg.edge, transparent: true, opacity: 0.22 }),
      );
      ring1.rotation.x = Math.PI / 3;
      scene.add(ring1);

      ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(8, 0.012, 8, 140),
        new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16 }),
      );
      ring2.rotation.set(-Math.PI / 5, Math.PI / 4, 0);
      scene.add(ring2);
    }

    const dustPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = (rand() - 0.5) * 62;
      dustPos[i * 3 + 1] = (rand() - 0.5) * 62;
      dustPos[i * 3 + 2] = (rand() - 0.5) * 62;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: cfg.dust, size: 0.055, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    }));
    scene.add(dust);

    let mx = 0, my = 0, tx = 5, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => {
      mx = (e.clientX / W() - 0.5) * 2;
      my = (e.clientY / H() - 0.5) * 2;
    };
    if (parallax) window.addEventListener("mousemove", onMouse, { passive: true });

    let scrollP = 0;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollP = max > 0 ? window.scrollY / max : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const clock = new THREE.Clock();
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      tx += (5 + mx * 0.9 - tx) * 0.04;
      ty += (-my * 0.45 - ty) * 0.04;
      camera.position.set(tx, ty, 19 - scrollP * 5);
      camera.lookAt(0, 0, 0);

      angle += 0.0014;
      scene.rotation.y = angle + scrollP * Math.PI * 0.35;
      scene.rotation.x = Math.sin(angle * 0.4) * 0.1;

      for (let i = 0; i < N; i++) {
        const ph = phase[i];
        const p = pos[i];
        dummy.position.set(
          p.x + Math.sin(t * 0.3 + ph) * 0.14,
          p.y + Math.cos(t * 0.26 + ph) * 0.14,
          p.z,
        );
        dummy.rotation.set(t * 0.18 + ph, t * 0.24 + ph, 0);
        dummy.scale.setScalar(base[i] * (1 + 0.24 * Math.sin(t * 1.1 + ph)));
        dummy.updateMatrix();
        nodes.setMatrixAt(i, dummy.matrix);
      }
      nodes.instanceMatrix.needsUpdate = true;

      for (const g of glows) {
        const s = g.userData.base * (1 + 0.2 * Math.sin(t * 1.0 + g.userData.ph));
        g.scale.set(s, s, 1);
        (g.material as THREE.SpriteMaterial).opacity =
          0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * 0.85 + g.userData.ph));
      }

      core.rotation.set(0, t * 0.11, t * 0.07);
      core.scale.setScalar(1 + 0.05 * Math.sin(t * 0.45));

      if (ring1) { ring1.rotation.z = t * 0.08; ring1.rotation.y = t * 0.05; }
      if (ring2) { ring2.rotation.z = -t * 0.06; }

      dust.rotation.y = t * 0.008;
      dust.rotation.x = t * 0.004;

      renderer.render(scene, camera);
    };

    if (!reduced) tick(); else renderer.render(scene, camera);

    const onResize = () => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    const ctx = gsap.context(() => {
      gsap.to(edgeMat, { opacity: 0.36, duration: 2, yoyo: true, repeat: -1, ease: "sine.inOut" });
      if (ring1) gsap.to(ring1.material, { opacity: 0.36, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
      if (ring2) gsap.to(ring2.material, { opacity: 0.26, duration: 3.1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 0.6 });
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ctx.revert();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[];
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      glowTex.dispose();
      renderer.dispose();
      booted.current = false;
    };
  }, [tint, density, parallax]);

  return (
    <>
      <canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full" />
      <div className="pointer-events-none fixed inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 70% at 55% 42%, transparent 0%, rgba(4,3,8,0.4) 70%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.9) 0%, rgba(4,3,8,0.35) 35%, transparent 60%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
    </>
  );
}