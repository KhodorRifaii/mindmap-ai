"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import {
  paperCurveY,
  type PaperGraph,
  type PaperNode,
} from "./graphAdapter";
import { renderPaperSheetCanvas } from "./paperTexture";

export type StageScrollState = {
  /** 0 = Hero, 1 = Capture, 2 = Connect, 3 = Learn, 4 = Master */
  chapterFloat: number;
  /** 0..1 sweep progress inside Chapter 1 (Capture) */
  scanProgress: number;
};

export type StageControlState = {
  zoom: number;
  orbitYaw: number;
  orbitPitch: number;
  pointerX: number;
  pointerY: number;
  paused: boolean;
  active: boolean;
};

interface PaperSceneProps {
  graph: PaperGraph;
  activeNodeId: number;
  hoveredNodeId: number | null;
  activeChapter: number;
  onSelectNode: (id: number) => void;
  onHoverNode: (id: number | null) => void;
  scrollStateRef: MutableRefObject<StageScrollState>;
  controlStateRef: MutableRefObject<StageControlState>;
  labelElsRef: MutableRefObject<Map<number, HTMLButtonElement>>;
  sourceBadgeElRef: MutableRefObject<HTMLDivElement | null>;
  invalidateRef: MutableRefObject<(() => void) | null>;
}

const SHEET_W = 3.8;
const SHEET_H = 3.0;
const PAPER_Y_BASE = -0.84;
const STACK_ROT_Y = -0.54;
const SCAN_SEGS = 28;

// Tight 7-sheet bright-white -> ivory stack, disciplined fan (±0.8°–1.8°), gentle curl falloff
const SHEET_SPECS = [
  { curl: 1.0, rotY: 0.0, ox: 0.0, oz: 0.0, oy: 0.0, color: "#FFFFFF" },
  { curl: 0.72, rotY: 0.016, ox: -0.022, oz: 0.018, oy: -0.046, color: "#FBF9F4" },
  { curl: 0.52, rotY: -0.014, ox: -0.04, oz: 0.034, oy: -0.09, color: "#F7F4ED" },
  { curl: 0.38, rotY: 0.026, ox: -0.058, oz: 0.05, oy: -0.172, color: "#F4F0E8" },
  { curl: 0.27, rotY: -0.02, ox: -0.074, oz: 0.064, oy: -0.172, color: "#F1ECE3" },
  { curl: 0.19, rotY: 0.031, ox: -0.09, oz: 0.078, oy: -0.21, color: "#EFEAE0" },
  { curl: 0.13, rotY: -0.024, ox: -0.104, oz: 0.09, oy: -0.246, color: "#EDE8DD" },
] as const;

/** Max peel threads (vermilion) besides the one straight citation tether. */
const MAX_PEEL_THREADS = 4;

