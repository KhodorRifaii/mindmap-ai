"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import MoleculeLogo from "@/components/MoleculeLogo";
import SiteNav from "@/components/SiteNav";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const GRAD = "bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent";

const SECTIONS = [
  { word: "Capture", tint: "from-violet-400 via-sky-400 to-cyan-300", line: "Drop a PDF or paste your notes. Every idea becomes a node.", cam: { x: 4, y: 2, z: 22, fov: 58 } },
  { word: "Connect", tint: "from-cyan-300 via-sky-400 to-violet-400", line: "Watch concepts link into a living 3D knowledge graph.", cam: { x: -6, y: -3, z: 12, fov: 66 } },
  { word: "Learn", tint: "from-violet-400 via-fuchsia-400 to-cyan-300", line: "An AI tutor that knows your material, answering in context.", cam: { x: 8, y: 5, z: 8, fov: 74 } },
  { word: "Master", tint: "from-emerald-300 via-cyan-300 to-violet-400", line: "Auto-generated quizzes turn knowledge into recall.", cam: { x: 0, y: 0, z: 30, fov: 52 } },
];

const ABOUT_PANELS = [
  {
    kicker: "01 / Philosophy",
    title: "Notes are dead.\nGraphs are alive.",
    body: "Linear documents force your brain to fake a structure it never had. MindMap AI extracts the structure that was already there, every claim, every dependency, every contradiction, and lets you walk through it.",
    stat: "0",
    statLabel: "folders required",
  },
  {
    kicker: "02 / Engine",
    title: "Semantic\ngravity.",
    body: "Every node carries an embedding. Related concepts pull toward each other in real 3D space, so the shape of your knowledge becomes something you can literally see, clusters, bridges, and the gaps you didn't know you had.",
    stat: "1.2M",
    statLabel: "edges / second",
  },
  {
    kicker: "03 / Tutor",
    title: "It read\neverything.",
    body: "The tutor isn't guessing. It's grounded in the exact subgraph you're standing in, it cites the node, shows you the path, and refuses to hallucinate a link that doesn't exist in your material.",
    stat: "100%",
    statLabel: "cited answers",
  },
  {
    kicker: "04 / Recall",
    title: "Gaps become\nquestions.",
    body: "The graph knows which nodes you've never traversed. Those become your quiz. Spaced repetition, but the schedule is derived from topology instead of a guess.",
    stat: "3×",
    statLabel: "retention lift",
  },
];

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || !canvasRef.current) return;
    initialized.current = true;

    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    let raf = 0;
    let disposed = false;
    let cleanupScene: (() => void) | null = null;

    const heroCtx = gsap.context(() => {
      gsap.set(".mm-h1-char", { opacity: 0, y: 80 });
      gsap.set("#mm-hero-mol", { opacity: 0, scale: 0.82, rotate: -8 });

      gsap.set("#mm-hero-stage", { autoAlpha: 1 });

      gsap.timeline({ delay: 0.05, defaults: { ease: "expo.out" } })
        .to("#mm-eyebrow", { opacity: 1, y: 0, duration: 0.9 })
        .to(".mm-h1-char", { opacity: 1, y: 0, duration: 1.3, stagger: 0.035 }, "-=0.5")
        .to("#mm-sub", { opacity: 1, y: 0, duration: 1 }, "-=0.9")
        .to("#mm-ctas", { opacity: 1, y: 0, duration: 0.9 }, "-=0.8")
        .to("#mm-scroll", { opacity: 1, duration: 0.8 }, "-=0.4")
        .to("#mm-marquee", { opacity: 1, duration: 0.8 }, "-=1.0");

      gsap.to("#mm-hero-mol", { opacity: 1, scale: 1, rotate: 0, duration: 1.8, delay: 0.3, ease: "power3.out" });
      gsap.to("#mm-hero-mol-inner", { y: -20, duration: 4.5, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2.4 });
      gsap.to("#mm-scroll-dot", { y: 9, duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut" });
    }, rootRef);

    function buildScene() {
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W(), H());
      renderer.setClearColor(0x040308, 1);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x040308, 0.022);

      const camera = new THREE.PerspectiveCamera(58, W() / H(), 0.1, 1000);
      camera.position.set(6, 1, 26);

      const rig = new THREE.Group();
      const shake = new THREE.Group();
      shake.add(rig);
      scene.add(shake);

      function seeded(seed: number) {
        let s = seed;
        return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
      }
      const rng = seeded(99);

      const NODE_COUNT = 140;
      const nodePositions: THREE.Vector3[] = [];
      const nodePhases: number[] = [];
      const nodeBase: number[] = [];

      for (let i = 0; i < NODE_COUNT; i++) {
        const theta = rng() * Math.PI * 2;
        const phi = Math.acos(2 * rng() - 1);
        const r = 6 + Math.pow(rng(), 0.7) * 15;
        nodePositions.push(new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta) * 0.72,
          r * Math.cos(phi),
        ));
        nodePhases.push(rng() * Math.PI * 2);
        nodeBase.push(0.7 + rng() * 0.9);
      }

      const nodeGeo = new THREE.IcosahedronGeometry(0.13, 0);
      const nodeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 });
      const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
      nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

      const colorAttr = new Float32Array(NODE_COUNT * 3);
      for (let i = 0; i < NODE_COUNT; i++) {
        const c = new THREE.Color().setHSL(0.73 - (i / NODE_COUNT) * 0.22, 0.92, 0.72);
        c.toArray(colorAttr, i * 3);
      }
      nodes.instanceColor = new THREE.InstancedBufferAttribute(colorAttr, 3);
      rig.add(nodes);

      const dummy = new THREE.Object3D();

      const spriteTex = (() => {
        const c = document.createElement("canvas");
        c.width = 128; c.height = 128;
        const g = c.getContext("2d")!;
        const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grad.addColorStop(0, "rgba(196,181,253,1)");
        grad.addColorStop(0.22, "rgba(139,92,246,0.42)");
        grad.addColorStop(0.55, "rgba(56,189,248,0.12)");
        grad.addColorStop(1, "rgba(34,211,238,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      })();

      const glows: THREE.Sprite[] = [];
      nodePositions.forEach((pos, i) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
          map: spriteTex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        s.position.copy(pos);
        const sc = 0.9 + rng() * 1.6;
        s.scale.set(sc, sc, 1);
        s.userData.base = sc;
        s.userData.ph = nodePhases[i];
        rig.add(s);
        glows.push(s);
      });

      const edgePts: number[] = [];
      const edgeProg: number[] = [];
      for (let i = 0; i < NODE_COUNT; i++) {
        for (let j = i + 1; j < NODE_COUNT; j++) {
          if (nodePositions[i].distanceTo(nodePositions[j]) < 6.4) {
            edgePts.push(...nodePositions[i].toArray(), ...nodePositions[j].toArray());
            const t = rng();
            edgeProg.push(t, t);
          }
        }
      }
      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePts, 3));
      edgeGeo.setAttribute("aProg", new THREE.Float32BufferAttribute(edgeProg, 1));

      const edgeMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uReveal: { value: 0.3 },
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(0x7c3aed) },
          uColorB: { value: new THREE.Color(0x22d3ee) },
        },
        vertexShader: `
          attribute float aProg;
          varying float vProg;
          varying float vDepth;
          void main() {
            vProg = aProg;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uReveal;
          uniform float uTime;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying float vProg;
          varying float vDepth;
          void main() {
            float alive = smoothstep(vProg - 0.08, vProg + 0.02, uReveal);
            float pulse = 0.72 + 0.28 * sin(uTime * 1.6 + vProg * 22.0);
            float fade  = 1.0 - smoothstep(10.0, 46.0, vDepth);
            vec3 col = mix(uColorA, uColorB, vProg);
            float a = alive * pulse * fade * 0.32;
            if (a < 0.004) discard;
            gl_FragColor = vec4(col, a);
          }`,
      });
      rig.add(new THREE.LineSegments(edgeGeo, edgeMat));

      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.6, 1),
        new THREE.MeshBasicMaterial({ color: 0x8b5cf6, wireframe: true, transparent: true, opacity: 0.1 }),
      );
      rig.add(core);

      const coreShell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(4.6, 2),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.04 }),
      );
      rig.add(coreShell);

      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(2.3, 48, 48),
        new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.07 }),
      );
      rig.add(inner);

      const P = 1400;
      const partPos = new Float32Array(P * 3);
      const partSize = new Float32Array(P);
      for (let i = 0; i < P; i++) {
        partPos[i * 3] = (rng() - 0.5) * 90;
        partPos[i * 3 + 1] = (rng() - 0.5) * 90;
        partPos[i * 3 + 2] = (rng() - 0.5) * 90;
        partSize[i] = 0.03 + rng() * 0.08;
      }
      const partGeo = new THREE.BufferGeometry();
      partGeo.setAttribute("position", new THREE.Float32BufferAttribute(partPos, 3));
      partGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(partSize, 1));

      const partMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
        vertexShader: `
          attribute float aSize;
          uniform float uTime;
          uniform float uPR;
          varying float vA;
          void main() {
            vec3 p = position;
            p.y += sin(uTime * 0.25 + p.x * 0.09) * 0.6;
            p.x += cos(uTime * 0.18 + p.z * 0.07) * 0.5;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = aSize * 320.0 * uPR / -mv.z;
            vA = 1.0 - smoothstep(20.0, 70.0, -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float a = (1.0 - smoothstep(0.15, 0.5, d)) * vA * 0.55;
            gl_FragColor = vec4(0.72, 0.62, 1.0, a);
          }`,
      });
      scene.add(new THREE.Points(partGeo, partMat));

      const S = { p: 0, vel: 0 };

      ScrollTrigger.create({
        trigger: "#mm-scroll-root",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self: any) => {
          S.p = self.progress;
          S.vel = gsap.utils.clamp(-1, 1, self.getVelocity() / 2600);
        },
      });

      let mx = 0, my = 0;
      const onMouse = (e: MouseEvent) => {
        mx = (e.clientX / W() - 0.5) * 2;
        my = (e.clientY / H() - 0.5) * 2;
      };
      window.addEventListener("mousemove", onMouse, { passive: true });

      const KEYS = [
        { x: 6, y: 1, z: 26, fov: 58, look: new THREE.Vector3(-2, 0, 0) },
        ...SECTIONS.map(s => ({ x: s.cam.x, y: s.cam.y, z: s.cam.z, fov: s.cam.fov, look: new THREE.Vector3(0, 0, 0) })),
        { x: -14, y: 3, z: 18, fov: 62, look: new THREE.Vector3(2, 0, 0) },
        { x: 0, y: 0, z: 34, fov: 50, look: new THREE.Vector3(0, 0, 0) },
      ];

      const camPos = new THREE.Vector3(6, 1, 26);
      const lookAt = new THREE.Vector3(-2, 0, 0);
      const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpL = new THREE.Vector3();
      const easeInOut = gsap.parseEase("power2.inOut");

      function sampleKeys(p: number) {
        const seg = p * (KEYS.length - 1);
        const i = Math.min(Math.floor(seg), KEYS.length - 2);
        const t = easeInOut(seg - i);
        const a = KEYS[i], b = KEYS[i + 1];
        tmpA.set(a.x, a.y, a.z);
        tmpB.set(b.x, b.y, b.z);
        tmpL.copy(a.look).lerp(b.look, t);
        return { pos: tmpA.lerp(tmpB, t), fov: THREE.MathUtils.lerp(a.fov, b.fov, t), look: tmpL };
      }

      const clock = new (class { private t0 = performance.now(); getElapsedTime() { return (performance.now() - this.t0) / 1000; } })();
      let auto = 0;
      let curVel = 0;

      function tick() {
        raf = requestAnimationFrame(tick);
        const t = clock.getElapsedTime();
        const p = S.p;

        curVel += (S.vel - curVel) * 0.08;

        const k = sampleKeys(p);
        camPos.lerp(k.pos, 0.055);
        camera.position.copy(camPos);
        camera.position.x += mx * 1.6;
        camera.position.y += -my * 0.9;

        lookAt.lerp(k.look, 0.06);
        camera.lookAt(lookAt);

        const targetFov = k.fov + Math.abs(curVel) * 9;
        camera.fov += (targetFov - camera.fov) * 0.07;
        camera.updateProjectionMatrix();

        camera.rotation.z += (curVel * 0.05 - camera.rotation.z) * 0.06;

        auto += 0.0014;
        rig.rotation.y = auto + p * Math.PI * 1.15;
        rig.rotation.x = Math.sin(auto * 0.35) * 0.12 + p * 0.25;

        shake.rotation.z = Math.sin(t * 0.21) * 0.012;

        for (let i = 0; i < NODE_COUNT; i++) {
          const ph = nodePhases[i];
          const pos = nodePositions[i];
          const pulse = 1 + 0.3 * Math.sin(t * 1.25 + ph);
          dummy.position.set(
            pos.x + Math.sin(t * 0.35 + ph) * 0.18,
            pos.y + Math.cos(t * 0.3 + ph) * 0.18,
            pos.z + Math.sin(t * 0.28 + ph * 1.7) * 0.18,
          );
          dummy.rotation.set(t * 0.2 + ph, t * 0.3 + ph, 0);
          dummy.scale.setScalar(nodeBase[i] * pulse * (1 + p * 0.35));
          dummy.updateMatrix();
          nodes.setMatrixAt(i, dummy.matrix);
        }
        nodes.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < glows.length; i++) {
          const g = glows[i];
          const s = g.userData.base * (1 + 0.22 * Math.sin(t * 1.1 + g.userData.ph));
          g.scale.set(s, s, 1);
          (g.material as THREE.SpriteMaterial).opacity = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(t * 0.9 + g.userData.ph));
        }

        edgeMat.uniforms.uTime.value = t;
        const revealTarget = gsap.utils.clamp(0, 1, 0.3 + p * 1.9);
        edgeMat.uniforms.uReveal.value += (revealTarget - edgeMat.uniforms.uReveal.value) * 0.06;
        partMat.uniforms.uTime.value = t;

        const breathe = 1 + 0.07 * Math.sin(t * 0.5);
        core.rotation.set(t * 0.06, t * 0.15, t * 0.08);
        core.scale.setScalar(breathe);
        coreShell.rotation.set(-t * 0.05, -t * 0.09, 0);
        coreShell.scale.setScalar(breathe * 1.02);
        inner.scale.setScalar(breathe * 0.92);

        (scene.fog as THREE.FogExp2).density = 0.022 - p * 0.008;

        renderer.render(scene, camera);
      }

      if (!reduced) tick(); else renderer.render(scene, camera);

      const onResize = () => {
        renderer.setSize(W(), H());
        camera.aspect = W() / H();
        camera.updateProjectionMatrix();
        partMat.uniforms.uPR.value = renderer.getPixelRatio();
        ScrollTrigger.refresh();
      };
      window.addEventListener("resize", onResize);

      ScrollTrigger.refresh();

      cleanupScene = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("mousemove", onMouse);
        window.removeEventListener("resize", onResize);
        scene.traverse((o: any) => {
          o.geometry?.dispose?.();
          const mat = o.material;
          if (Array.isArray(mat)) mat.forEach((x: any) => x.dispose()); else mat?.dispose?.();
        });
        spriteTex.dispose();
        renderer.dispose();
      };
    }

    const sceneRaf = requestAnimationFrame(() => requestAnimationFrame(buildScene));

    const scrollCtx = gsap.context(() => {
      gsap.set(".sec-char", { opacity: 0, y: 100 });
      gsap.set("#cta-word .sec-char", { opacity: 0, y: 110 });

      gsap.to("#mm-hero-copy", {
        yPercent: -20, opacity: 0, ease: "none", immediateRender: false, overwrite: "auto",
        scrollTrigger: { trigger: "#mm-hero", start: "top top", end: "bottom top", scrub: true },
      });

      gsap.to("#mm-hero-mol", {
        yPercent: 24, scale: 0.7, opacity: 0, ease: "none", immediateRender: false, overwrite: "auto",
        scrollTrigger: { trigger: "#mm-hero", start: "top top", end: "bottom top", scrub: true },
      });

      gsap.to(".mm-marquee-track", { xPercent: -50, duration: 26, ease: "none", repeat: -1 });

      SECTIONS.forEach((_, i) => {
        const sec = `#sec-${i}`;
        gsap.timeline({
          scrollTrigger: { trigger: sec, start: "top top", end: "+=140%", pin: true, scrub: 1, anticipatePin: 1 },
        })
          .fromTo(`${sec} .sec-num`, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.5 })
          .to(`${sec} .sec-char`, { opacity: 1, y: 0, duration: 1.1, stagger: 0.05, ease: "expo.out" }, "-=0.3")
          .fromTo(`${sec} .sec-rule`, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.inOut" }, "-=0.7")
          .fromTo(`${sec} .sec-line`, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.7 }, "-=0.5")
          .to({}, { duration: 0.9 })
          .to(`${sec} .sec-char`, { opacity: 0, y: -100, duration: 0.8, stagger: 0.03, ease: "expo.in" })
          .to(`${sec} .sec-rule`, { scaleX: 0, duration: 0.5 }, "<")
          .to(`${sec} .sec-line`, { opacity: 0, y: -30, duration: 0.55 }, "<")
          .to(`${sec} .sec-num`, { opacity: 0, x: 30, duration: 0.4 }, "<");
      });

      const track = document.querySelector<HTMLElement>(".about-track");
      if (!track) return;

      const aboutTween = gsap.to(track, {
        x: () => -(track.scrollWidth - W()),
        ease: "none",
        scrollTrigger: {
          trigger: "#about",
          start: "top top",
          end: () => "+=" + (track.scrollWidth - W() + H() * 0.6),
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      gsap.utils.toArray<HTMLElement>(".about-panel").forEach((panel) => {
        gsap.fromTo(panel.querySelectorAll(".ap-reveal"),
          { opacity: 0, y: 60 },
          {
            opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: "expo.out",
            scrollTrigger: { trigger: panel, containerAnimation: aboutTween, start: "left 78%", end: "left 34%", scrub: 1 },
          });

        gsap.fromTo(panel.querySelector(".ap-index"),
          { scale: 1.5, opacity: 0 },
          {
            scale: 1, opacity: 0.07, ease: "none",
            scrollTrigger: { trigger: panel, containerAnimation: aboutTween, start: "left right", end: "left left", scrub: 1 },
          });
      });

      gsap.utils.toArray<HTMLElement>(".about-card").forEach((card) => {
        gsap.fromTo(card.querySelectorAll(".ap-reveal"),
          { opacity: 0, y: 50 },
          {
            opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: "expo.out",
            scrollTrigger: { trigger: card, containerAnimation: aboutTween, start: "left 85%", end: "left 40%", scrub: 1 },
          });
      });

      gsap.to("#about-rail-fill", {
        scaleX: 1, ease: "none",
        scrollTrigger: { trigger: "#about", start: "top top", end: () => "+=" + (track.scrollWidth - W()), scrub: true, invalidateOnRefresh: true },
      });

      gsap.to("#cta-word .sec-char", {
        opacity: 1, y: 0, duration: 1.2, stagger: 0.045, ease: "expo.out",
        scrollTrigger: { trigger: "#cta", start: "top 70%", end: "top 25%", scrub: 1 },
      });

      document.querySelectorAll<HTMLElement>(".mm-btn").forEach(btn => {
        btn.addEventListener("mousemove", (e) => {
          const r = btn.getBoundingClientRect();
          gsap.to(btn, {
            x: (e.clientX - r.left - r.width / 2) * 0.24,
            y: (e.clientY - r.top - r.height / 2) * 0.24,
            duration: 0.4, ease: "power3.out",
          });
        });
        btn.addEventListener("mouseleave", () => gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1,0.35)" }));
      });

      const ring = document.getElementById("mm-cursor-ring");
      const dot = document.getElementById("mm-cursor");
      const qx = gsap.quickTo(dot, "x", { duration: 0.15, ease: "power3" });
      const qy = gsap.quickTo(dot, "y", { duration: 0.15, ease: "power3" });
      const rx = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" });
      const ry = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
      window.addEventListener("mousemove", (e) => { qx(e.clientX); qy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });

      document.querySelectorAll("a, button").forEach(el => {
        el.addEventListener("mouseenter", () => gsap.to(ring, { scale: 2.2, borderColor: "rgba(167,139,250,0.9)", duration: 0.35 }));
        el.addEventListener("mouseleave", () => gsap.to(ring, { scale: 1, borderColor: "rgba(167,139,250,0.3)", duration: 0.35 }));
      });
    }, rootRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(sceneRaf);
      cleanupScene?.();
      heroCtx.revert();
      scrollCtx.revert();
      ScrollTrigger.getAll().forEach(s => s.kill());
      initialized.current = false;
    };
  }, []);

  const splitChars = (word: string, cls: string, gradient?: string) =>
    word.split("").map((ch, i) => (
      <span
        key={i}
        className={`${cls} ${gradient ?? ""} inline-block will-change-transform`}
      >
        {ch === " " ? "\u00A0" : ch}
      </span>
    ));

  return (
    <div id="mm-scroll-root" ref={rootRef} className="relative w-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none fixed inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 78% 58% at 58% 42%, transparent 0%, rgba(4,3,8,0.5) 66%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[2] opacity-[0.035]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(167,139,250,0.6) 0px, rgba(167,139,250,0.6) 1px, transparent 1px, transparent 3px)" }} />
      <div className="pointer-events-none fixed inset-0 z-[3] opacity-[0.055] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div id="mm-cursor" className="pointer-events-none fixed left-0 top-0 z-[100] hidden h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-300 lg:block" />
      <div id="mm-cursor-ring" className="pointer-events-none fixed left-0 top-0 z-[100] hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-400/30 lg:block" />

      <SiteNav animateIn />

      <section id="mm-hero" className="relative z-10 flex h-screen items-center">
        <div id="mm-hero-stage" className="mm-hero-stage absolute inset-0 flex items-center">
          <div id="mm-hero-mol" className="pointer-events-none absolute right-[4vw] top-1/2 z-[6] hidden -translate-y-1/2 lg:block xl:right-[7vw]">
            <div id="mm-hero-mol-inner" className="pointer-events-auto relative">
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(139,92,246,0.18) 0%, rgba(34,211,238,0.06) 45%, transparent 70%)" }}
              />
              <MoleculeLogo size={440} interactive spin />
            </div>
          </div>

          <div id="mm-hero-copy" className="relative z-[7] w-full max-w-3xl px-7 sm:pl-24 sm:pr-12">
            <div id="mm-eyebrow" className="mb-5 inline-flex translate-y-5 items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" style={{ animation: "mmPulse 2.4s ease-in-out infinite" }} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">Now in early access</span>
            </div>

            <h1 className={`${anton.className} mb-7 uppercase leading-[0.94] tracking-[-0.01em] text-[#f4f0ff]`}>
              <span className="block text-[clamp(2.5rem,8vw,6.5rem)]">
                {splitChars("Your mind,", "mm-h1-char")}
              </span>
              <span className="block text-[clamp(2.5rem,8vw,6.5rem)]">
                {splitChars("in motion.", "mm-h1-char", GRAD)}
              </span>
            </h1>

            <p id="mm-sub" className="mb-8 max-w-[42ch] translate-y-5 text-[clamp(0.95rem,1.6vw,1.15rem)] leading-relaxed text-violet-200/55 opacity-0">
              Drop a PDF or paste your notes. MindMap AI builds a living knowledge graph, linked, traversable, and always alive.
            </p>

            <div id="mm-ctas" className="flex translate-y-5 flex-wrap items-center gap-3 opacity-0">
              <Link href="/register" className="mm-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 px-7 py-3.5 text-sm font-bold tracking-[-0.01em] text-sky-50" style={{ boxShadow: "0 0 45px rgba(109,40,217,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }}>
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                Get started free
                <svg width="14" height="14" viewBox="0 0 13 13" fill="none">
                  <path d="M2 6.5h9M7 2l4.5 4.5L7 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link href="/how-it-works" className="rounded-lg border border-violet-500/25 bg-violet-500/5 px-6 py-3.5 text-sm font-semibold text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100">
                How it works
              </Link>
            </div>

            <p className="mt-4 text-[11px] tracking-[0.05em] text-violet-400/40">No credit card · Free forever tier</p>
          </div>

          <div id="mm-marquee" className="pointer-events-none absolute bottom-0 left-0 right-0 z-[8] overflow-hidden border-y border-violet-500/10 bg-violet-950/10 py-2.5 opacity-0 backdrop-blur-sm">
            <div className="mm-marquee-track flex w-max gap-10 whitespace-nowrap">
              {Array.from({ length: 2 }).map((_, k) => (
                <span key={k} className="flex gap-10 text-[10px] font-semibold uppercase tracking-[0.28em] text-violet-300/35">
                  <span>Semantic Graph Engine</span><span>·</span>
                  <span>Grounded AI Tutor</span><span>·</span>
                  <span>Topological Recall</span><span>·</span>
                  <span>PDF → Knowledge in 12s</span><span>·</span>
                  <span>Zero Folders</span><span>·</span>
                </span>
              ))}
            </div>
          </div>

          <div id="mm-scroll" className="pointer-events-none absolute bottom-14 left-1/2 z-[9] -translate-x-1/2 opacity-0">
            <div className="flex h-9 w-5 items-start justify-center rounded-full border border-violet-400/30 p-1.5">
              <span id="mm-scroll-dot" className="h-1.5 w-1.5 rounded-full bg-violet-300/70" />
            </div>
          </div>
        </div>
      </section>

      {SECTIONS.map((s, i) => (
        <section key={i} id={`sec-${i}`} className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
          <span className="sec-num mb-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
            0{i + 1} — MindMap AI
          </span>
          <h2 className={`${anton.className} flex text-[clamp(4rem,16vw,13rem)] uppercase leading-[1] tracking-[-0.02em]`}>
            {splitChars(s.word, "sec-char", `bg-gradient-to-r ${s.tint} bg-clip-text text-transparent`)}
          </h2>
          <span className="sec-rule mt-5 h-px w-40 origin-center bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />
          <p className="sec-line mt-6 max-w-md text-[clamp(1rem,2vw,1.3rem)] leading-relaxed text-violet-100/70">
            {s.line}
          </p>
        </section>
      ))}

      <section id="about" className="relative z-10 h-screen overflow-hidden">
        <div className="pointer-events-none absolute left-7 top-1/2 z-20 hidden -translate-y-1/2 -rotate-90 sm:block">
          <span className={`${anton.className} text-[11px] uppercase tracking-[0.5em] text-violet-300/30`}>The Thesis</span>
        </div>

        <div className="about-track flex h-full w-max items-center will-change-transform">
          <div className="about-card flex h-full w-screen shrink-0 items-center justify-center px-10 sm:pl-32">
            <div className="max-w-xl">
              <span className="ap-reveal mb-5 block text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">Why we built it</span>
              <h2 className={`${anton.className} ap-reveal text-[clamp(2.6rem,7vw,5.5rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}>
                We didn&apos;t build<br />
                <span className={GRAD}>a note app.</span>
              </h2>
              <p className="ap-reveal mt-6 max-w-[46ch] text-[15px] leading-relaxed text-violet-200/55">
                We built the substrate underneath one. Scroll sideways →
              </p>
            </div>
          </div>

          {ABOUT_PANELS.map((p, i) => (
            <article
              key={i}
              className="about-panel relative flex h-full w-[86vw] shrink-0 items-center border-l border-violet-500/10 px-10 sm:w-[62vw] sm:px-20"
            >
              <span className={`${anton.className} ap-index pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 select-none text-[26vw] leading-none text-violet-300 opacity-[0.07]`}>
                {i + 1}
              </span>

              <div className="relative max-w-lg">
                <span className="ap-reveal mb-5 inline-block rounded-full border border-violet-500/25 bg-violet-500/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300/70 backdrop-blur-sm">
                  {p.kicker}
                </span>

                <h3 className={`${anton.className} ap-reveal whitespace-pre-line text-[clamp(2.2rem,4.4vw,3.8rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}>
                  {p.title}
                </h3>

                <span className="ap-reveal mt-5 block h-px w-24 bg-gradient-to-r from-violet-400/70 to-transparent" />

                <p className="ap-reveal mt-5 text-[15px] leading-[1.75] text-violet-200/55">
                  {p.body}
                </p>

                <div className="ap-reveal mt-8 flex items-baseline gap-3">
                  <span className={`${anton.className} bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-4xl leading-none text-transparent`}>
                    {p.stat}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-400/50">
                    {p.statLabel}
                  </span>
                </div>
              </div>
            </article>
          ))}

          <div className="about-card flex h-full w-screen shrink-0 items-center justify-center border-l border-violet-500/10 px-10">
            <div className="max-w-lg text-center">
              <p className="ap-reveal text-[clamp(1.4rem,2.6vw,2.1rem)] leading-[1.4] text-violet-100/75">
                Every great idea you&apos;ve ever had was a <span className="text-cyan-300">connection</span>, not a <span className="text-violet-400">file</span>.
              </p>
              <Link
                href="/features"
                className="ap-reveal mt-8 inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/5 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
              >
                Explore the features →
              </Link>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-10 left-10 right-10 z-20 h-px bg-violet-500/15">
          <span id="about-rail-fill" className="block h-full origin-left scale-x-0 bg-gradient-to-r from-violet-400 to-cyan-300" />
        </div>
      </section>

      <section id="cta" className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
        <h2 id="cta-word" className={`${anton.className} flex flex-col items-center text-[clamp(3rem,11vw,9rem)] uppercase leading-[1] tracking-[-0.02em]`}>
          <span className="flex">{splitChars("Start", "sec-char", GRAD)}</span>
          <span className="flex">{splitChars("mapping.", "sec-char", GRAD)}</span>
        </h2>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/register" className="mm-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 px-9 py-4 text-base font-bold text-sky-50" style={{ boxShadow: "0 0 55px rgba(109,40,217,0.5), inset 0 1px 0 rgba(255,255,255,0.12)" }}>
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            Get started free
            <svg width="16" height="16" viewBox="0 0 13 13" fill="none">
              <path d="M2 6.5h9M7 2l4.5 4.5L7 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>

          <Link href="/features" className="rounded-lg border border-violet-500/25 bg-violet-500/5 px-7 py-4 text-base font-semibold text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100">
            See the features
          </Link>
        </div>

        <p className="mt-16 text-[11px] tracking-[0.2em] text-violet-400/30">© 2026 MINDMAP AI</p>
      </section>

      <style>{`
        .mm-hero-stage { visibility: hidden; }
        @keyframes mmPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(167,139,250,0.7); }
          50%     { box-shadow: 0 0 0 6px rgba(167,139,250,0); }
        }
        @media (min-width: 1024px) { body { cursor: none; } }
      `}</style>
    </div>
  );
}