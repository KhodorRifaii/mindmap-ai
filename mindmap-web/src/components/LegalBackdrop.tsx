"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

export default function LegalBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current || !canvasRef.current) return;
    booted.current = true;

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x050409, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.03);

    const camera = new THREE.PerspectiveCamera(55, W() / H(), 0.1, 400);
    camera.position.set(0, 0, 22);

    const rig = new THREE.Group();
    scene.add(rig);

    let s = 1337;
    const rand = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };

    const N = 90;
    const pos: THREE.Vector3[] = [];
    const phase: number[] = [];

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 8 + Math.pow(rand(), 0.7) * 12;
      pos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 0.85,
        r * Math.cos(phi),
      ));
      phase.push(rand() * Math.PI * 2);
    }

    const nodeGeo = new THREE.IcosahedronGeometry(0.09, 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6, transparent: true, opacity: 0.5,
    });
    const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, N);
    nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rig.add(nodes);
    const dummy = new THREE.Object3D();

    const edgePts: number[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (pos[i].distanceTo(pos[j]) < 5.2) {
          edgePts.push(...pos[i].toArray(), ...pos[j].toArray());
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePts, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x6d28d9, transparent: true, opacity: 0.1,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    rig.add(new THREE.LineSegments(edgeGeo, edgeMat));

    const DUST = 600;
    const dustPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = (rand() - 0.5) * 70;
      dustPos[i * 3 + 1] = (rand() - 0.5) * 70;
      dustPos[i * 3 + 2] = (rand() - 0.5) * 70;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xa78bfa, size: 0.05, transparent: true, opacity: 0.22,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    }));
    scene.add(dust);

    let scrollP = 0;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollP = max > 0 ? window.scrollY / max : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMouse = (e: MouseEvent) => {
      mx = (e.clientX / W() - 0.5) * 2;
      my = (e.clientY / H() - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse, { passive: true });

    const clock = new THREE.Clock();
    let raf = 0;
    let auto = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      tx += (mx * 1.1 - tx) * 0.03;
      ty += (-my * 0.6 - ty) * 0.03;
      camera.position.set(tx, ty, 22 - scrollP * 6);
      camera.lookAt(0, 0, 0);

      auto += 0.0007;
      rig.rotation.y = auto + scrollP * Math.PI * 0.4;
      rig.rotation.x = Math.sin(auto * 0.5) * 0.08;

      for (let i = 0; i < N; i++) {
        const ph = phase[i];
        const p = pos[i];
        dummy.position.set(
          p.x + Math.sin(t * 0.2 + ph) * 0.1,
          p.y + Math.cos(t * 0.17 + ph) * 0.1,
          p.z,
        );
        dummy.scale.setScalar(0.8 + 0.2 * Math.sin(t * 0.7 + ph));
        dummy.updateMatrix();
        nodes.setMatrixAt(i, dummy.matrix);
      }
      nodes.instanceMatrix.needsUpdate = true;

      nodeMat.opacity = 0.34 + 0.14 * Math.sin(t * 0.4);
      dust.rotation.y = t * 0.005;

      renderer.render(scene, camera);
    };

    if (!reduced) tick();
    else renderer.render(scene, camera);

    const onResize = () => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    const ctx = gsap.context(() => {
      gsap.to(edgeMat, {
        opacity: 0.2, duration: 4, yoyo: true, repeat: -1, ease: "sine.inOut",
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      ctx.revert();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[];
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      booted.current = false;
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full" />;
}