/** Builds a curved cotton paper PlaneGeometry matching paperCurveY(). */
function createCurvedPaperGeometry(curlScale: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 44, 34);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, paperCurveY(x, z, curlScale));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** Builds a razor-crisp curved perimeter polyline tracing the 4 edges of a paper sheet. */
function createPaperBorderGeometry(curlScale: number): THREE.BufferGeometry {
  const hw = SHEET_W * 0.5;
  const hh = SHEET_H * 0.5;
  const steps = 32;
  const pts: number[] = [];

  const pushPt = (x: number, z: number) => {
    pts.push(x, paperCurveY(x, z, curlScale) + 0.0028, z);
  };

  for (let i = 0; i <= steps; i++) pushPt(-hw + (i / steps) * SHEET_W, -hh);
  for (let i = 1; i <= steps; i++) pushPt(hw, -hh + (i / steps) * SHEET_H);
  for (let i = 1; i <= steps; i++) pushPt(hw - (i / steps) * SHEET_W, hh);
  for (let i = 1; i <= steps; i++) pushPt(-hw, hh - (i / steps) * SHEET_H);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/** Builds a dynamic curved ribbon strip for the Chapter 01 Capture scan hairline so it hugs the curled sheet. */
function createCurvedScanRibbon(width: number, halfDepth: number): THREE.BufferGeometry {
  const positions = new Float32Array((SCAN_SEGS + 1) * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < SCAN_SEGS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  updateCurvedScanRibbon(geo, width, halfDepth, 0, 0.036);
  return geo;
}

function updateCurvedScanRibbon(
  geo: THREE.BufferGeometry,
  width: number,
  halfDepth: number,
  zPos: number,
  yOffset: number
): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = width * 0.5;
  for (let i = 0; i <= SCAN_SEGS; i++) {
    const x = -hw + (i / SCAN_SEGS) * width;
    const zBack = Math.max(-SHEET_H * 0.48, zPos - halfDepth);
    const zFront = Math.min(SHEET_H * 0.48, zPos + halfDepth);
    pos.setXYZ(i * 2, x, paperCurveY(x, zBack, 1.0) + yOffset, zBack);
    pos.setXYZ(i * 2 + 1, x, paperCurveY(x, zFront, 1.0) + yOffset, zFront);
  }
  pos.needsUpdate = true;
}

/** Rotates paper-local (x, y, z) by the paper stack's diagonal editorial yaw + base height. */
function paperLocalToStage(lx: number, ly: number, lz: number): THREE.Vector3 {
  const cos = Math.cos(STACK_ROT_Y);
  const sin = Math.sin(STACK_ROT_Y);
  const wx = lx * cos + lz * sin;
  const wz = -lx * sin + lz * cos;
  return new THREE.Vector3(wx, PAPER_Y_BASE + ly, wz);
}

/** Inverse of paperLocalToStage on XZ so a vertical plumb line lands on exact paper coords. */
function stageXZToPaperLocal(wx: number, wz: number): [number, number] {
  const cos = Math.cos(-STACK_ROT_Y);
  const sin = Math.sin(-STACK_ROT_Y);
  const lx = wx * cos + wz * sin;
  const lz = -wx * sin + wz * cos;
  return [
    THREE.MathUtils.clamp(lx, -SHEET_W * 0.44, SHEET_W * 0.44),
    THREE.MathUtils.clamp(lz, -SHEET_H * 0.42, SHEET_H * 0.42),
  ];
}

/**
 * Calm peel thread: lifts almost straight up off the printed line, then eases into its node
 * with one soft bend (cubic bezier, no sideways S-bows, never arcs above the node).
 */
function buildPeelTube(
  anchor: THREE.Vector3,
  target: [number, number, number],
  radius: number,
  idx: number
): THREE.TubeGeometry {
  const end = new THREE.Vector3(target[0], target[1], target[2]);
  const h = Math.max(0.35, end.y - anchor.y);
  const lean = (idx % 2 === 0 ? 1 : -1) * 0.14;
  const p1 = new THREE.Vector3(anchor.x + lean, anchor.y + h * 0.45, anchor.z);
  const p2 = new THREE.Vector3(
    THREE.MathUtils.lerp(end.x, anchor.x, 0.18) + lean,
    end.y - h * 0.38,
    THREE.MathUtils.lerp(end.z, anchor.z, 0.18)
  );
  const curve = new THREE.CubicBezierCurve3(anchor, p1, p2, end);
  return new THREE.TubeGeometry(curve, 40, radius, 6, false);
}

/** Delicate low graphite arc between two nodes (small lift, stays inside the constellation). */
function buildEdgeTube(
  fromPos: [number, number, number],
  toPos: [number, number, number],
  radius: number
): THREE.TubeGeometry {
  const a = new THREE.Vector3(...fromPos);
  const b = new THREE.Vector3(...toPos);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dist = a.distanceTo(b);
  mid.y += Math.min(0.14, dist * 0.06);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  return new THREE.TubeGeometry(curve, 28, radius, 6, false);
}

/** Paper-local anchor under a node, pulled toward the page centre so threads peel from print. */
function peelAnchorFor(node: PaperNode): THREE.Vector3 {
  const [lx0, lz0] = stageXZToPaperLocal(node.heroPos[0], node.heroPos[2]);
  const lx = THREE.MathUtils.clamp(lx0 * 0.58, -1.35, 1.35);
  const lz = THREE.MathUtils.clamp(lz0 * 0.6 + 0.3, -0.9, 0.95);
  return paperLocalToStage(lx, paperCurveY(lx, lz, 1.0) + 0.004, lz);
}

function createMorphTube(
  heroGeo: THREE.TubeGeometry,
  clusterGeo: THREE.TubeGeometry
): THREE.TubeGeometry {
  heroGeo.morphAttributes.position = [
    clusterGeo.attributes.position as THREE.BufferAttribute,
  ];
  heroGeo.morphAttributes.normal = [
    clusterGeo.attributes.normal as THREE.BufferAttribute,
  ];
  heroGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.0, 0), 7.5);
  return heroGeo;
}

/** Real PBR porcelain: soft taupe shading + glossy clearcoat highlights from the studio env. */
function createPorcelainMaterial(active: boolean): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: active ? "#F7F0EA" : "#F6F3EC",
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
    emissive: active ? "#D9432B" : "#000000",
    emissiveIntensity: active ? 0.025 : 0,
  });
}

