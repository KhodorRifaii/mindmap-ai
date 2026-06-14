"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { PresenceUser } from "@/lib/firebase/presence";

interface Props {
  users:   PresenceUser[];
  selfId:  string;
}

export default function CollabPresence({ users, selfId }: Props) {
  const others = users.filter((u) => u.userId !== selfId);
  if (others.length === 0) return null;

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-background/80 backdrop-blur-md border border-border rounded-full px-3 py-1.5 shadow-lg">
      <span className="text-xs text-muted-foreground mr-1.5">
        {others.length} online
      </span>
      <AnimatePresence>
        {others.slice(0, 5).map((user) => (
          <motion.div
            key={user.userId}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            title={user.name}
            className="relative group"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-6 h-6 rounded-full border-2 object-cover"
                style={{ borderColor: user.color }}
              />
            ) : (
              <div
                className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-white text-xs font-semibold"
                style={{ backgroundColor: user.color, borderColor: user.color }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            {/* Tooltip */}
            <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:block z-50">
              <div className="bg-foreground text-background text-xs px-2 py-1 rounded whitespace-nowrap">
                {user.name}
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {others.length > 5 && (
        <span className="text-xs text-muted-foreground ml-1">+{others.length - 5}</span>
      )}
    </div>
  );
}