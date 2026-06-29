"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { gsap } from "gsap";

const VIOLET = 0xa78bfa;
const CYAN = 0x22d3ee;

export default function NotFound() {
  const mountRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLHeadingElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.z = 60;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const NODE_COUNT = 34;
    const clusterNodes: THREE.Vector3[] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      const r = 14 + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      clusterNodes.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      ));
    }

    const lostNode = new THREE.Vector3(38, 16, -6);

    const group = new THREE.Group();
    scene.add(group);

    const nodeGeo = new THREE.SphereGeometry(0.55, 16, 16);
    const violetMat = new THREE.MeshBasicMaterial({ color: VIOLET });
    const cyanMat = new THREE.MeshBasicMaterial({ color: CYAN });

    const nodeMeshes: THREE.Mesh[] = [];
    clusterNodes.forEach((pos, i) => {
      const mesh = new THREE.Mesh(nodeGeo, i % 3 === 0 ? cyanMat : violetMat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(0);
      group.add(mesh);
      nodeMeshes.push(mesh);
    });

    const lostMat = new THREE.MeshBasicMaterial({ color: CYAN });
    const lostMesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 20), lostMat);
    lostMesh.position.copy(lostNode);
    lostMesh.scale.setScalar(0);
    group.add(lostMesh);

    const glowGeo = new THREE.SphereGeometry(1.8, 20, 20);
    const glowMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.15 });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    lostMesh.add(glow);

    const edgePositions: number[] = [];
    for (let i = 0; i < clusterNodes.length; i++) {
      for (let j = i + 1; j < clusterNodes.length; j++) {
        if (clusterNodes[i].distanceTo(clusterNodes[j]) < 11 && Math.random() > 0.55) {
          edgePositions.push(
            clusterNodes[i].x, clusterNodes[i].y, clusterNodes[i].z,
            clusterNodes[j].x, clusterNodes[j].y, clusterNodes[j].z
          );
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePositions, 3));
    const edgeMat = new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0 });
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    group.add(edges);

    const nearest = clusterNodes
      .map((p, idx) => ({ idx, d: p.distanceTo(lostNode) }))
      .sort((a, b) => a.d - b.d)[0];
    const severedGeo = new THREE.BufferGeometry();
    severedGeo.setAttribute("position", new THREE.Float32BufferAttribute([
      clusterNodes[nearest.idx].x, clusterNodes[nearest.idx].y, clusterNodes[nearest.idx].z,
      lostNode.x, lostNode.y, lostNode.z,
    ], 3));
    const severedMat = new THREE.LineDashedMaterial({
      color: CYAN, transparent: true, opacity: 0.4, dashSize: 1.2, gapSize: 1.2,
    });
    const severed = new THREE.Line(severedGeo, severedMat);
    severed.computeLineDistances();
    group.add(severed);

    const starGeo = new THREE.BufferGeometry();
    const starCount = 400;
    const starPos: number[] = [];
    for (let i = 0; i < starCount; i++) {
      starPos.push(
        (Math.random() - 0.5) * 240,
        (Math.random() - 0.5) * 240,
        (Math.random() - 0.5) * 240
      );
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x6b5fae, size: 0.5, transparent: true, opacity: 0.5 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    if (reduceMotion) {
      nodeMeshes.forEach((m) => m.scale.setScalar(1));
      lostMesh.scale.setScalar(1);
      edgeMat.opacity = 0.25;
      gsap.set([codeRef.current, copyRef.current], { opacity: 1, y: 0 });
    } else {
      const tl = gsap.timeline({ delay: 0.2 });
      nodeMeshes.forEach((m, i) => {
        tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: "back.out(2)" }, 0.012 * i);
      });
      tl.to(edgeMat, { opacity: 0.22, duration: 0.8, ease: "power2.out" }, 0.3);
      tl.to(lostMesh.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: "back.out(1.6)" }, 0.5);
      tl.fromTo(codeRef.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.6);
      tl.fromTo(copyRef.current, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.8);

      gsap.to(lostMesh.position, {
        x: 46, y: 20, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1,
      });
      gsap.to(glowMat, { opacity: 0.35, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    }

    let raf = 0;
    const pointer = { x: 0, y: 0 };
    const onMove = (e: MouseEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove);

    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reduceMotion) {
        group.rotation.y = t * 0.12 + pointer.x * 0.3;
        group.rotation.x = Math.sin(t * 0.2) * 0.08 + pointer.y * 0.2;
        stars.rotation.y = t * 0.02;
        severedMat.dashOffset = -t * 0.6;
      }
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
      gsap.killTweensOf("*");
      renderer.dispose();
      nodeGeo.dispose();
      glowGeo.dispose();
      edgeGeo.dispose();
      severedGeo.dispose();
      starGeo.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#0d0a1f_0%,#050410_60%,#030208_100%)]">
      <div ref={mountRef} className="absolute inset-0 z-0" />

      <div className="pointer-events-none relative z-10 px-6 text-center">
        <h1
          ref={codeRef}
          className="m-0 bg-gradient-to-r from-violet-300 via-violet-400 to-cyan-400 bg-clip-text text-[clamp(96px,22vw,220px)] font-extrabold leading-none tracking-[-0.04em] text-transparent opacity-0 [text-shadow:0_0_80px_rgba(124,58,237,0.4)]"
        >
          404
        </h1>

        <div ref={copyRef} className="mt-2 opacity-0">
          <p className="m-0 text-[clamp(16px,2.4vw,20px)] font-semibold tracking-[-0.01em] text-[#f0ebff]">
            This node drifted off the map
          </p>
          <p className="mx-auto mt-2.5 max-w-[380px] text-sm leading-relaxed text-violet-300/55">
            The page you're looking for isn't connected to anything we can find. Let's get you back to familiar ground.
          </p>

          <Link
            href="/dashboard"
            className="pointer-events-auto mt-7 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-400 to-cyan-400 px-6 py-3 text-sm font-bold text-[#0a0118] shadow-[0_8px_30px_-6px_rgba(124,58,237,0.6)] transition-transform hover:scale-105 active:scale-100"
          >
            Back to dashboard
          </Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-10 text-center text-xs font-semibold tracking-[0.18em] text-violet-400/35">
        MINDMAP AI
      </div>
    </main>
  );
}