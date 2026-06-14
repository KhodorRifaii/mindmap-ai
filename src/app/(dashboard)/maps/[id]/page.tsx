"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import { useAuthStore } from "@/store/authStore";
import { useCollaboration } from "@/hooks/useCollaboration";
import { usePresence } from "@/hooks/usePresence";
import MapCanvas from "@/components/map/MapCanvas";
import MapToolbar from "@/components/map/MapToolbar";
import NodeInfoPanel from "@/components/map/NodeInfoPanel";
import AiTutorPanel from "@/components/ai/AiTutorPanel";
import AddNodeModal from "@/components/map/AddNodeModal";
import PdfUploadModal from "@/components/map/PdfUploadModal";
import CollabPresence from "@/components/collab/CollabPresence";
import InviteModal from "@/components/collab/InviteModal";
import type { KnowledgeMap } from "@/types/map";

function CollabLayer({ mapId }: { mapId: string }) {
  const { user } = useAuthStore();
  if (!user) return null;

  const { onlineUsers } = usePresence(
    mapId,
    user.id,
    user.user_metadata?.full_name ?? user.email ?? "User",
    user.user_metadata?.avatar_url ?? null,
  );

  useCollaboration(mapId, user.id);

  return <CollabPresence users={onlineUsers} selfId={user.id} />;
}

export default function MapEditorPage() {
  const params  = useParams<{ id: string }>();
  const mapId   = params.id;

  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);
  const [addNodeOpen,   setAddNodeOpen]   = useState(false);
  const [pdfOpen,       setPdfOpen]       = useState(false);
  const [inviteOpen,    setInviteOpen]    = useState(false);

  const { setActiveMap, setNodes, setEdges, reset } = useMapStore();

  useEffect(() => {
    reset();
    fetch(`/api/maps/${mapId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        const map: KnowledgeMap = data.map;
        setActiveMap(map);
        setNodes(map.nodes ?? []);
        setEdges(map.edges ?? []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    return () => reset();
  }, [mapId]);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center h-full text-destructive text-sm">{error}</div>
  );

  return (
    <div className="relative w-full h-full overflow-hidden rounded-xl border border-border">
      <MapCanvas />

      <MapToolbar
        mapId={mapId}
        onAddNode={()     => setAddNodeOpen(true)}
        onGenerateAI={()  => setPdfOpen(true)}
        onInvite={()      => setInviteOpen(true)}
      />

      <NodeInfoPanel />
      <AiTutorPanel />

      <CollabLayer mapId={mapId} />

      <AddNodeModal  open={addNodeOpen} mapId={mapId} onClose={() => setAddNodeOpen(false)} />
      <PdfUploadModal open={pdfOpen}    mapId={mapId} onClose={() => setPdfOpen(false)} />
      <InviteModal   open={inviteOpen}  mapId={mapId} onClose={() => setInviteOpen(false)} />
    </div>
  );
}