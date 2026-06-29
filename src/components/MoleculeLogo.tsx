"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Props {
  size?: number;
  spin?: boolean;
  interactive?: boolean;
  className?: string;
}

export default function MoleculeLogo({
  size = 64,
  spin = true,
  interactive = false,
  className = "",
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    mount.appendChild(renderer.domElement);

    const root = new THREE.Group();
    scene.add(root);

    const key = new THREE.PointLight(0xffffff, 2.2, 50);
    key.position.set(5, 6, 8);
    scene.add(key);
    const fill = new THREE.PointLight(0xa78bfa, 1.4, 50);
    fill.position.set(-6, -4, 4);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x6b5fae, 0.5));

    const VIOLET = 0x8b3df0;
    const CYAN = 0x1fc8e0;

    function sphere(radius: number, colorHex: number, pos: THREE.Vector3) {
      const geo = new THREE.SphereGeometry(radius, 32, 32);
      const mat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.5,
        roughness: 0.15,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      root.add(mesh);
      return mesh;
    }

    const core = new THREE.Vector3(0, 0, 0);
    const satellites = [
      { pos: new THREE.Vector3(-3, 2.6, 0.4), color: CYAN },
      { pos: new THREE.Vector3(3, 2.6, -0.4), color: VIOLET },
      { pos: new THREE.Vector3(-3, -2.6, -0.4), color: VIOLET },
      { pos: new THREE.Vector3(3, -2.6, 0.4), color: CYAN },
    ];

    satellites.forEach((s) => {
      const dir = new THREE.Vector3().subVectors(s.pos, core);
      const len = dir.length();
      const bond = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, len, 12),
        new THREE.MeshPhysicalMaterial({
          color: s.color, emissive: s.color, emissiveIntensity: 0.3,
          roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.85,
        })
      );
      bond.position.copy(core.clone().add(s.pos).multiplyScalar(0.5));
      bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      root.add(bond);
    });

    sphere(1.9, VIOLET, core);
    satellites.forEach((s) => sphere(1.0, s.color, s.pos));

    root.rotation.x = -0.15;

    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMove = (e: MouseEvent) => {
      const r = mount.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    if (interactive) window.addEventListener("mousemove", onMove);

    let visible = true;
    const io = new IntersectionObserver(
      ([entry]) => { visible = entry.isIntersecting; },
      { threshold: 0 }
    );
    io.observe(mount);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!visible) return;
      const t = clock.getElapsedTime();

      if (interactive) {
        tx += (mx * 0.4 - tx) * 0.06;
        ty += (my * 0.4 - ty) * 0.06;
        root.rotation.y = tx + (spin && !reduceMotion ? t * 0.4 : 0);
        root.rotation.x = -0.15 + ty;
      } else if (spin && !reduceMotion) {
        root.rotation.y = t * 0.5;
        root.rotation.x = -0.15 + Math.sin(t * 0.4) * 0.08;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      if (interactive) window.removeEventListener("mousemove", onMove);
      renderer.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [size, spin, interactive]);

  return <div ref={mountRef} className={className} style={{ width: size, height: size }} />;
}