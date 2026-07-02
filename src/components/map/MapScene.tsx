"use client";

import { useRef, useEffect } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

interface Props {
  onSceneReady: (scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer) => void;
  containerRef: React.RefObject<HTMLDivElement>;
}

export function useMapScene(containerRef: React.RefObject<HTMLDivElement>) {
  const sceneRef    = useRef<THREE.Scene | null>(null);
  const cameraRef   = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameRef    = useRef<number>(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const BG = 0x040308;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    scene.fog = new THREE.FogExp2(BG, 0.028);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 30);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambient = new THREE.AmbientLight(0x6b5fae, 0.45);
    scene.add(ambient);

    const point1 = new THREE.PointLight(0xa78bfa, 2.4, 90);
    point1.position.set(20, 20, 20);
    scene.add(point1);

    const point2 = new THREE.PointLight(0x22d3ee, 1.8, 90);
    point2.position.set(-20, -10, -20);
    scene.add(point2);

    const rim = new THREE.PointLight(0x7c3aed, 1.2, 120);
    rim.position.set(0, 30, -30);
    scene.add(rim);

    const starGeo = new THREE.BufferGeometry();
    const starCount = 900;
    const positions = new Float32Array(starCount * 3);
    const phases = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 320;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 320;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 320;
      phases[i] = Math.random() * Math.PI * 2;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const dustGeo = new THREE.BufferGeometry();
    const dustCount = 220;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i++) dustPos[i] = (Math.random() - 0.5) * 120;
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.35, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    gsap.from(camera.position, {
      z: 80, duration: 2, ease: "power3.out",
      onUpdate: () => camera.lookAt(0, 0, 0),
    });
    gsap.from(renderer, { toneMappingExposure: 0, duration: 1.6, ease: "power2.out" });

    const onResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const startTime = performance.now();
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) / 1000;
      scene.rotation.y += 0.0004;
      stars.rotation.y = t * 0.006;
      dust.rotation.y = -t * 0.01;
      dust.rotation.x = Math.sin(t * 0.1) * 0.05;
      starMat.opacity = 0.45 + 0.12 * Math.sin(t * 0.8);
      point1.intensity = 2.4 + Math.sin(t * 0.6) * 0.3;
      point2.intensity = 1.8 + Math.cos(t * 0.5) * 0.25;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      starGeo.dispose();
      starMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return { sceneRef, cameraRef, rendererRef };
}