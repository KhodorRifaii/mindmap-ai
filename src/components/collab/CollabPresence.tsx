"use client";
import { motion, AnimatePresence } from "framer-motion";
import type { PresenceUser } from "@/lib/firebase/presence";

interface Props {
  users: PresenceUser[];
  selfId: string;
}

export default function CollabPresence({ users, selfId }: Props) {
  const others = users.filter((u) => u.userId !== selfId);
  if (others.length === 0) return null;

  const shown = others.slice(0, 5);
  const overflow = others.length - shown.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 bg-background/70 backdrop-blur-xl border border-border/60 rounded-full pl-3 pr-3.5 py-1.5 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.25)]"
    >
      <div className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {others.length} online
        </span>
      </div>

      <div className="h-4 w-px bg-border/70" />

      <div className="flex items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((user) => (
            <motion.div
              key={user.userId}
              layout
              initial={{ opacity: 0, scale: 0.4, x: -8 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.4, x: -8 }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              whileHover={{ y: -4, zIndex: 30, scale: 1.08 }}
              className="relative -ml-2 first:ml-0 group cursor-default"
              style={{ zIndex: 10 }}
            >
              <div
                className="rounded-full p-[2px] ring-1 ring-background/40 shadow-sm"
                style={{ backgroundColor: user.color }}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover bg-background"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-semibold">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-50 pointer-events-none">
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 28 }}
                  className="bg-foreground text-background text-xs font-medium px-2 py-1 rounded-md whitespace-nowrap shadow-md"
                >
                  {user.name}
                  <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-foreground" />
                </motion.div>
              </div>
            </motion.div>
          ))}

          {overflow > 0 && (
            <motion.div
              key="overflow"
              layout
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className="relative -ml-2 w-[26px] h-[26px] rounded-full bg-muted ring-1 ring-background/40 flex items-center justify-center text-[10px] font-semibold text-muted-foreground"
              style={{ zIndex: 5 }}
            >
              +{overflow}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}