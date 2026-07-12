"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export default function CustomCursor() {
  const [hidden, setHidden] = useState(true);
  const [active, setActive] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mounted, setMounted] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);

  const ringX = useSpring(x, { stiffness: 350, damping: 32, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 350, damping: 32, mass: 0.6 });

  const trailX = useSpring(x, { stiffness: 140, damping: 26, mass: 0.9 });
  const trailY = useSpring(y, { stiffness: 140, damping: 26, mass: 0.9 });

  const velX = useRef(0);
  const velY = useRef(0);
  const lastX = useRef(0);
  const lastY = useRef(0);
  const rotation = useMotionValue(0);
  const stretch = useMotionValue(1);

  const isCoarse = useRef(false);

  useEffect(() => {
    isCoarse.current = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse.current) return;
    setMounted(true);

    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHidden(false);

      const dx = e.clientX - lastX.current;
      const dy = e.clientY - lastY.current;
      lastX.current = e.clientX;
      lastY.current = e.clientY;
      velX.current = dx;
      velY.current = dy;

      const speed = Math.min(Math.sqrt(dx * dx + dy * dy), 40);
      if (speed > 2) {
        rotation.set((Math.atan2(dy, dx) * 180) / Math.PI);
        stretch.set(1 + speed / 55);
      } else {
        stretch.set(1);
      }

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
  }, [x, y, rotation, stretch]);

  const scaleX = useTransform(stretch, (s) => (active ? 1 : s));
  const scaleY = useTransform(stretch, (s) => (active ? 1 : 2 - s));

  if (!mounted) return null;

  return (
    <>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9998] h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
        style={{
          x: trailX,
          y: trailY,
          background: "radial-gradient(circle, rgba(167,139,250,0.55), rgba(34,211,238,0) 70%)",
          opacity: hidden ? 0 : active ? 0.9 : 0.5,
        }}
        transition={{ opacity: { duration: 0.3 } }}
      />

      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-difference"
        style={{
          x,
          y,
          rotate: rotation,
          scaleX,
          scaleY,
          background: "#ffffff",
          opacity: hidden ? 0 : 1,
        }}
        animate={{ scale: pressed ? 0.7 : active ? 0.4 : 1 }}
        transition={{ scale: { type: "spring", stiffness: 500, damping: 28 }, opacity: { duration: 0.25 } }}
      />

      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          x: ringX,
          y: ringY,
          opacity: hidden ? 0 : 1,
          border: "1.5px solid",
          borderColor: active ? "#22d3ee" : "rgba(167,139,250,0.6)",
          boxShadow: active
            ? "0 0 18px 2px rgba(34,211,238,0.45), inset 0 0 10px rgba(34,211,238,0.2)"
            : "0 0 10px rgba(167,139,250,0.18)",
        }}
        animate={{
          width: pressed ? 26 : active ? 48 : 32,
          height: pressed ? 26 : active ? 48 : 32,
          borderWidth: active ? 2 : 1.5,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 24, opacity: { duration: 0.25 } }}
      />
    </>
  );
}