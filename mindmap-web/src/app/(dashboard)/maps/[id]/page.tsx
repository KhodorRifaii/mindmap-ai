"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { gsap } from "gsap";
import { Loader2, Boxes, Orbit } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import { useAuthStore } from "@/store/authStore";
import { useCollaboration } from "@/hooks/useCollaboration";
import { usePresence } from "@/hooks/usePresence";
import MapCanvas from "@/components/map/MapCanvas";
import RadialOrbitalMap from "@/components/map/RadialOrbitalMap";
import MapToolbar from "@/components/map/MapToolbar";
import NodeInfoPanel from "@/components/map/NodeInfoPanel";
import AiTutorPanel from "@/components/ai/AiTutorPanel";
import AddNodeModal from "@/components/map/AddNodeModal";
import PdfUploadModal from "@/components/map/PdfUploadModal";
import YoutubeImportModal from "@/components/map/YoutubeImportModal";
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
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [addNodeOpen, setAddNodeOpen] = useState(false);
  const [pdfOpen,     setPdfOpen]     = useState(false);
  const [youtubeOpen, setYoutubeOpen] = useState(false);
  const [inviteOpen,  setInviteOpen]  = useState(false);
  const [view,        setView]        = useState<"3d" | "orbital">("3d");
  const frameRef = useRef<HTMLDivElement>(null);

  const { setActiveMap, setNodes, setEdges, reset, nodes, edges, selectNode } = useMapStore();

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

  useEffect(() => {
    if (loading || error || !frameRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".editor-canvas", { opacity: 0 }, { opacity: 1, duration: .6, ease: "power2.out" });
      gsap.fromTo(".editor-chrome", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: "power3.out", delay: .15, clearProps: "opacity,transform" });
    }, frameRef);
    return () => ctx.revert();
  }, [loading, error]);

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 14, background: "#040308", borderRadius: 18 }}>
      <div style={{ position: "relative", width: 48, height: 48 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(139,92,246,.15)" }} />
        <Loader2 className="w-12 h-12 animate-spin" style={{ color: "rgba(167,139,250,.7)", position: "absolute", inset: 0 }} />
      </div>
      <span style={{ fontSize: ".75rem", color: "rgba(139,92,246,.45)", letterSpacing: ".05em" }}>Loading map…</span>
    </div>
  );

  if (error) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", background: "#040308", borderRadius: 18 }}>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.75)" }}>{error}</span>
    </div>
  );

  return (
    <div
      ref={frameRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: 18,
        border: "1px solid rgba(139,92,246,0.2)",
        background: "#040308",
        boxShadow: "0 0 0 1px rgba(0,0,0,.5), 0 24px 70px -20px rgba(124,58,237,.3), inset 0 1px 0 rgba(255,255,255,.04)",
      }}
    >
      <div className="editor-canvas" style={{ position: "absolute", inset: 0 }}>
        {view === "3d" ? (
          <MapCanvas />
        ) : (
          <RadialOrbitalMap nodes={nodes} edges={edges} onNodeSelect={(node) => selectNode(node)} />
        )}
      </div>

      <div style={{ position: "absolute", top: 0, left: 0, width: 200, height: 200, pointerEvents: "none", background: "radial-gradient(circle at top left, rgba(124,58,237,.16), transparent 70%)" }} />
      <div style={{ position: "absolute", bottom: 0, right: 0, width: 200, height: 200, pointerEvents: "none", background: "radial-gradient(circle at bottom right, rgba(34,211,238,.1), transparent 70%)" }} />

      <div
        className="editor-chrome"
        style={{
          position: "absolute", top: 16, right: 16, zIndex: 20,
          display: "inline-flex", alignItems: "center", gap: 4, padding: 4,
          borderRadius: 12, background: "rgba(4,3,8,.82)", border: "1px solid rgba(139,92,246,.2)",
          backdropFilter: "blur(16px)", boxShadow: "0 12px 32px -10px rgba(0,0,0,.6)",
        }}
      >
        <ViewBtn active={view === "3d"} onClick={() => setView("3d")} icon={Boxes} label="3D" />
        <ViewBtn active={view === "orbital"} onClick={() => setView("orbital")} icon={Orbit} label="Orbital" />
      </div>

      <div className="editor-chrome" style={{ display: "contents" }}>
        <MapToolbar
          mapId={mapId}
          onAddNode={()      => setAddNodeOpen(true)}
          onGenerateAI={()   => setPdfOpen(true)}
          onImportYoutube={() => setYoutubeOpen(true)}
          onInvite={()       => setInviteOpen(true)}
        />
      </div>
      <div className="editor-chrome" style={{ display: "contents" }}><NodeInfoPanel /></div>
      <div className="editor-chrome" style={{ display: "contents" }}><AiTutorPanel /></div>

      <CollabLayer mapId={mapId} />

      <AddNodeModal       open={addNodeOpen} mapId={mapId} onClose={() => setAddNodeOpen(false)} />
      <PdfUploadModal     open={pdfOpen}     mapId={mapId} onClose={() => setPdfOpen(false)} />
      <YoutubeImportModal open={youtubeOpen} mapId={mapId} onClose={() => setYoutubeOpen(false)} />
      <InviteModal        open={inviteOpen}  mapId={mapId} onClose={() => setInviteOpen(false)} />
    </div>
  );
}

function ViewBtn({ active, onClick, icon: Icon, label }: {
  active: boolean; onClick: () => void; icon: React.ElementType; label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
      style={active
        ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118" }
        : { background: "transparent", color: "rgba(196,181,253,.6)" }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(139,92,246,.14)"; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );
}