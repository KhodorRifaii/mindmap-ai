"use client";

import { motion } from "framer-motion";
import type { PresenceUser } from "@/lib/firebase/presence";

interface Props {
  user:    PresenceUser;
  screenX: number;
  screenY: number;
}

export default function CollabCursor({ user, screenX, screenY }: Props) {
  return (
    <motion.div
      className="absolute pointer-events-none z-50"
      animate={{ x: screenX, y: screenY }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
        <path
          d="M0 0L0 16L4.5 12L7.5 19L9.5 18L6.5 11L12 11L0 0Z"
          fill={user.color}
          stroke="white"
          strokeWidth="1"
        />
      </svg>
      <div
        className="ml-3 -mt-1 text-white text-xs px-1.5 py-0.5 rounded font-medium whitespace-nowrap"
        style={{ backgroundColor: user.color }}
      >
        {user.name}
      </div>
    </motion.div>
  );
}