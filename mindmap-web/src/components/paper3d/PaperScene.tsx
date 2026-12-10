"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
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
  onSelectNode: (id: number) => void;
  onHoverNode: (id: number | null) => void;
  scrollStateRef: MutableRefObject<StageScrollState>;
  controlStateRef: MutableRefObject<StageControlState>;
  labelElsRef: MutableRefObject<Map<number, HTMLButtonElement>>;
  sourceBadgeElRef: MutableRefObject<HTMLDivElement | null>;
}

const SHEET_W = 3.8;
const SHEET_H = 3.0;
const PAPER_Y_BASE = -0.86;
const STACK_ROT_Y = -0.54;

const SHEET_SPECS = [
  { curl: 1.0, rotY: 0.0, ox: 0.0, oz: 0.0, oy: 0.0, color: "#FFFFFF" },
  { curl: 0.52, rotY: 0.022, ox: -0.02, oz: 0.018, oy: -0.036, color: "#FCFBF7" },
  { curl: 0.28, rotY: -0.018, ox: -0.042, oz: 0.036, oy: -0.072, color: "#F7F4EC" },
  { curl: 0.18, rotY: 0.034, ox: -0.06, oz: 0.055, oy: -0.106, color: "#FAF8F2" },
  { curl: 0.12, rotY: -0.026, ox: -0.082, oz: 0.072, oy: -0.14, color: "#F4F0E7" },
  { curl: 0.09, rotY: 0.016, ox: -0.1, oz: 0.088, oy: -0.172, color: "#F8F5EE" },
  { curl: 0.07, rotY: -0.03, ox: -0.118, oz: 0.104, oy: -0.204, color: "#F2EDE3" },
  { curl: 0.05, rotY: 0.024, ox: -0.136, oz: 0.12, oy: -0.236, color: "#F6F2EA" },
  { curl: 0.04, rotY: -0.012, ox: -0.154, oz: 0.136, oy: -0.268, color: "#EFEAE0" },
] as const;

/** Builds a curved cotton paper PlaneGeometry matching paperCurveY(). */
function createCurvedPaperGeometry(curlScale: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 40, 32);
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
  const steps = 28;
  const pts: number[] = [];

  const pushPt = (x: number, z: number) => {
    pts.push(x, paperCurveY(x, z, curlScale) + 0.0025, z);
  };

  for (let i = 0; i <= steps; i++) pushPt(-hw + (i / steps) * SHEET_W, -hh);
  for (let i = 1; i <= steps; i++) pushPt(hw, -hh + (i / steps) * SHEET_H);
  for (let i = 1; i <= steps; i++) pushPt(hw - (i / steps) * SHEET_W, hh);
  for (let i = 1; i <= steps; i++) pushPt(-hw, hh - (i / steps) * SHEET_H);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return geo;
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

function buildPeelTube(
  anchor: THREE.Vector3,
  target: [number, number, number],
  radius: number
): THREE.TubeGeometry {
  const end = new THREE.Vector3(target[0], target[1], target[2]);
  const mid1 = new THREE.Vector3(
    THREE.MathUtils.lerp(anchor.x, end.x, 0.16),
    anchor.y + 0.72,
    THREE.MathUtils.lerp(anchor.z, end.z, 0.16)
  );
  const mid2 = new THREE.Vector3(
    THREE.MathUtils.lerp(anchor.x, end.x, 0.7),
    end.y - 0.56,
    THREE.MathUtils.lerp(anchor.z, end.z, 0.7)
  );
  const curve = new THREE.CatmullRomCurve3([anchor, mid1, mid2, end]);
  return new THREE.TubeGeometry(curve, 32, radius, 6, false);
}

