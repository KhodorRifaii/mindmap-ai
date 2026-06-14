"use client";

import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { useMapStore } from "@/store/mapStore";
import { useMapScene } from "./MapScene";
import type { MapNode, MapEdge } from "@/types/map";

const NODE_COLORS = [
  0x7c3aed, 0x2563eb, 0x059669, 0xd97706,
  0xdc2626, 0x7c3aed, 0x0891b2, 0xdb2777,
];

export default function MapCanvas() {
  const containerRef  = useRef<HTMLDivElement>(null);
  const meshMapRef    = useRef<Map<string, THREE.Mesh>>(new Map());
  const edgeLinesRef  = useRef<THREE.Line[]>([]);
  const raycasterRef  = useRef(new THREE.Raycaster());
  const mouseRef      = useRef(new THREE.Vector2());
  const isDraggingRef = useRef(false);
  const prevMouseRef  = useRef({ x: 0, y: 0 });

  const { nodes, edges, selectedNode, selectNode, updateNode } = useMapStore();
  const { sceneRef, cameraRef, rendererRef } = useMapScene(containerRef as React.RefObject<HTMLDivElement>);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    meshMapRef.current.forEach((mesh) => scene.remove(mesh));
    meshMapRef.current.clear();

    edgeLinesRef.current.forEach((line) => scene.remove(line));
    edgeLinesRef.current = [];

    nodes.forEach((node, i) => {
      const geo   = new THREE.SphereGeometry(1.2, 32, 32);
      const color = NODE_COLORS[i % NODE_COLORS.length];
      const mat   = new THREE.MeshStandardMaterial({
        color,
        emissive:          color,
        emissiveIntensity: 0.3,
        metalness:         0.2,
        roughness:         0.4,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(node.positionX, node.positionY, node.positionZ);
      mesh.userData = { nodeId: node.id, label: node.label };

      mesh.scale.set(0, 0, 0);
      gsap.to(mesh.scale, {
        x: 1, y: 1, z: 1,
        duration: 0.6,
        delay:    i * 0.05,
        ease:     "back.out(1.7)",
      });

      scene.add(mesh);
      meshMapRef.current.set(node.id, mesh);
    });

    edges.forEach((edge) => {
      const sourceMesh = meshMapRef.current.get(edge.sourceNodeId);
      const targetMesh = meshMapRef.current.get(edge.targetNodeId);
      if (!sourceMesh || !targetMesh) return;

      const points = [sourceMesh.position, targetMesh.position];
      const geo    = new THREE.BufferGeometry().setFromPoints(points);
      const mat    = new THREE.LineBasicMaterial({
        color:       0x4f46e5,
        transparent: true,
        opacity:     0.5,
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      edgeLinesRef.current.push(line);
    });
  }, [nodes, edges]);

  useEffect(() => {
    meshMapRef.current.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (selectedNode?.id === id) {
        gsap.to(mat, { emissiveIntensity: 1.2, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.3, ease: "back.out(2)" });
      } else {
        gsap.to(mat, { emissiveIntensity: 0.3, duration: 0.3 });
        gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
      }
    });
  }, [selectedNode]);

  const flyToNode = useCallback((node: MapNode) => {
    const camera = cameraRef.current;
    if (!camera) return;
    gsap.to(camera.position, {
      x: node.positionX,
      y: node.positionY,
      z: node.positionZ + 8,
      duration: 1.2,
      ease: "power3.inOut",
      onUpdate: () => camera.lookAt(node.positionX, node.positionY, node.positionZ),
    });
  }, []);

  const handleClick = useCallback((e: MouseEvent) => {
    const container = containerRef.current;
    const camera    = cameraRef.current;
    const scene     = sceneRef.current;
    if (!container || !camera || !scene) return;

    const rect = container.getBoundingClientRect();
    mouseRef.current.x =  ((e.clientX - rect.left)  / rect.width)  * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top)   / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, camera);
    const meshes    = Array.from(meshMapRef.current.values());
    const intersects = raycasterRef.current.intersectObjects(meshes);

    if (intersects.length > 0) {
      const hit    = intersects[0].object as THREE.Mesh;
      const nodeId = hit.userData.nodeId as string;
      const node   = nodes.find((n) => n.id === nodeId) ?? null;
      selectNode(node);
      if (node) flyToNode(node);
    } else {
      selectNode(null);
    }
  }, [nodes, selectNode, flyToNode]);

  const handleMouseDown = (e: MouseEvent) => {
    isDraggingRef.current = true;
    prevMouseRef.current  = { x: e.clientX, y: e.clientY };
  };
  const handleMouseUp   = () => { isDraggingRef.current = false; };
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingRef.current) return;
    const scene = sceneRef.current;
    if (!scene) return;
    const dx = (e.clientX - prevMouseRef.current.x) * 0.005;
    const dy = (e.clientY - prevMouseRef.current.y) * 0.005;
    scene.rotation.y += dx;
    scene.rotation.x += dy;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleWheel = useCallback((e: WheelEvent) => {
    const camera = cameraRef.current;
    if (!camera) return;
    camera.position.z = Math.max(5, Math.min(80, camera.position.z + e.deltaY * 0.05));
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("click",     handleClick);
    el.addEventListener("mousedown", handleMouseDown);
    el.addEventListener("mouseup",   handleMouseUp);
    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("wheel",     handleWheel, { passive: true });
    return () => {
      el.removeEventListener("click",     handleClick);
      el.removeEventListener("mousedown", handleMouseDown);
      el.removeEventListener("mouseup",   handleMouseUp);
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("wheel",     handleWheel);
    };
  }, [handleClick, handleMouseMove, handleWheel]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      style={{ background: "radial-gradient(ellipse at center, #0f0f1a 0%, #0a0a0f 100%)" }}
    />
  );
}