export default function PaperScene({
  graph,
  activeNodeId,
  hoveredNodeId,
  activeChapter,
  onSelectNode,
  onHoverNode,
  scrollStateRef,
  controlStateRef,
  labelElsRef,
  sourceBadgeElRef,
  invalidateRef,
}: PaperSceneProps) {
  const { gl, invalidate, camera } = useThree();

  // Grid lives on layer 1 (excluded from the ContactShadows depth pass); main camera sees it
  useEffect(() => {
    camera.layers.enable(1);
    invalidate();
  }, [camera, invalidate]);

  const rigRef = useRef<THREE.Group>(null);
  const stackGroupRef = useRef<THREE.Group>(null);
  const sheetRefs = useRef<(THREE.Group | null)[]>([]);
  const scanGroupRef = useRef<THREE.Group>(null);
  const nodeGroupRefs = useRef<Map<number, THREE.Group>>(new Map());
  const peelMeshRefs = useRef<Map<number, THREE.Mesh>>(new Map());
  const edgeMeshRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const plumbLineRef = useRef<THREE.Mesh>(null);
  const plumbDotRef = useRef<THREE.Mesh>(null);
  const pulseBeadRef = useRef<THREE.Mesh>(null);

  // Separate persisted active node (anchors Source card & vertical plumb) from hover preview
  const focusNodeId = hoveredNodeId ?? activeNodeId;

  // Expose R3F invalidate() to parent PaperStage & ScrollTrigger for zero-draw idle demand mode
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);

  // Trigger a clean render whenever reactive visual props change (even while Paused / demand mode)
  useEffect(() => {
    invalidate();
  }, [graph.key, activeNodeId, hoveredNodeId, activeChapter, invalidate]);

  // 1. Shared paper geometries, perimeter lines, curved scan ribbon, grid & PBR porcelain materials
  const sharedAssets = useMemo(() => {
    const sheetGeos = SHEET_SPECS.map((spec) => createCurvedPaperGeometry(spec.curl));
    const borderGeos = SHEET_SPECS.map((spec) => createPaperBorderGeometry(spec.curl));
    const borderMat = new THREE.LineBasicMaterial({
      color: "#D3CCC0",
      transparent: true,
      opacity: 0.85,
    });
    const topBorderMat = new THREE.LineBasicMaterial({
      color: "#CFC8BC",
      transparent: true,
      opacity: 0.9,
    });

    const scanLineGeo = createCurvedScanRibbon(3.68, 0.014);
    const scanGlowGeo = createCurvedScanRibbon(3.64, 0.11);

    // Diagonal 45° / isometric drafting grid ShaderMaterial aligned with the paper stack
    const gridMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uGridColor: { value: new THREE.Color("#D9D2C4") },
        uRot: { value: STACK_ROT_Y },
      },
      vertexShader: /* glsl */ `
        varying vec2 vWorldXZ;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldXZ = worldPos.xz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uGridColor;
        uniform float uRot;
        varying vec2 vWorldXZ;
        void main() {
          float c = cos(uRot);
          float s = sin(uRot);
          vec2 rotXZ = vec2(vWorldXZ.x * c - vWorldXZ.y * s, vWorldXZ.x * s + vWorldXZ.y * c);
          vec2 coord = rotXZ / 0.62;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = min(grid.x, grid.y);
          float lineAlpha = 1.0 - min(line, 1.0);
          float dist = length(vWorldXZ);
          float radialFade = 1.0 - smoothstep(2.2, 6.8, dist);
          float alpha = lineAlpha * radialFade * 0.76;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uGridColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const plumbGeo = new THREE.CylinderGeometry(0.0058, 0.0058, 1, 8, 1);

    const pearlActiveMat = createPorcelainMaterial(true);
    const pearlMat = createPorcelainMaterial(false);

    return {
      sheetGeos,
      borderGeos,
      borderMat,
      topBorderMat,
      scanLineGeo,
      scanGlowGeo,
      gridMaterial,
      plumbGeo,
      pearlActiveMat,
      pearlMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      sharedAssets.sheetGeos.forEach((g) => g.dispose());
      sharedAssets.borderGeos.forEach((g) => g.dispose());
      sharedAssets.borderMat.dispose();
      sharedAssets.topBorderMat.dispose();
      sharedAssets.scanLineGeo.dispose();
      sharedAssets.scanGlowGeo.dispose();
      sharedAssets.gridMaterial.dispose();
      sharedAssets.plumbGeo.dispose();
      sharedAssets.pearlActiveMat.dispose();
      sharedAssets.pearlMat.dispose();
    };
  }, [sharedAssets]);

  // 2. Compute exact vertical tether touchdown on the top sheet for the persisted active node
  const persistedActiveNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0] ?? null;

  const verticalTetherLocalXZ = useMemo<[number, number] | null>(() => {
    if (!persistedActiveNode) return null;
    return stageXZToPaperLocal(
      persistedActiveNode.heroPos[0],
      persistedActiveNode.heroPos[2]
    );
  }, [persistedActiveNode]);

  // 3. Persistent single 1536x1200 HTMLCanvasElement + THREE.CanvasTexture (Rami #4: 0 re-allocations!)
  const maxAnisotropy = useMemo(
    () => Math.min(8, gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  const paperCanvasBundle = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1200;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return { canvas, tex };
  }, [maxAnisotropy]);

  const paperTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    paperTexRef.current = paperCanvasBundle.tex;
    return () => {
      paperTexRef.current = null;
      paperCanvasBundle.tex.dispose();
    };
  }, [paperCanvasBundle]);

  useEffect(() => {
    renderPaperSheetCanvas(
      paperCanvasBundle.canvas,
      graph,
      activeNodeId,
      verticalTetherLocalXZ
    );
    if (paperTexRef.current) {
      paperTexRef.current.needsUpdate = true;
    }
    invalidate();
  }, [paperCanvasBundle.canvas, graph, activeNodeId, verticalTetherLocalXZ, invalidate]);

  // 4. Build ultra-thin GPU-morphable organic S-curve ink threads & sweeping constellation arcs
  const graphGeometries = useMemo(() => {
    const nodeById = new Map<number, PaperNode>();
    graph.nodes.forEach((n) => nodeById.set(n.id, n));

    const peelGeos = new Map<number, THREE.TubeGeometry>();
    graph.nodes.forEach((node, idx) => {
      const anchor = peelAnchorFor(node);
      const radius = node.isPrimary ? 0.0064 : 0.0056;
      const heroGeo = buildPeelTube(anchor, node.heroPos, radius, idx);
      const clusterGeo = buildPeelTube(anchor, node.clusterPos, radius, idx);
      peelGeos.set(node.id, createMorphTube(heroGeo, clusterGeo));
    });

    const edgeGeos = new Map<string, THREE.TubeGeometry>();
    for (const edge of graph.edges) {
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b) continue;
      const radius = edge.isPrimary ? 0.0042 : 0.0034;
      const heroGeo = buildEdgeTube(a.heroPos, b.heroPos, radius);
      const clusterGeo = buildEdgeTube(a.clusterPos, b.clusterPos, radius);
      edgeGeos.set(edge.id, createMorphTube(heroGeo, clusterGeo));
    }

    return { peelGeos, edgeGeos, nodeById };
  }, [graph]);

  // Only 3–4 calm vermilion peel threads: the non-active nodes floating closest to the page
  const peelNodeIds = useMemo(() => {
    const ids = graph.nodes
      .filter((n) => n.id !== activeNodeId)
      .sort((a, b) => a.heroPos[1] - b.heroPos[1])
      .slice(0, MAX_PEEL_THREADS)
      .map((n) => n.id);
    return new Set(ids);
  }, [graph, activeNodeId]);

  useEffect(() => {
    return () => {
      graphGeometries.peelGeos.forEach((g) => g.dispose());
      graphGeometries.edgeGeos.forEach((g) => g.dispose());
    };
  }, [graphGeometries]);

  // Pre-allocated scratch vectors & cached DOM dimensions (ZERO layout reads inside useFrame!)
  const scratchCamTarget = useMemo(() => new THREE.Vector3(), []);
  const scratchLookTarget = useMemo(() => new THREE.Vector3(), []);
  const scratchLookCurrent = useMemo(() => new THREE.Vector3(0.14, 0.44, 0), []);
  const scratchProj = useMemo(() => new THREE.Vector3(), []);
  const scratchNodePos = useMemo(() => new THREE.Vector3(), []);
  const pillSizesRef = useRef<Map<number, { w: number; h: number }>>(new Map());
  // Camera parallax freezes while a node/pill is hovered so the target never slides under the cursor
  const frozenPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sourceBadgeSizeRef = useRef<{ w: number; h: number }>({ w: 142, h: 56 });
  const labelScreenBuf = useRef<
    {
      id: number;
      x: number;
      y: number;
      halfW: number;
      halfH: number;
      visible: boolean;
      priority: number;
    }[]
  >([]);

  // Measure rendered DOM pill & Source badge dimensions ONLY on mount/graph/citation change (never in useFrame)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const next = new Map<number, { w: number; h: number }>();
      labelElsRef.current.forEach((el, id) => {
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (w > 0 && h > 0) {
          next.set(id, { w, h });
        }
      });
      pillSizesRef.current = next;

      const sEl = sourceBadgeElRef.current;
      if (sEl && sEl.offsetWidth > 0 && sEl.offsetHeight > 0) {
        sourceBadgeSizeRef.current = { w: sEl.offsetWidth, h: sEl.offsetHeight };
      }
      invalidate();
    });
    return () => cancelAnimationFrame(raf);
  }, [graph.key, activeNodeId, labelElsRef, sourceBadgeElRef, invalidate]);

  // Camera keyframes across [0: Hero, 1: Capture, 2: Connect, 3: Learn, 4: Master]
  const CAM_KEYS = useMemo(
    () => [
      { pos: [0.3, 3.45, 7.6] as const, look: [0.16, 0.5, 0.0] as const },
      { pos: [0.16, 3.05, 7.05] as const, look: [0.04, 0.04, 0.0] as const },
      { pos: [-0.26, 2.48, 7.95] as const, look: [0.02, 1.24, 0.0] as const },
      { pos: [0.58, 2.28, 6.25] as const, look: [0.18, 1.22, -0.04] as const },
      { pos: [0.06, 2.68, 7.65] as const, look: [0.05, 1.05, 0.0] as const },
    ],
    []
  );

  useFrame((state, delta) => {
    const ctrl = controlStateRef.current;
    if (!ctrl.active) return;

    const dt = Math.min(delta, 0.05);
    const elapsed = ctrl.paused ? 0 : state.clock.elapsedTime;
    const ch = THREE.MathUtils.clamp(scrollStateRef.current.chapterFloat, 0, 4);

    // When paused (demand frameloop), snap lerp immediately so interactive zoom/drag/select feels instant
    const damp = ctrl.paused ? 1.0 : 1 - Math.exp(-6.5 * dt);

    const captureBlend = Math.max(0, 1 - Math.abs(ch - 1.0));
    const connectBlend =
      ch <= 1
        ? 0
        : ch <= 2
          ? THREE.MathUtils.smoothstep(ch, 1.05, 1.95)
          : ch <= 3
            ? THREE.MathUtils.lerp(
                1,
                0.45,
                THREE.MathUtils.smoothstep(ch, 2.05, 2.95)
              )
            : 0.65;

    // 1. Camera spline + aspect-aware framing + pointer parallax
    const segIdx = Math.min(Math.floor(ch), CAM_KEYS.length - 2);
    const segT = THREE.MathUtils.smoothstep(ch - segIdx, 0, 1);
    const keyA = CAM_KEYS[segIdx];
    const keyB = CAM_KEYS[segIdx + 1];

    const activeNode =
      graphGeometries.nodeById.get(activeNodeId) ?? graph.nodes[0];
    const focusNode =
      graphGeometries.nodeById.get(focusNodeId) ?? activeNode;

    let targetCamX = THREE.MathUtils.lerp(keyA.pos[0], keyB.pos[0], segT);
    let targetCamY = THREE.MathUtils.lerp(keyA.pos[1], keyB.pos[1], segT);
    let targetCamZ = THREE.MathUtils.lerp(keyA.pos[2], keyB.pos[2], segT);

    let lookX = THREE.MathUtils.lerp(keyA.look[0], keyB.look[0], segT);
    let lookY = THREE.MathUtils.lerp(keyA.look[1], keyB.look[1], segT);
    const lookZ = THREE.MathUtils.lerp(keyA.look[2], keyB.look[2], segT);

    const learnWeight = Math.max(0, 1 - Math.abs(ch - 3.0));
    if (activeNode && learnWeight > 0.01) {
      const nx = THREE.MathUtils.lerp(
        activeNode.heroPos[0],
        activeNode.clusterPos[0],
        connectBlend
      );
      const ny = THREE.MathUtils.lerp(
        activeNode.heroPos[1],
        activeNode.clusterPos[1],
        connectBlend
      );
      lookX = THREE.MathUtils.lerp(lookX, nx * 0.5, learnWeight * 0.65);
      lookY = THREE.MathUtils.lerp(lookY, ny * 0.72, learnWeight * 0.65);
    }

    const aspect = state.size.width / Math.max(1, state.size.height);
    const aspectPullback =
      aspect < 1.15
        ? THREE.MathUtils.clamp(1.22 / Math.max(0.72, aspect), 1.04, 1.32)
        : 1.0;
    const zoomScale =
      aspectPullback / THREE.MathUtils.clamp(ctrl.zoom, 0.72, 1.48);
    if (hoveredNodeId === null) {
      frozenPointerRef.current.x = ctrl.pointerX;
      frozenPointerRef.current.y = ctrl.pointerY;
    }
    targetCamX = targetCamX * zoomScale + frozenPointerRef.current.x * 0.22;
    targetCamY = targetCamY * zoomScale + frozenPointerRef.current.y * 0.14;
    targetCamZ = targetCamZ * zoomScale;

    scratchCamTarget.set(targetCamX, targetCamY, targetCamZ);
    scratchLookTarget.set(lookX, lookY, lookZ);

    state.camera.position.lerp(scratchCamTarget, damp);
    scratchLookCurrent.lerp(scratchLookTarget, damp);
    state.camera.lookAt(scratchLookCurrent);

    // 2. Gentle idle museum turn + user orbit drag
    if (rigRef.current) {
      const idleYaw = ctrl.paused ? 0 : Math.sin(elapsed * 0.28) * 0.036;
      const targetYaw = ctrl.orbitYaw + idleYaw;
      const targetPitch = THREE.MathUtils.clamp(ctrl.orbitPitch, -0.28, 0.34);
      rigRef.current.rotation.y = THREE.MathUtils.lerp(
        rigRef.current.rotation.y,
        targetYaw,
        damp
      );
      rigRef.current.rotation.x = THREE.MathUtils.lerp(
        rigRef.current.rotation.x,
        targetPitch,
        damp
      );
    }

    // 3. Fan out the 7 paper sheets during Chapter 01 (Capture)
    for (let i = 0; i < SHEET_SPECS.length; i++) {
      const sheetGrp = sheetRefs.current[i];
      if (!sheetGrp) continue;
      const spec = SHEET_SPECS[i];
      const fanY = -i * captureBlend * 0.06;
      sheetGrp.position.y = THREE.MathUtils.lerp(
        sheetGrp.position.y,
        spec.oy + fanY,
        Math.min(1, damp * 1.2)
      );
      sheetGrp.position.x = spec.ox - i * captureBlend * 0.014;
      sheetGrp.position.z = spec.oz + i * captureBlend * 0.012;
      sheetGrp.rotation.y = spec.rotY + i * captureBlend * 0.006;
      sheetGrp.rotation.z = -i * captureBlend * 0.006;
    }

    // 4. Curved vermilion Capture scan ribbon gliding cleanly above the curled top sheet (Rami #8)
    if (scanGroupRef.current) {
      scanGroupRef.current.visible = captureBlend > 0.28;
      if (scanGroupRef.current.visible) {
        const rawScan =
          scrollStateRef.current.scanProgress > 0.01
            ? scrollStateRef.current.scanProgress
            : (Math.sin(elapsed * 1.35) + 1) * 0.5;
        const zPos = THREE.MathUtils.lerp(-1.18, 1.18, rawScan);
        updateCurvedScanRibbon(sharedAssets.scanLineGeo, 3.66, 0.014, zPos, 0.038);
        updateCurvedScanRibbon(sharedAssets.scanGlowGeo, 3.62, 0.105, zPos - 0.06, 0.032);
      }
    }

    // 5. Update 3D porcelain pearls & GPU morph weights on S-curve ink threads
    for (const node of graph.nodes) {
      const grp = nodeGroupRefs.current.get(node.id);
      if (grp) {
        const bob = ctrl.paused
          ? 0
          : Math.sin(elapsed * 1.05 + node.id * 1.7) * 0.02;
        const tx = THREE.MathUtils.lerp(
          node.heroPos[0],
          node.clusterPos[0],
          connectBlend
        );
        const ty =
          THREE.MathUtils.lerp(
            node.heroPos[1],
            node.clusterPos[1],
            connectBlend
          ) + bob;
        const tz = THREE.MathUtils.lerp(
          node.heroPos[2],
          node.clusterPos[2],
          connectBlend
        );
        grp.position.set(tx, ty, tz);

        const isFocused = focusNode?.id === node.id;
        const targetScale = isFocused ? 1.09 : 1.0;
        const nextScale = THREE.MathUtils.lerp(grp.scale.x, targetScale, damp);
        grp.scale.setScalar(nextScale);
      }

      const peelMesh = peelMeshRefs.current.get(node.id);
      if (peelMesh && peelMesh.morphTargetInfluences) {
        peelMesh.morphTargetInfluences[0] = connectBlend;
      }
    }

    for (const edge of graph.edges) {
      const edgeMesh = edgeMeshRefs.current.get(edge.id);
      if (edgeMesh && edgeMesh.morphTargetInfluences) {
        edgeMesh.morphTargetInfluences[0] = connectBlend;
      }
    }

    // 6. Signature straight vertical vermilion citation tether from persisted active sphere to paper
    if (activeNode && plumbLineRef.current && plumbDotRef.current) {
      const activeGrp = nodeGroupRefs.current.get(activeNode.id);
      if (activeGrp) {
        const fx = activeGrp.position.x;
        const fy = activeGrp.position.y;
        const fz = activeGrp.position.z;

        const [plx, plz] = stageXZToPaperLocal(fx, fz);
        const pageTopY = PAPER_Y_BASE + paperCurveY(plx, plz, 1.0) + 0.012;
        const topAttachY = fy - activeNode.radius * 0.92;
        const height = Math.max(0.15, topAttachY - pageTopY);

        plumbLineRef.current.position.set(fx, pageTopY + height * 0.5, fz);
        plumbLineRef.current.scale.set(1, height, 1);
        plumbLineRef.current.visible = true;

        plumbDotRef.current.position.set(fx, pageTopY + 0.008, fz);
        plumbDotRef.current.visible = true;

        if (pulseBeadRef.current) {
          const t = ctrl.paused ? 0.42 : (elapsed * 0.36) % 1;
          pulseBeadRef.current.position.set(
            fx,
            THREE.MathUtils.lerp(pageTopY + 0.04, topAttachY - 0.04, t),
            fz
          );
          pulseBeadRef.current.visible = true;
        }
      }
    }

    // 7. Project focal Source card (strictly anchored to persisted activeNodeId!) + zero-overlap pills
    if (labelElsRef.current.size > 0) {
      const w = state.size.width;
      const h = state.size.height;
      const isCompact = w < 640;
      const maxVisibleLabels = isCompact ? 3 : 4;

      const placed: { left: number; right: number; top: number; bottom: number }[] =
        [];

      const sourceEl = sourceBadgeElRef.current;
      if (sourceEl && activeNode) {
        if (isCompact) {
          sourceEl.style.opacity = "0";
          sourceEl.style.visibility = "hidden";
          sourceEl.style.pointerEvents = "none";
          sourceEl.style.transform = "translate3d(0px, 0px, 0)";
        } else {
          const aGrp = nodeGroupRefs.current.get(activeNode.id);
          if (aGrp) {
            aGrp.getWorldPosition(scratchNodePos);
            scratchNodePos.project(state.camera);
            const fx = (scratchNodePos.x * 0.5 + 0.5) * w;
            const fy = (-scratchNodePos.y * 0.5 + 0.5) * h;

            // Use cached dimensions (Rami #4: zero offsetWidth/offsetHeight reads in useFrame!)
            const badgeW = sourceBadgeSizeRef.current.w;
            const badgeH = sourceBadgeSizeRef.current.h;
            const preferRight = fx + 36 + badgeW < w - 16;
            const bx = THREE.MathUtils.clamp(
              preferRight ? fx + 28 : fx - badgeW - 28,
              16,
              Math.max(16, w - badgeW - 16)
            );
            const by = THREE.MathUtils.clamp(
              fy - badgeH * 0.48,
              64,
              Math.max(76, h - badgeH - 14)
            );

            sourceEl.style.visibility = "visible";
            sourceEl.style.opacity = "1";
            sourceEl.style.pointerEvents = "auto";
            sourceEl.style.transform = `translate3d(${Math.round(bx)}px, ${Math.round(by)}px, 0)`;

            placed.push({
              left: bx - 10,
              right: bx + badgeW + 10,
              top: by - 10,
              bottom: by + badgeH + 10,
            });
          }
        }
      }

      const buf = labelScreenBuf.current;
      buf.length = 0;
      const activeNeighbors = activeNode?.neighbors ?? [];

      graph.nodes.forEach((node, idx) => {
        const grp = nodeGroupRefs.current.get(node.id);
        if (!grp) return;

        // Rami #1: Hide desktop pill ONLY for the persisted activeNodeId (which owns Source card).
        // NEVER hide a hovered pill — hovering keeps the pill rock-solid visible & clickable!
        const isPersistedActive = activeNode?.id === node.id;
        const isHovered = hoveredNodeId === node.id;
        if (!isCompact && isPersistedActive && !isHovered) {
          buf.push({
            id: node.id,
            x: 0,
            y: 0,
            halfW: 50,
            halfH: 14,
            visible: false,
            priority: -1,
          });
          return;
        }

        grp.getWorldPosition(scratchProj);
        scratchProj.y -= node.radius + 0.1;
        scratchProj.project(state.camera);

        const inFront = scratchProj.z < 0.99;
        const sx = (scratchProj.x * 0.5 + 0.5) * w;
        const sy = (-scratchProj.y * 0.5 + 0.5) * h;
        const neighborRank = activeNeighbors.indexOf(node.id);
        // Keep priority stable on hover so pills never jump/swap under the cursor
        const priority = isHovered
          ? 120
          : isPersistedActive
            ? 100
            : neighborRank >= 0
              ? 50 - neighborRank
              : 10 - idx;

        const measured = pillSizesRef.current.get(node.id);
        const pillW = measured?.w ?? (isCompact ? 114 : 118);
        const pillH = measured?.h ?? 26;

        buf.push({
          id: node.id,
          x: sx,
          y: sy,
          halfW: pillW * 0.5,
          halfH: pillH * 0.5,
          visible: inFront,
          priority,
        });
      });

      buf.sort((a, b) => b.priority - a.priority);

      const marginEdgeX = isCompact ? 10 : 16;
      const topSafe = isCompact ? 54 : 62;
      const bottomSafe = isCompact ? h - 16 : h - 22;
      const gapX = 12;
      const gapY = 12;

      let keptCount = 0;
      for (let i = 0; i < buf.length; i++) {
        if (!buf[i].visible) continue;
        if (keptCount < maxVisibleLabels) {
          keptCount++;
        } else {
          buf[i].visible = false;
        }
      }

      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < buf.length; i++) {
          const a = buf[i];
          if (!a.visible) continue;
          const minX = a.halfW + marginEdgeX;
          const maxX = Math.max(minX, w - a.halfW - marginEdgeX);
          a.x = THREE.MathUtils.clamp(a.x, minX, maxX);
          a.y = THREE.MathUtils.clamp(
            a.y,
            topSafe + a.halfH,
            Math.max(topSafe + a.halfH + 10, bottomSafe - a.halfH)
          );

          for (let j = i + 1; j < buf.length; j++) {
            const b = buf[j];
            if (!b.visible) continue;
            const reqX = a.halfW + b.halfW + gapX;
            const reqY = a.halfH + b.halfH + gapY;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const overlapX = reqX - Math.abs(dx);
            const overlapY = reqY - Math.abs(dy);

            if (overlapX > 0 && overlapY > 0) {
              if (overlapY <= overlapX * 0.85) {
                const dirY = dy === 0 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dy);
                b.y += dirY * (overlapY * 0.72 + 2);
                a.y -= dirY * (overlapY * 0.14);
              } else {
                const dirX = dx === 0 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dx);
                b.x += dirX * (overlapX * 0.72 + 2);
                a.x -= dirX * (overlapX * 0.14);
              }
            }
          }
        }
      }

      for (const item of buf) {
        const el = labelElsRef.current.get(item.id);
        if (!el) continue;

        let accepted = false;
        let cx = item.x;
        let cy = item.y;

        if (item.visible) {
          const minX = item.halfW + marginEdgeX;
          const maxX = Math.max(minX, w - item.halfW - marginEdgeX);
          cx = Math.round(THREE.MathUtils.clamp(item.x, minX, maxX));
          cy = Math.round(
            THREE.MathUtils.clamp(
              item.y,
              topSafe + item.halfH,
              Math.max(topSafe + item.halfH + 10, bottomSafe - item.halfH)
            )
          );

          const pad = 6;
          const rect = {
            left: cx - item.halfW - pad,
            right: cx + item.halfW + pad,
            top: cy - item.halfH - pad,
            bottom: cy + item.halfH + pad,
          };

          const collides = placed.some(
            (p) =>
              rect.left < p.right &&
              rect.right > p.left &&
              rect.top < p.bottom &&
              rect.bottom > p.top
          );

          if (!collides) {
            placed.push(rect);
            accepted = true;
          }
        }

        if (!accepted) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          el.style.transform = "translate3d(0px, 0px, 0)";
          el.tabIndex = -1;
          el.setAttribute("aria-hidden", "true");
        } else {
          el.style.visibility = "visible";
          el.style.opacity = "1";
          el.style.pointerEvents = "auto";
          el.tabIndex = 0;
          el.removeAttribute("aria-hidden");
          el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
        }
      }
    }
  });

  return (
    <>
      {/* Warm studio: 3 softbox Lightformers baked once into a PBR env map (frames=1, zero idle cost) */}
      <Environment resolution={256} frames={1} background={false}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#FFF7EC"
          position={[0, 6, 1.5]}
          rotation-x={Math.PI / 2}
          scale={[7, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#FBF1E2"
          position={[6, 1.8, 2]}
          rotation-y={-Math.PI / 2}
          scale={[4, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#EEF0F2"
          position={[-5, 2.4, -4]}
          rotation-y={Math.PI / 3}
          scale={[3, 6, 1]}
        />
      </Environment>
      <ambientLight intensity={0.22} color="#FFFDF9" />
      <hemisphereLight args={["#FFFFFF", "#DAD1C2", 0.9]} />
      <directionalLight position={[-3.6, 8.6, 5.2]} intensity={1.45} color="#FFFFFF" />

      {/* Faint diagonal drafting floor grid (layer 1 so ContactShadows never captures it) */}
      <mesh
        position={[0, -1.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={sharedAssets.gridMaterial}
        layers={1}
      >
        <planeGeometry args={[16, 16]} />
      </mesh>

      {/* Main interactive sculptural rig */}
      <group ref={rigRef}>
        {/* Soft studio contact shadow under the stack; re-baked only on React updates (Capture: live) */}
        <ContactShadows
          position={[0.18, -1.47, 0.42]}
          scale={8}
          resolution={512}
          blur={2.6}
          far={1.4}
          opacity={0.9}
          color="#3B3228"
          frames={activeChapter === 1 ? Infinity : 2}
        />

        {/* Tight 7-sheet bright-white/ivory stack with a gentle corner curl */}
        <group
          ref={stackGroupRef}
          position={[0, PAPER_Y_BASE, 0]}
          rotation={[0, STACK_ROT_Y, 0]}
        >
          {SHEET_SPECS.map((spec, idx) => (
            <group
              key={`paper-sheet-${idx}`}
              ref={(el) => {
                sheetRefs.current[idx] = el;
              }}
              position={[spec.ox, spec.oy, spec.oz]}
              rotation={[0, spec.rotY, 0]}
            >
              <mesh geometry={sharedAssets.sheetGeos[idx]}>
                {idx === 0 ? (
                  <meshStandardMaterial
                    map={paperCanvasBundle.tex}
                    emissiveMap={paperCanvasBundle.tex}
                    color="#FFFFFF"
                    emissive="#FFFFFF"
                    emissiveIntensity={0.62}
                    roughness={0.88}
                    metalness={0.0}
                    envMapIntensity={0.7}
                    side={THREE.DoubleSide}
                  />
                ) : (
                  <meshStandardMaterial
                    color={spec.color}
                    emissive={spec.color}
                    emissiveIntensity={0.42}
                    roughness={0.9}
                    metalness={0.0}
                    envMapIntensity={0.7}
                    side={THREE.DoubleSide}
                  />
                )}
              </mesh>

              {/* Crisp thin paper edge on every sheet */}
              <lineLoop
                geometry={sharedAssets.borderGeos[idx]}
                material={
                  idx === 0 ? sharedAssets.topBorderMat : sharedAssets.borderMat
                }
              />
            </group>
          ))}

          {/* Chapter 01 (Capture) curved vermilion scan ribbon hugging the curled top page */}
          <group ref={scanGroupRef} visible={false}>
            <mesh geometry={sharedAssets.scanLineGeo}>
              <meshBasicMaterial color="#D9432B" side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={sharedAssets.scanGlowGeo}>
              <meshBasicMaterial
                color="#D9432B"
                transparent
                opacity={0.16}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>

        {/* 3–4 calm vermilion threads peeling up off printed lines into the nearest nodes */}
        {graph.nodes.map((node) => {
          if (!peelNodeIds.has(node.id)) return null;
          const geo = graphGeometries.peelGeos.get(node.id);
          if (!geo) return null;
          const isHovered = hoveredNodeId === node.id;
          return (
            <mesh
              key={`peel-tube-${node.id}`}
              ref={(el) => {
                if (el) {
                  if (!el.morphTargetInfluences) el.updateMorphTargets();
                  peelMeshRefs.current.set(node.id, el);
                } else {
                  peelMeshRefs.current.delete(node.id);
                }
              }}
              geometry={geo}
              morphTargetInfluences={[0]}
            >
              <meshBasicMaterial
                color="#D9432B"
                transparent
                opacity={isHovered ? 1 : 0.95}
              />
            </mesh>
          );
        })}

        {/* ONE straight vertical vermilion citation tether from focal sphere to the highlighted line */}
        <mesh ref={plumbLineRef} geometry={sharedAssets.plumbGeo}>
          <meshBasicMaterial color="#D9432B" />
        </mesh>
        <mesh ref={plumbDotRef}>
          <sphereGeometry args={[0.024, 16, 16]} />
          <meshBasicMaterial color="#D9432B" />
        </mesh>
        <mesh ref={pulseBeadRef}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshBasicMaterial color="#D9432B" />
        </mesh>

        {/* Delicate warm-graphite node-to-node curves */}
        {graph.edges.map((edge) => {
          const geo = graphGeometries.edgeGeos.get(edge.id);
          if (!geo) return null;
          const touchesFocus =
            edge.from === focusNodeId || edge.to === focusNodeId;
          return (
            <mesh
              key={`edge-tube-${edge.id}`}
              ref={(el) => {
                if (el) {
                  if (!el.morphTargetInfluences) el.updateMorphTargets();
                  edgeMeshRefs.current.set(edge.id, el);
                } else {
                  edgeMeshRefs.current.delete(edge.id);
                }
              }}
              geometry={geo}
              morphTargetInfluences={[0]}
            >
              <meshBasicMaterial
                color={touchesFocus ? "#857F75" : "#9A948A"}
                transparent
                opacity={touchesFocus ? 0.78 : 0.55}
              />
            </mesh>
          );
        })}

        {/* PBR porcelain nodes (spheres + capsules) */}
        {graph.nodes.map((node) => {
          const isFocused = focusNodeId === node.id;
          return (
            <group
              key={`node-3d-${node.id}`}
              ref={(el) => {
                if (el) nodeGroupRefs.current.set(node.id, el);
                else nodeGroupRefs.current.delete(node.id);
              }}
              position={node.heroPos}
            >
              <mesh
                rotation={
                  node.shape === "capsule" ? [0, 0, Math.PI / 2 - 0.14] : [0, 0, 0]
                }
                material={isFocused ? sharedAssets.pearlActiveMat : sharedAssets.pearlMat}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(node.id);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverNode(node.id);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverNode(null);
                }}
              >
                {node.shape === "capsule" ? (
                  <capsuleGeometry
                    args={[node.radius * 0.58, node.radius * 1.12, 16, 32]}
                  />
                ) : (
                  <sphereGeometry args={[node.radius, 48, 32]} />
                )}
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}
