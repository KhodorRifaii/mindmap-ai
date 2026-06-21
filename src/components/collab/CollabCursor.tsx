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
      <div
        className="absolute -inset-2 rounded-full blur-md opacity-30"
        style={{ backgroundColor: user.color }}
      />

      <svg
        width="20"
        height="24"
        viewBox="0 0 20 24"
        fill="none"
        className="relative drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
      >
        <path
          d="M2.5 1.8 L2.5 18.2 L7 13.6 L10.4 21.5 L13 20.4 L9.7 12.7 L16.2 12.7 Z"
          fill={user.color}
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      <motion.div
        className="relative ml-3.5 -mt-1 inline-flex items-center text-white text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap shadow-sm backdrop-blur-sm"
        style={{
          backgroundColor: user.color,
          boxShadow: `0 4px 14px -2px ${user.color}66`,
        }}
        initial={{ opacity: 0, x: -4, scale: 0.9 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ delay: 0.05, type: "spring", stiffness: 400, damping: 28 }}
      >
        <motion.span
          className="mr-1.5 h-1.5 w-1.5 rounded-full bg-white/90"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
        {user.name}
      </motion.div>
    </motion.div>
  );
}