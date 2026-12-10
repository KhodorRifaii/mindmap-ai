"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useAnimationFrame,
  type MotionValue,
} from "framer-motion";

type OrbitNode = { radius: number; phase: number; size: number; variant: "violet" | "cyan" };

const ORBIT_NODES: OrbitNode[] = [
  { radius: 15, phase: 0, size: 5, variant: "cyan" },
  { radius: 15, phase: Math.PI / 2, size: 5, variant: "violet" },
  { radius: 15, phase: Math.PI, size: 5, variant: "violet" },
  { radius: 15, phase: (3 * Math.PI) / 2, size: 5, variant: "cyan" },
];

const CENTER_SIZE = 13;
const CENTER_ACTIVE_SIZE = 17;
const CENTER_PRESSED_SIZE = 10;

const PALETTE = {
  violet: {
    fill: "radial-gradient(circle at 35% 30%, #c4b5fd 0%, #a78bfa 30%, #7c3aed 65%, #5b21b6 100%)",
    glow: "0 0 10px rgba(139,92,246,0.75), 0 0 22px rgba(139,92,246,0.35)",
    bond: "rgba(167,139,250,0.55)",
  },
  cyan: {
    fill: "radial-gradient(circle at 35% 30%, #a5f3fc 0%, #67e8f9 30%, #06b6d4 65%, #0e7490 100%)",
    glow: "0 0 10px rgba(34,211,238,0.75), 0 0 22px rgba(34,211,238,0.35)",
    bond: "rgba(34,211,238,0.55)",
  },
} as const;

const PAPER_PUBLIC_ROUTES = new Set([
  "/",
  "/how-it-works",
  "/features",
  "/login",
  "/register",
  "/forgot-password",
]);

export default function CustomCursor() {
  const pathname = usePathname();
  if (
    !pathname ||
    PAPER_PUBLIC_ROUTES.has(pathname) ||
    pathname.startsWith("/preview")
  ) {
    return null;
  }
  return <CustomCursorActive />;
}

function CustomCursorActive() {
  const [hidden, setHidden] = useState(true);
  const [active, setActive] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mounted, setMounted] = useState(false);

  const activeRef = useRef(false);
  const isCoarse = useRef(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);

  const ringX = useSpring(x, { stiffness: 260, damping: 26, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 260, damping: 26, mass: 0.5 });

  const trailX = useSpring(x, { stiffness: 120, damping: 24, mass: 0.9 });
  const trailY = useSpring(y, { stiffness: 120, damping: 24, mass: 0.9 });

  const angle = useMotionValue(0);
  const orbitScale = useSpring(1, { stiffness: 260, damping: 22 });

  useEffect(() => {
    activeRef.current = active;
    orbitScale.set(active ? 1.55 : pressed ? 0.75 : 1);
  }, [active, pressed, orbitScale]);

  useAnimationFrame((t) => {
    const speed = activeRef.current ? 0.0011 : 0.00045;
    angle.set(t * speed);
  });

  useEffect(() => {
    isCoarse.current = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse.current) return;
    setMounted(true);

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHidden(false);

      const el = e.target as HTMLElement;
      setActive(!!el.closest('a, button, [role="button"], input, select, textarea, label'));
    };

    const leave = () => setHidden(true);
    const down = () => setPressed(true);
    const up = () => setPressed(false);

    window.addEventListener("mousemove", move);
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    document.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
      document.removeEventListener("mouseleave", leave);
    };
  }, [x, y]);

  if (!mounted) return null;

  return (
    <>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9997] h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full blur-lg"
        style={{
          x: trailX,
          y: trailY,
          background: "radial-gradient(circle, rgba(139,92,246,0.45), rgba(34,211,238,0) 70%)",
          opacity: hidden ? 0 : active ? 0.8 : 0.45,
        }}
        transition={{ opacity: { duration: 0.3 } }}
      />

      <svg className="pointer-events-none fixed inset-0 z-[9998] h-full w-full" style={{ opacity: hidden ? 0 : 1 }}>
        {ORBIT_NODES.map((n, i) => (
          <Bond key={i} centerX={ringX} centerY={ringY} angle={angle} node={n} active={active} color={PALETTE[n.variant].bond} />
        ))}
      </svg>

      {ORBIT_NODES.map((n, i) => (
        <OrbitDot key={i} centerX={ringX} centerY={ringY} angle={angle} node={n} scale={orbitScale} palette={PALETTE[n.variant]} />
      ))}

      <CenterAtom x={ringX} y={ringY} active={active} pressed={pressed} hidden={hidden} />
    </>
  );
}

interface CenterAtomProps {
  x: MotionValue<number>;
  y: MotionValue<number>;
  active: boolean;
  pressed: boolean;
  hidden: boolean;
}

function CenterAtom({ x, y, active, pressed, hidden }: CenterAtomProps) {
  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full"
      style={{
        x,
        y,
        background: PALETTE.violet.fill,
        boxShadow: active
          ? "0 0 16px rgba(139,92,246,0.85), 0 0 34px rgba(34,211,238,0.35), inset -1px -1px 3px rgba(0,0,0,0.35)"
          : "0 0 12px rgba(139,92,246,0.6), inset -1px -1px 3px rgba(0,0,0,0.35)",
        opacity: hidden ? 0 : 1,
      }}
      animate={{
        width: pressed ? CENTER_PRESSED_SIZE : active ? CENTER_ACTIVE_SIZE : CENTER_SIZE,
        height: pressed ? CENTER_PRESSED_SIZE : active ? CENTER_ACTIVE_SIZE : CENTER_SIZE,
      }}
      transition={{ type: "spring", stiffness: 400, damping: 26, opacity: { duration: 0.25 } }}
    />
  );
}

interface OrbitDotProps {
  centerX: MotionValue<number>;
  centerY: MotionValue<number>;
  angle: MotionValue<number>;
  node: OrbitNode;
  scale: MotionValue<number>;
  palette: (typeof PALETTE)[OrbitNode["variant"]];
}

function OrbitDot({ centerX, centerY, angle, node, scale, palette }: OrbitDotProps) {
  const px = useTransform([centerX, angle, scale], ([cx, a, s]: number[]) => cx + Math.cos(a + node.phase) * node.radius * s);
  const py = useTransform([centerY, angle, scale], ([cy, a, s]: number[]) => cy + Math.sin(a + node.phase) * node.radius * s);

  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full"
      style={{
        x: px,
        y: py,
        width: node.size,
        height: node.size,
        background: palette.fill,
        boxShadow: palette.glow,
      }}
    />
  );
}

interface BondProps {
  centerX: MotionValue<number>;
  centerY: MotionValue<number>;
  angle: MotionValue<number>;
  node: OrbitNode;
  active: boolean;
  color: string;
}

function Bond({ centerX, centerY, angle, node, active, color }: BondProps) {
  const x2 = useTransform([centerX, angle], ([cx, a]: number[]) => cx + Math.cos(a + node.phase) * node.radius);
  const y2 = useTransform([centerY, angle], ([cy, a]: number[]) => cy + Math.sin(a + node.phase) * node.radius);

  return (
    <motion.line
      x1={centerX}
      y1={centerY}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={active ? 1.6 : 1}
      strokeLinecap="round"
    />
  );
}