function buildEdgeTube(
  fromPos: [number, number, number],
  toPos: [number, number, number],
  radius: number
): THREE.TubeGeometry {
  const a = new THREE.Vector3(...fromPos);
  const b = new THREE.Vector3(...toPos);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dist = a.distanceTo(b);
  // Wide graceful sculptural arch matching preview-1-paper-thought.jpg
  mid.y += Math.min(0.48, dist * 0.18);
  mid.z -= Math.min(0.18, dist * 0.06);
  const curve = new THREE.CatmullRomCurve3([a, mid, b]);
  return new THREE.TubeGeometry(curve, 28, radius, 6, false);
}

/** Creates a morphable TubeGeometry whose morphTarget[0] is the Chapter-02 cluster curve. */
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

export default function PaperScene({
  graph,
  activeNodeId,
  hoveredNodeId,
  onSelectNode,
  onHoverNode,
  scrollStateRef,
  controlStateRef,
  labelElsRef,
  sourceBadgeElRef,
}: PaperSceneProps) {
  const { gl } = useThree();

  const rigRef = useRef<THREE.Group>(null);
  const stackGroupRef = useRef<THREE.Group>(null);
  const sheetRefs = useRef<(THREE.Group | null)[]>([]);
  const scanBarRef = useRef<THREE.Group>(null);
  const nodeGroupRefs = useRef<Map<number, THREE.Group>>(new Map());
  const peelMeshRefs = useRef<Map<number, THREE.Mesh>>(new Map());
  const edgeMeshRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const plumbLineRef = useRef<THREE.Mesh>(null);
  const plumbDotRef = useRef<THREE.Mesh>(null);
  const pulseBeadRef = useRef<THREE.Mesh>(null);

  const focusNodeId = hoveredNodeId ?? activeNodeId;

  // 1. Shared sculpted paper geometries, perimeter edge lines, shadow textures & diagonal grid shader
  const sharedAssets = useMemo(() => {
    const sheetGeos = SHEET_SPECS.map((spec) => createCurvedPaperGeometry(spec.curl));
    const borderGeos = SHEET_SPECS.map((spec) => createPaperBorderGeometry(spec.curl));
    const borderMat = new THREE.LineBasicMaterial({
      color: "#CFC8BA",
      transparent: true,
      opacity: 0.85,
    });
    const topBorderMat = new THREE.LineBasicMaterial({
      color: "#D8D2C6",
      transparent: true,
      opacity: 0.9,
    });

    // Soft multi-layer warm contact shadow beneath floating paper stack
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 512;
    shadowCanvas.height = 512;
    const sctx = shadowCanvas.getContext("2d");
    if (sctx) {
      const g = sctx.createRadialGradient(256, 256, 36, 256, 256, 240);
      g.addColorStop(0, "rgba(52, 43, 31, 0.24)");
      g.addColorStop(0.52, "rgba(52, 43, 31, 0.13)");
      g.addColorStop(0.82, "rgba(52, 43, 31, 0.04)");
      g.addColorStop(1, "rgba(52, 43, 31, 0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 512, 512);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;

    // Subtle wedge shadow cast by curling top sheet onto sheet #2
    const wedgeCanvas = document.createElement("canvas");
    wedgeCanvas.width = 256;
    wedgeCanvas.height = 256;
    const wctx = wedgeCanvas.getContext("2d");
    if (wctx) {
      const wg = wctx.createLinearGradient(0, 0, 256, 0);
      wg.addColorStop(0, "rgba(44, 38, 28, 0)");
      wg.addColorStop(0.55, "rgba(44, 38, 28, 0.04)");
      wg.addColorStop(0.85, "rgba(44, 38, 28, 0.14)");
      wg.addColorStop(1, "rgba(44, 38, 28, 0.22)");
      wctx.fillStyle = wg;
      wctx.fillRect(0, 0, 256, 256);
    }
    const wedgeTex = new THREE.CanvasTexture(wedgeCanvas);
    wedgeTex.colorSpace = THREE.SRGBColorSpace;

    // Diagonal 45° / isometric drafting grid ShaderMaterial aligned with the paper stack
    const gridMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uGridColor: { value: new THREE.Color("#DDD6C8") },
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
          float alpha = lineAlpha * radialFade * 0.72;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uGridColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const plumbGeo = new THREE.CylinderGeometry(0.0062, 0.0062, 1, 8, 1);

    return {
      sheetGeos,
      borderGeos,
      borderMat,
      topBorderMat,
      shadowTex,
      wedgeTex,
      gridMaterial,
      plumbGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      sharedAssets.sheetGeos.forEach((g) => g.dispose());
      sharedAssets.borderGeos.forEach((g) => g.dispose());
      sharedAssets.borderMat.dispose();
      sharedAssets.topBorderMat.dispose();
      sharedAssets.shadowTex.dispose();
      sharedAssets.wedgeTex.dispose();
      sharedAssets.gridMaterial.dispose();
      sharedAssets.plumbGeo.dispose();
    };
  }, [sharedAssets]);

  // 2. Compute exact vertical tether touchdown on the top sheet for the focused node
  const focusNodeStatic =
    graph.nodes.find((n) => n.id === focusNodeId) ?? graph.nodes[0] ?? null;

  const verticalTetherLocalXZ = useMemo<[number, number] | null>(() => {
    if (!focusNodeStatic) return null;
    return stageXZToPaperLocal(
      focusNodeStatic.heroPos[0],
      focusNodeStatic.heroPos[2]
    );
  }, [focusNodeStatic]);

  // 3. Dynamic High-DPI 2-Column Top Paper Sheet Texture
  const maxAnisotropy = useMemo(
    () => Math.min(8, gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  const topPaperTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1200;
    renderPaperSheetCanvas(canvas, graph, focusNodeId, verticalTetherLocalXZ);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  }, [graph, focusNodeId, verticalTetherLocalXZ, maxAnisotropy]);

  useEffect(() => {
    return () => {
      topPaperTexture.dispose();
    };
  }, [topPaperTexture]);

  // 4. Build ultra-thin GPU-morphable 3D curved hairline ink TubeGeometries
  const graphGeometries = useMemo(() => {
    const nodeById = new Map<number, PaperNode>();
    graph.nodes.forEach((n) => nodeById.set(n.id, n));

    const peelGeos = new Map<number, THREE.TubeGeometry>();
    for (const node of graph.nodes) {
      // Skip curved peel for node 0 when it uses the signature vertical plumb line,
      // OR keep a delicate secondary curved thread for all non-focal nodes!
      const [lx, lz] = node.pageAnchorXZ;
      const ly = paperCurveY(lx, lz, 1.0);
      const anchor = paperLocalToStage(lx, ly, lz);
      const radius = node.isPrimary ? 0.0068 : 0.0046;
      const heroGeo = buildPeelTube(anchor, node.heroPos, radius);
      const clusterGeo = buildPeelTube(anchor, node.clusterPos, radius);
      peelGeos.set(node.id, createMorphTube(heroGeo, clusterGeo));
    }

    const edgeGeos = new Map<string, THREE.TubeGeometry>();
    for (const edge of graph.edges) {
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b) continue;
      const radius = edge.isPrimary ? 0.0062 : 0.0044;
      const heroGeo = buildEdgeTube(a.heroPos, b.heroPos, radius);
      const clusterGeo = buildEdgeTube(a.clusterPos, b.clusterPos, radius);
      edgeGeos.set(edge.id, createMorphTube(heroGeo, clusterGeo));
    }

    return { peelGeos, edgeGeos, nodeById };
  }, [graph]);

  useEffect(() => {
    return () => {
      graphGeometries.peelGeos.forEach((g) => g.dispose());
      graphGeometries.edgeGeos.forEach((g) => g.dispose());
    };
  }, [graphGeometries]);

  // Pre-allocated scratch vectors for 60fps zero-GC frame loop
  const scratchCamTarget = useMemo(() => new THREE.Vector3(), []);
  const scratchLookTarget = useMemo(() => new THREE.Vector3(), []);
  const scratchLookCurrent = useMemo(() => new THREE.Vector3(0.08, 0.72, 0), []);
  const scratchProj = useMemo(() => new THREE.Vector3(), []);
  const scratchNodePos = useMemo(() => new THREE.Vector3(), []);
  const pillSizesRef = useRef<Map<number, { w: number; h: number }>>(new Map());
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

  // Measure rendered DOM pill dimensions once per graph update (never inside useFrame)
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
    });
    return () => cancelAnimationFrame(raf);
  }, [graph.key, labelElsRef]);

  // Camera keyframes across [0: Hero, 1: Capture, 2: Connect, 3: Learn, 4: Master]
  // Hero angle framed closely on preview-1-paper-thought.jpg with clean breathing room above bottom citation bar
  const CAM_KEYS = useMemo(
    () => [
      { pos: [0.3, 2.74, 7.95] as const, look: [0.14, 0.42, 0.0] as const },
      { pos: [0.16, 3.05, 7.05] as const, look: [0.04, 0.02, 0.0] as const },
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

    // Chapter morph blend factors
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

    const focusNode =
      graphGeometries.nodeById.get(focusNodeId) ?? graph.nodes[0];

    let targetCamX = THREE.MathUtils.lerp(keyA.pos[0], keyB.pos[0], segT);
    let targetCamY = THREE.MathUtils.lerp(keyA.pos[1], keyB.pos[1], segT);
    let targetCamZ = THREE.MathUtils.lerp(keyA.pos[2], keyB.pos[2], segT);

    let lookX = THREE.MathUtils.lerp(keyA.look[0], keyB.look[0], segT);
    let lookY = THREE.MathUtils.lerp(keyA.look[1], keyB.look[1], segT);
    const lookZ = THREE.MathUtils.lerp(keyA.look[2], keyB.look[2], segT);

    const learnWeight = Math.max(0, 1 - Math.abs(ch - 3.0));
    if (focusNode && learnWeight > 0.01) {
      const nx = THREE.MathUtils.lerp(
        focusNode.heroPos[0],
        focusNode.clusterPos[0],
        connectBlend
      );
      const ny = THREE.MathUtils.lerp(
        focusNode.heroPos[1],
        focusNode.clusterPos[1],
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
    targetCamX = targetCamX * zoomScale + ctrl.pointerX * 0.22;
    targetCamY = targetCamY * zoomScale + ctrl.pointerY * 0.14;
    targetCamZ = targetCamZ * zoomScale;

    scratchCamTarget.set(targetCamX, targetCamY, targetCamZ);
    scratchLookTarget.set(lookX, lookY, lookZ);

    const damp = 1 - Math.exp(-6.5 * dt);
    state.camera.position.lerp(scratchCamTarget, damp);
    scratchLookCurrent.lerp(scratchLookTarget, damp);
    state.camera.lookAt(scratchLookCurrent);

    // 2. Gentle idle museum turn + user orbit drag
    if (rigRef.current) {
      const idleYaw = ctrl.paused ? 0 : Math.sin(elapsed * 0.28) * 0.038;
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

    // 3. Fan out the 9 sculpted paper sheets during Chapter 01 (Capture)
    for (let i = 0; i < SHEET_SPECS.length; i++) {
      const sheetGrp = sheetRefs.current[i];
      if (!sheetGrp) continue;
      const spec = SHEET_SPECS[i];
      const fanY = -i * captureBlend * 0.095;
      sheetGrp.position.y = THREE.MathUtils.lerp(
        sheetGrp.position.y,
        spec.oy + fanY,
        damp * 1.2
      );
      sheetGrp.position.x = spec.ox - i * captureBlend * 0.018;
      sheetGrp.position.z = spec.oz + i * captureBlend * 0.015;
      sheetGrp.rotation.y = spec.rotY + i * captureBlend * 0.008;
      sheetGrp.rotation.z = -i * captureBlend * 0.012;
    }

    // 4. Vermilion scan hairline sweep in Chapter 01 (Capture)
    if (scanBarRef.current) {
      scanBarRef.current.visible = captureBlend > 0.28;
      if (scanBarRef.current.visible) {
        const rawScan =
          scrollStateRef.current.scanProgress > 0.01
            ? scrollStateRef.current.scanProgress
            : (Math.sin(elapsed * 1.4) + 1) * 0.5;
        const zPos = THREE.MathUtils.lerp(-1.25, 1.25, rawScan);
        scanBarRef.current.position.set(
          0,
          paperCurveY(0, zPos, 1.0) + 0.045,
          zPos
        );
      }
    }

    // 5. Update 3D pearls & GPU morph weights on hairline ink threads
    for (const node of graph.nodes) {
      const grp = nodeGroupRefs.current.get(node.id);
      if (grp) {
        const bob = ctrl.paused
          ? 0
          : Math.sin(elapsed * 1.05 + node.id * 1.7) * 0.022;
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
        const targetScale = isFocused ? 1.1 : 1.0;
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

    // 6. Signature straight vertical vermilion citation tether from focal sphere to paper surface
    if (focusNode && plumbLineRef.current && plumbDotRef.current) {
      const focusGrp = nodeGroupRefs.current.get(focusNode.id);
      if (focusGrp) {
        const fx = focusGrp.position.x;
        const fy = focusGrp.position.y;
        const fz = focusGrp.position.z;

        const [plx, plz] = stageXZToPaperLocal(fx, fz);
        const pageTopY = PAPER_Y_BASE + paperCurveY(plx, plz, 1.0) + 0.012;
        const topAttachY = fy - focusNode.radius * 0.92;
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

    // 7. Project focal Source card (desktop) + minimal white concept tags with strict zero-overlap
    if (labelElsRef.current.size > 0) {
      const w = state.size.width;
      const h = state.size.height;
      const isCompact = w < 640;
      const maxVisibleLabels = isCompact ? 3 : 4;

      const placed: { left: number; right: number; top: number; bottom: number }[] =
        [];

      // Anchor floating `Source: Page X, Para Y` card beside the primary focal sphere on >= 640px
      const sourceEl = sourceBadgeElRef.current;
      if (sourceEl && focusNode) {
        if (isCompact) {
          sourceEl.style.opacity = "0";
          sourceEl.style.visibility = "hidden";
          sourceEl.style.pointerEvents = "none";
          sourceEl.style.transform = "translate3d(0px, 0px, 0)";
        } else {
          const fGrp = nodeGroupRefs.current.get(focusNode.id);
          if (fGrp) {
            fGrp.getWorldPosition(scratchNodePos);
            scratchNodePos.project(state.camera);
            const fx = (scratchNodePos.x * 0.5 + 0.5) * w;
            const fy = (-scratchNodePos.y * 0.5 + 0.5) * h;

            const badgeW = sourceEl.offsetWidth || 138;
            const badgeH = sourceEl.offsetHeight || 58;
            // Place cleanly to the right of the focal sphere (or left if sphere is near right edge)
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

            // Reserve Source card rect so no node tag pill ever overlaps it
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
      const focusNeighbors = focusNode?.neighbors ?? [];

      graph.nodes.forEach((node, idx) => {
        const grp = nodeGroupRefs.current.get(node.id);
        if (!grp) return;
        const isSelected = focusNode?.id === node.id;
        // On desktop, the focused node already carries the anchored `Source` card right beside it,
        // so keep its peers clean & airy like preview-1-paper-thought.jpg (while mobile shows selected pill)
        if (!isCompact && isSelected) {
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
        const neighborRank = focusNeighbors.indexOf(node.id);
        const priority = isSelected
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
      const gapX = isCompact ? 12 : 12;
      const gapY = isCompact ? 12 : 12;

      let keptCount = 0;
      for (let i = 0; i < buf.length; i++) {
        if (!buf[i].visible) continue;
        if (keptCount < maxVisibleLabels) {
          keptCount++;
        } else {
          buf[i].visible = false;
        }
      }

      // 6-pass 2D bounding-box relaxation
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

      // Strict greedy non-overlap acceptance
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
      {/* Studio museum daylight lighting: crisp warm key + rich spherical shading on pearls & stacked sheets */}
      <ambientLight intensity={0.56} color="#FFFDF9" />
      <hemisphereLight args={["#FFFFFF", "#D8D0C2", 1.22]} />
      <directionalLight position={[-4.2, 8.8, 5.2]} intensity={1.78} color="#FFFFFF" />
      <directionalLight position={[5.4, 4.6, 2.4]} intensity={0.76} color="#FFF9F0" />
      <pointLight position={[1.1, 2.5, 2.2]} intensity={0.32} color="#FFF4EE" distance={8} />

      {/* Faint diagonal 45° architectural drafting floor grid */}
      <mesh
        position={[0, -1.48, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={sharedAssets.gridMaterial}
      >
        <planeGeometry args={[16, 16]} />
      </mesh>

      {/* Soft grounded studio contact shadow directly under the stacked paper */}
      <mesh
        position={[-0.08, -1.46, 0.14]}
        rotation={[-Math.PI / 2, 0, STACK_ROT_Y]}
      >
        <planeGeometry args={[5.4, 4.3]} />
        <meshBasicMaterial
          map={sharedAssets.shadowTex}
          transparent
          depthWrite={false}
          opacity={0.95}
        />
      </mesh>

      {/* Main interactive sculptural rig */}
      <group ref={rigRef}>
        {/* 9-sheet sculpted warm-white cotton paper stack with upward curl & crisp edges */}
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
                    map={topPaperTexture}
                    emissiveMap={topPaperTexture}
                    color="#FFFFFF"
                    emissive="#FFFFFF"
                    emissiveIntensity={0.38}
                    roughness={0.84}
                    metalness={0.0}
                    side={THREE.DoubleSide}
                  />
                ) : (
                  <meshStandardMaterial
                    color={spec.color}
                    emissive="#F7F3EA"
                    emissiveIntensity={0.22}
                    roughness={0.88}
                    metalness={0.0}
                    side={THREE.DoubleSide}
                  />
                )}
              </mesh>

              {/* Soft shadow cast by curling top sheet onto sheet #2 for tangible airy depth */}
              {idx === 1 ? (
                <mesh
                  geometry={sharedAssets.sheetGeos[1]}
                  position={[0, 0.003, 0]}
                >
                  <meshBasicMaterial
                    map={sharedAssets.wedgeTex}
                    transparent
                    depthWrite={false}
                    opacity={0.88}
                  />
                </mesh>
              ) : null}

              {/* Crisp razor-thin paper edge border outlining every individual sheet */}
              <lineLoop
                geometry={sharedAssets.borderGeos[idx]}
                material={
                  idx === 0 ? sharedAssets.topBorderMat : sharedAssets.borderMat
                }
              />
            </group>
          ))}

          {/* Chapter 01 (Capture) vermilion scan hairline across the top sheet */}
          <group ref={scanBarRef} visible={false}>
            <mesh>
              <boxGeometry args={[3.72, 0.012, 0.022]} />
              <meshBasicMaterial color="#D9432B" />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.006, -0.08]}>
              <planeGeometry args={[3.68, 0.2]} />
              <meshBasicMaterial
                color="#D9432B"
                transparent
                opacity={0.14}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>

        {/* Ultra-thin delicate curved ink peel threads lifting off printed lines */}
        {graph.nodes.map((node) => {
          const geo = graphGeometries.peelGeos.get(node.id);
          if (!geo) return null;
          const isSelected = focusNodeId === node.id;
          // The focused node uses the signature razor-straight vertical vermilion plumb line!
          if (isSelected) return null;
          const isLinked =
            graphGeometries.nodeById
              .get(focusNodeId)
              ?.neighbors.includes(node.id) ?? false;
          const useVermilion = node.isPrimary || isLinked;
          const opacity = isLinked ? 0.86 : 0.48;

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
              <meshStandardMaterial
                color={useVermilion ? "#D9432B" : "#868178"}
                roughness={0.45}
                transparent
                opacity={opacity}
              />
            </mesh>
          );
        })}

        {/* Signature razor-straight vertical vermilion citation tether from focal sphere to highlighted sentence */}
        <mesh ref={plumbLineRef} geometry={sharedAssets.plumbGeo}>
          <meshBasicMaterial color="#D9432B" />
        </mesh>
        <mesh ref={plumbDotRef}>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshBasicMaterial color="#D9432B" />
        </mesh>
        <mesh ref={pulseBeadRef}>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshBasicMaterial color="#D9432B" />
        </mesh>

        {/* Ultra-thin architectural node-to-node constellation arcs */}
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
              <meshStandardMaterial
                color={touchesFocus ? "#D9432B" : "#8E8980"}
                roughness={0.48}
                transparent
                opacity={touchesFocus ? 0.88 : 0.42}
              />
            </mesh>
          );
        })}

        {/* Airy luminous frosted-pearl 3D nodes (spheres + floating pill capsules) */}
        {graph.nodes.map((node) => {
          const isSelected = focusNodeId === node.id;
          const isNeighbor =
            graphGeometries.nodeById
              .get(focusNodeId)
              ?.neighbors.includes(node.id) ?? false;
          const dimmed = !isSelected && !isNeighbor;

          return (
            <group
              key={`node-3d-${node.id}`}
              ref={(el) => {
                if (el) nodeGroupRefs.current.set(node.id, el);
                else nodeGroupRefs.current.delete(node.id);
              }}
              position={node.heroPos}
            >
              {/* Luminous milky frosted-pearl core */}
              <mesh
                rotation={
                  node.shape === "capsule" ? [0, 0, Math.PI / 2 - 0.14] : [0, 0, 0]
                }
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
                    args={[node.radius * 0.62, node.radius * 1.15, 14, 28]}
                  />
                ) : (
                  <sphereGeometry args={[node.radius, 36, 28]} />
                )}
                <meshPhysicalMaterial
                  color={isSelected ? "#FFFDFB" : dimmed ? "#F4F0E8" : "#FAF8F4"}
                  emissive={isSelected ? "#FBF2EE" : "#F3EFE6"}
                  emissiveIntensity={isSelected ? 0.2 : 0.12}
                  roughness={0.2}
                  metalness={0.0}
                  clearcoat={0.78}
                  clearcoatRoughness={0.16}
                  sheen={0.55}
                  sheenRoughness={0.28}
                  sheenColor="#FFFFFF"
                />
              </mesh>

              {/* Soft luminous alabaster outer rim glow */}
              <mesh
                scale={isSelected ? 1.15 : 1.07}
                rotation={
                  node.shape === "capsule" ? [0, 0, Math.PI / 2 - 0.14] : [0, 0, 0]
                }
              >
                {node.shape === "capsule" ? (
                  <capsuleGeometry
                    args={[node.radius * 0.62, node.radius * 1.15, 14, 24]}
                  />
                ) : (
                  <sphereGeometry args={[node.radius, 28, 20]} />
                )}
                <meshBasicMaterial
                  color={isSelected ? "#FCEBE5" : "#FFFFFF"}
                  transparent
                  opacity={isSelected ? 0.22 : 0.1}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}
