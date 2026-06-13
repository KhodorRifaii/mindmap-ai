"use client";

import { useState } from "react";
import { useMaps } from "@/hooks/useMap";
import MapCard from "@/components/map/MapCard";
import CreateMapModal from "@/components/map/CreateMapModal";
import { Plus, Loader2 } from "lucide-react";

export default function MapsPage() {
  const { maps, isLoading, createMap, deleteMap } = useMaps();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My Maps</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {maps.length} {maps.length === 1 ? "map" : "maps"}
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New map
        </button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : maps.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-16 text-center">
          <p className="text-muted-foreground text-sm">No maps yet — create your first one.</p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-3 text-sm font-medium hover:underline"
          >
            Create a map →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {maps.map((map) => (
            <MapCard key={map.id} map={map} onDelete={deleteMap} />
          ))}
        </div>
      )}

      <CreateMapModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={createMap}
      />
    </div>
  );
}