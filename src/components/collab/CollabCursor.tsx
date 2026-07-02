"use client";

import { motion } from "framer-motion";
import type { PresenceUser } from "@/lib/firebase/presence";

interface Props {
  user: PresenceUser;
  screenX: number;
  screenY: number;
}

export default function CollabCursor({ user, screenX, screenY }: Props) {
  return (
    <motion.div
      className="absolute left-0 top-0 pointer-events-none z-50 will-change-transform"
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ x: screenX, y: screenY, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{
        x: { type: "spring", stiffness: 700, damping: 45, mass: 0.6 },
        y: { type: "spring", stiffness: 700, damping: 45, mass: 0.6 },
        opacity: { duration: 0.15 },
        scale: { type: "spring", stiffness: 500, damping: 30 },
      }}
    >
      <motion.div
        className="absolute rounded-full blur-lg"
        style={{ inset: -10, backgroundColor: user.color }}
        animate={{ opacity: [0.18, 0.34, 0.18], scale: [1, 1.15, 1] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative">
        <svg
          width="22"
          height="26"
          viewBox="0 0 20 24"
          fill="none"
          className="relative"
          style={{ filter: `drop-shadow(0 2px 6px rgba(0,0,0,0.35)) drop-shadow(0 0 8px ${user.color}55)` }}
        >
          <path
            d="M2.5 1.8 L2.5 18.2 L7 13.6 L10.4 21.5 L13 20.4 L9.7 12.7 L16.2 12.7 Z"
            fill={user.color}
            stroke="white"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M2.5 1.8 L2.5 10 L6 6.5 Z"
            fill="rgba(255,255,255,0.35)"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <motion.div
        className="relative ml-3.5 -mt-1 inline-flex items-center text-xs px-2.5 py-1 rounded-full font-semibold whitespace-nowrap"
        style={{
          background: `linear-gradient(120deg, ${user.color}, ${user.color}cc)`,
          color: "#fff",
          border: "1px solid rgba(255,255,255,0.18)",
          boxShadow: `0 6px 18px -4px ${user.color}88, inset 0 1px 0 rgba(255,255,255,0.25)`,
        }}
        initial={{ opacity: 0, x: -4, scale: 0.9 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ delay: 0.05, type: "spring", stiffness: 400, damping: 28 }}
      >
        <motion.span
          className="mr-1.5 h-1.5 w-1.5 rounded-full bg-white"
          animate={{ opacity: [0.45, 1, 0.45], scale: [1, 1.25, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          style={{ boxShadow: "0 0 6px rgba(255,255,255,0.8)" }}
        />
        {user.name}
      </motion.div>
    </motion.div>
  );
}