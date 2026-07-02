"use client";

import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { useMapStore } from "@/store/mapStore";
import { useMapScene } from "./MapScene";
import type { MapNode } from "@/types/map";

const NODE_COLORS = [
  0x8b5cf6, 0x22d3ee, 0x34d399, 0xfbbf24,
  0xf87171, 0xa78bfa, 0x38bdf8, 0xf472b6,
];

function makeLabelSprite(text: string): THREE.Sprite {
  const padding = 24;
  const fontSize = 48;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `600 ${fontSize}px Inter, Arial, sans-serif`;

  const maxWidth = 460;
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === 2) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < 2) lines.push(line);
  if (lines.length === 2 && ctx.measureText(lines[1]).width > maxWidth) {
    while (ctx.measureText(lines[1] + "…").width > maxWidth && lines[1].length > 1) {
      lines[1] = lines[1].slice(0, -1);
    }
    lines[1] += "…";
  }

  const textW = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)));
  const lineHeight = fontSize * 1.25;
  canvas.width = textW + padding * 2;
  canvas.height = lineHeight * lines.length + padding * 2;

  ctx.font = `600 ${fontSize}px Inter, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const r = 18;
  ctx.fillStyle = "rgba(6,4,14,0.78)";
  ctx.beginPath();
  ctx.roundRect(0, 0, canvas.width, canvas.height, r);
  ctx.fill();
  ctx.strokeStyle = "rgba(139,92,246,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#f0ebff";
  lines.forEach((l, i) => {
    const y = padding + lineHeight * (i + 0.5);
    ctx.fillText(l, canvas.width / 2, y);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);

  const worldHeight = 1.6;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(worldHeight * aspect, worldHeight, 1);
  sprite.renderOrder = 999;
  return sprite;
}

export default function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const labelMapRef = useRef<Map<string, THREE.Sprite>>(new Map());
  const edgeLinesRef = useRef<THREE.Line[]>([]);
  const glowMapRef = useRef<Map<string, THREE.Sprite>>(new Map());
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const isDraggingRef = useRef(false);
  const movedRef = useRef(false);
  const downPosRef = useRef({ x: 0, y: 0 });
  const prevMouseRef = useRef({ x: 0, y: 0 });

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
    const scene = sceneRef.current;
    if (!scene) return;

    meshMapRef.current.forEach((m) => scene.remove(m));
    meshMapRef.current.clear();
    labelMapRef.current.forEach((s) => scene.remove(s));
    labelMapRef.current.clear();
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
          map: glowTex.current, color, transparent: true, opacity: 0.5,
          depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        glow.scale.set(5, 5, 1);
        glow.position.copy(mesh.position);
        scene.add(glow);
        glowMapRef.current.set(node.id, glow);
      }

      const sprite = makeLabelSprite(node.label || "Untitled");
      sprite.position.set(node.positionX, node.positionY - 2.1, node.positionZ);
      (sprite.material as THREE.SpriteMaterial).opacity = 0;
      gsap.to(sprite.material, { opacity: 1, duration: 0.5, delay: i * 0.05 + 0.3 });
      scene.add(sprite);
      labelMapRef.current.set(node.id, sprite);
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
  }, [nodes, edges, sceneRef]);

  useEffect(() => {
    meshMapRef.current.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      const sprite = labelMapRef.current.get(id);
      const glow = glowMapRef.current.get(id);
      if (selectedNode?.id === id) {
        gsap.to(mat, { emissiveIntensity: 1.1, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.3, ease: "back.out(2)" });
        if (glow) gsap.to(glow.scale, { x: 8, y: 8, duration: 0.3 });
        if (sprite) gsap.to(sprite.scale, { x: sprite.scale.x * 1.15, y: sprite.scale.y * 1.15, duration: 0.3 });
      } else {
        gsap.to(mat, { emissiveIntensity: 0.35, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
        if (glow) gsap.to(glow.scale, { x: 5, y: 5, duration: 0.3 });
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
      className="w-full h-full cursor-grab active:cursor-grabbing"
      style={{ background: "radial-gradient(ellipse at center, #0a0714 0%, #040308 100%)" }}
    />
  );
}