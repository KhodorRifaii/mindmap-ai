"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, MessageSquare } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

export default function NodeInfoPanel() {
  const { selectedNode, selectNode, toggleAiPanel } = useMapStore();

  return (
    <AnimatePresence>
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="absolute right-4 top-4 bottom-4 w-72 bg-background/90 backdrop-blur-md border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h3 className="font-semibold text-sm truncate flex-1">{selectedNode.label}</h3>
            <button onClick={() => selectNode(null)}
              className="ml-2 p-1 rounded hover:bg-accent transition-colors shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Summary */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {selectedNode.summary ? (
              <p className="text-sm text-muted-foreground leading-relaxed">{selectedNode.summary}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No summary yet.</p>
            )}

            {selectedNode.aiGenerated && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="w-3 h-3" />
                AI-generated node
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="px-4 py-3 border-t border-border space-y-2">
            <button
              onClick={toggleAiPanel}
              className="w-full flex items-center justify-center gap-2 rounded-md bg-primary text-primary-foreground px-3 py-2 text-xs font-medium hover:bg-primary/90 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Ask AI about this node
            </button>
            <button className="w-full flex items-center justify-center gap-2 rounded-md border border-input px-3 py-2 text-xs font-medium hover:bg-accent transition-colors">
              <MessageSquare className="w-3.5 h-3.5" />
              Add comment
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}