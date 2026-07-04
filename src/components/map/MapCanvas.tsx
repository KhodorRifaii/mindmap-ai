"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { useMapStore } from "@/store/mapStore";
import { useMapScene } from "./MapScene";
import type { MapNode } from "@/types/map";

const NODE_COLORS = [
  0x8b5cf6, 0x22d3ee, 0x34d399, 0xfbbf24,
  0xf87171, 0xa78bfa, 0x38bdf8, 0xf472b6,
];

interface LabelPos { id: string; label: string; x: number; y: number; dist: number; opacity: number; visible: boolean; }

export default function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const glowMapRef = useRef<Map<string, THREE.Sprite>>(new Map());
  const edgeLinesRef = useRef<THREE.Line[]>([]);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const isDraggingRef = useRef(false);
  const movedRef = useRef(false);
  const downPosRef = useRef({ x: 0, y: 0 });
  const prevMouseRef = useRef({ x: 0, y: 0 });
  const labelRafRef = useRef(0);

  const [labelPositions, setLabelPositions] = useState<LabelPos[]>([]);

  const { nodes, edges, selectedNode, selectNode, registerControls } = useMapStore();
  const { sceneRef, cameraRef, rendererRef } = useMapScene(containerRef as React.RefObject<HTMLDivElement>);

  const glowTex = useRef<THREE.CanvasTexture | null>(null);
  if (!glowTex.current && typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.25, "rgba(167,139,250,0.5)");
    grad.addColorStop(1, "rgba(34,211,238,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    glowTex.current = new THREE.CanvasTexture(c);
  }

  useEffect(() => {
    let cancelled = false;

    const build = () => {
      const scene = sceneRef.current;
      if (!scene) {
        if (!cancelled) requestAnimationFrame(build);
        return;
      }

      meshMapRef.current.forEach((m) => scene.remove(m));
      meshMapRef.current.clear();
      glowMapRef.current.forEach((s) => scene.remove(s));
      glowMapRef.current.clear();
      edgeLinesRef.current.forEach((l) => scene.remove(l));
      edgeLinesRef.current = [];

      nodes.forEach((node, i) => {
        const color = node.color ? new THREE.Color(node.color).getHex() : NODE_COLORS[i % NODE_COLORS.length];
        const geo = new THREE.SphereGeometry(1.2, 48, 48);
        const mat = new THREE.MeshPhysicalMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          roughness: 0.18,
          metalness: 0.1,
          clearcoat: 1,
          clearcoatRoughness: 0.15,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(node.positionX, node.positionY, node.positionZ);
        mesh.userData = { nodeId: node.id, label: node.label };
        mesh.scale.set(0, 0, 0);
        gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.6, delay: i * 0.05, ease: "back.out(1.7)" });
        scene.add(mesh);
        meshMapRef.current.set(node.id, mesh);

        if (glowTex.current) {
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTex.current, color, transparent: true, opacity: 0.35,
            depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
          }));
          glow.scale.set(4, 4, 1);
          glow.position.copy(mesh.position);
          scene.add(glow);
          glowMapRef.current.set(node.id, glow);
        }
      });

      edges.forEach((edge) => {
        const s = meshMapRef.current.get(edge.sourceNodeId);
        const t = meshMapRef.current.get(edge.targetNodeId);
        if (!s || !t) return;
        const geo = new THREE.BufferGeometry().setFromPoints([s.position, t.position]);
        const mat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.35 });
        const line = new THREE.Line(geo, mat);
        scene.add(line);
        edgeLinesRef.current.push(line);
      });
    };

    build();
    return () => { cancelled = true; };
  }, [nodes, edges, sceneRef]);

  useEffect(() => {
    const project = () => {
      labelRafRef.current = requestAnimationFrame(project);
      const camera = cameraRef.current;
      const scene = sceneRef.current;
      const container = containerRef.current;
      if (!camera || !scene || !container) return;

      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const camPos = camera.position;

      const next: LabelPos[] = [];
      meshMapRef.current.forEach((mesh, id) => {
        const world = new THREE.Vector3();
        mesh.getWorldPosition(world);
        const projected = world.clone().project(camera);
        const behind = projected.z > 1;
        const x = (projected.x * 0.5 + 0.5) * w;
        const y = (-projected.y * 0.5 + 0.5) * h + 34;
        const dist = camPos.distanceTo(world);
        const node = nodes.find((n) => n.id === id);
        const fade = Math.max(0, Math.min(1, 1 - (dist - 20) / 45));
        next.push({
          id,
          label: node?.label ?? mesh.userData.label ?? "",
          x, y,
          dist,
          opacity: fade,
          visible: !behind && dist < 65 && x > -50 && x < w + 50 && y > -20 && y < h + 20,
        });
      });
      next.sort((a, b) => b.dist - a.dist);
      setLabelPositions(next);
    };
    project();
    return () => cancelAnimationFrame(labelRafRef.current);
  }, [nodes, cameraRef, sceneRef]);

  useEffect(() => {
    meshMapRef.current.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      const glow = glowMapRef.current.get(id);
      if (selectedNode?.id === id) {
        gsap.to(mat, { emissiveIntensity: 1.1, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.3, ease: "back.out(2)" });
        if (glow) gsap.to(glow.scale, { x: 6.5, y: 6.5, duration: 0.3 });
      } else {
        gsap.to(mat, { emissiveIntensity: 0.35, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
        if (glow) gsap.to(glow.scale, { x: 4, y: 4, duration: 0.3 });
      }
    });
  }, [selectedNode]);

  const flyToNode = useCallback((node: MapNode) => {
    const camera = cameraRef.current;
    if (!camera) return;
    gsap.to(camera.position, {
      x: node.positionX, y: node.positionY, z: node.positionZ + 8,
      duration: 1.2, ease: "power3.inOut",
      onUpdate: () => camera.lookAt(node.positionX, node.positionY, node.positionZ),
    });
  }, [cameraRef]);

  useEffect(() => {
    const clampZ = (z: number) => Math.max(5, Math.min(80, z));
    registerControls?.({
      zoomIn: () => { const c = cameraRef.current; if (c) gsap.to(c.position, { z: clampZ(c.position.z - 6), duration: 0.4 }); },
      zoomOut: () => { const c = cameraRef.current; if (c) gsap.to(c.position, { z: clampZ(c.position.z + 6), duration: 0.4 }); },
      resetView: () => {
        const c = cameraRef.current; const s = sceneRef.current;
        if (!c || !s) return;
        gsap.to(s.rotation, { x: 0, y: 0, duration: 0.6, ease: "power3.inOut" });
        gsap.to(c.position, { x: 0, y: 0, z: 30, duration: 0.8, ease: "power3.inOut", onUpdate: () => c.lookAt(0, 0, 0) });
      },
    });
  }, [registerControls, cameraRef, sceneRef]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    isDraggingRef.current = true;
    movedRef.current = false;
    downPosRef.current = { x: e.clientX, y: e.clientY };
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingRef.current) return;
    const scene = sceneRef.current;
    if (!scene) return;
    const dist = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    if (dist > 5) movedRef.current = true;
    const dx = (e.clientX - prevMouseRef.current.x) * 0.005;
    const dy = (e.clientY - prevMouseRef.current.y) * 0.005;
    scene.rotation.y += dx;
    scene.rotation.x += dy;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  }, [sceneRef]);

  const handleMouseUp = useCallback((e: MouseEvent) => {
    isDraggingRef.current = false;
    if (movedRef.current) return;
    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return;
    const rect = container.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycasterRef.current.setFromCamera(mouseRef.current, camera);
    const meshes = Array.from(meshMapRef.current.values());
    const hits = raycasterRef.current.intersectObjects(meshes);
    if (hits.length > 0) {
      const hit = hits[0].object as THREE.Mesh;
      const nodeId = hit.userData.nodeId as string;
      const node = nodes.find((n) => n.id === nodeId) ?? null;
      selectNode(node);
      if (node) flyToNode(node);
    } else {
      selectNode(null);
    }
  }, [nodes, selectNode, flyToNode, cameraRef]);

  const handleWheel = useCallback((e: WheelEvent) => {
    const camera = cameraRef.current;
    if (!camera) return;
    camera.position.z = Math.max(5, Math.min(80, camera.position.z + e.deltaY * 0.05));
  }, [cameraRef]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("mousedown", handleMouseDown);
    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("mouseup", handleMouseUp);
    el.addEventListener("wheel", handleWheel, { passive: true });
    return () => {
      el.removeEventListener("mousedown", handleMouseDown);
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseup", handleMouseUp);
      el.removeEventListener("wheel", handleWheel);
    };
  }, [handleMouseDown, handleMouseMove, handleMouseUp, handleWheel]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full cursor-grab active:cursor-grabbing overflow-hidden"
      style={{ background: "radial-gradient(ellipse at center, #0a0714 0%, #040308 100%)" }}
    >
      <div className="pointer-events-none absolute inset-0 z-10">
        {labelPositions.map((lp) =>
          lp.visible ? (
            <div
              key={lp.id}
              style={{
                position: "absolute",
                left: lp.x,
                top: lp.y,
                transform: "translate(-50%, 0)",
                padding: "3px 10px",
                borderRadius: 8,
                background: selectedNode?.id === lp.id ? "rgba(20,10,40,0.95)" : "rgba(6,4,14,0.78)",
                border: `1px solid ${selectedNode?.id === lp.id ? "rgba(167,139,250,0.6)" : "rgba(139,92,246,0.35)"}`,
                color: "#f0ebff",
                fontSize: selectedNode?.id === lp.id ? 14 : 12,
                fontWeight: 600,
                whiteSpace: "nowrap",
                maxWidth: 180,
                overflow: "hidden",
                textOverflow: "ellipsis",
                boxShadow: selectedNode?.id === lp.id ? "0 4px 16px -4px rgba(124,58,237,0.6)" : "none",
                fontFamily: "Inter, system-ui, -apple-system, Arial, sans-serif",
                opacity: selectedNode?.id === lp.id ? 1 : lp.opacity,
                zIndex: selectedNode?.id === lp.id ? 50 : Math.round(lp.opacity * 30),
              }}
            >
              {lp.label}
            </div>
          ) : null
        )}
      </div>
    </div>
  );
}