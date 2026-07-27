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
  const glowRef  = useRef<HTMLDivElement>(null);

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
      gsap.fromTo(".editor-canvas", { opacity: 0, scale: 1.015 }, { opacity: 1, scale: 1, duration: .8, ease: "power2.out" });
      gsap.fromTo(".editor-chrome", { opacity: 0, y: 12, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .6, stagger: .08, ease: "power3.out", delay: .18, clearProps: "opacity,transform,filter" });
      gsap.fromTo(".editor-vignette", { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power2.out" });
    }, frameRef);
    return () => ctx.revert();
  }, [loading, error]);

  useEffect(() => {
    const el = frameRef.current;
    const glow = glowRef.current;
    if (!el || !glow) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        glow.style.setProperty("--mx", `${e.clientX - r.left}px`);
        glow.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    el.addEventListener("mousemove", onMove);
    return () => { el.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, [loading, error]);

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 18, background: "radial-gradient(120% 120% at 50% 0%, #0a0618 0%, #040308 60%)", borderRadius: 18 }}>
      <div style={{ position: "relative", width: 56, height: 56 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid rgba(139,92,246,.12)" }} />
        <div style={{ position: "absolute", inset: -6, borderRadius: "50%", background: "conic-gradient(from 0deg, transparent, rgba(167,139,250,.5), transparent 60%)", animation: "editorSpin 1.4s linear infinite", maskImage: "radial-gradient(closest-side, transparent 66%, #000 68%)", WebkitMaskImage: "radial-gradient(closest-side, transparent 66%, #000 68%)" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 16px 2px rgba(167,139,250,.6)" }} />
        </div>
      </div>
      <span style={{ fontSize: ".72rem", color: "rgba(167,139,250,.5)", letterSpacing: ".18em", textTransform: "uppercase" }}>Loading map</span>
      <style>{`@keyframes editorSpin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error) return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center", justifyContent: "center", height: "100%", background: "radial-gradient(120% 120% at 50% 0%, #180810 0%, #040308 60%)", borderRadius: 18 }}>
      <div style={{ width: 44, height: 44, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(248,113,113,.08)", border: "1px solid rgba(248,113,113,.2)" }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#f87171", boxShadow: "0 0 12px 2px rgba(248,113,113,.5)" }} />
      </div>
      <span style={{ fontSize: ".85rem", color: "rgba(248,113,113,.8)" }}>{error}</span>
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
        border: "1px solid rgba(139,92,246,0.22)",
        background: "#040308",
        boxShadow: "0 0 0 1px rgba(0,0,0,.5), 0 32px 90px -28px rgba(124,58,237,.4), inset 0 1px 0 rgba(255,255,255,.05)",
      }}
    >
      <div
        ref={glowRef}
        className="editor-vignette"
        style={{
          position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none", opacity: 0,
          background: "radial-gradient(340px circle at var(--mx,50%) var(--my,30%), rgba(124,58,237,.1), transparent 70%)",
          transition: "background .12s linear",
        }}
      />

      <div className="editor-canvas" style={{ position: "absolute", inset: 0 }}>
        {view === "3d" ? (
          <MapCanvas />
        ) : (
          <RadialOrbitalMap nodes={nodes} edges={edges} onNodeSelect={(node) => selectNode(node)} />
        )}
      </div>

      <div className="editor-vignette" style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none", boxShadow: "inset 0 0 140px 20px rgba(4,3,8,.7)", borderRadius: 18 }} />
      <div className="editor-vignette" style={{ position: "absolute", top: 0, left: 0, width: 240, height: 240, pointerEvents: "none", background: "radial-gradient(circle at top left, rgba(124,58,237,.2), transparent 70%)" }} />
      <div className="editor-vignette" style={{ position: "absolute", bottom: 0, right: 0, width: 240, height: 240, pointerEvents: "none", background: "radial-gradient(circle at bottom right, rgba(34,211,238,.13), transparent 70%)" }} />
      <div className="editor-vignette" style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none", opacity: .04, mixBlendMode: "soft-light", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div
        className="editor-chrome"
        style={{
          position: "absolute", top: 16, right: 16, zIndex: 20,
          display: "inline-flex", alignItems: "center", gap: 4, padding: 4,
          borderRadius: 14, background: "rgba(6,4,12,.72)", border: "1px solid rgba(139,92,246,.24)",
          backdropFilter: "blur(18px) saturate(140%)", WebkitBackdropFilter: "blur(18px) saturate(140%)",
          boxShadow: "0 14px 38px -12px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.06)",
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
      className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold"
      style={{
        position: "relative",
        transition: "color .25s, background .25s, box-shadow .25s, transform .2s",
        transform: "translateZ(0)",
        ...(active
          ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", boxShadow: "0 6px 20px -6px rgba(167,139,250,.6), inset 0 1px 0 rgba(255,255,255,.4)" }
          : { background: "transparent", color: "rgba(196,181,253,.6)" }),
      }}
      onMouseEnter={(e) => { if (!active) { e.currentTarget.style.background = "rgba(139,92,246,.16)"; e.currentTarget.style.color = "rgba(224,213,255,.9)"; } }}
      onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; } }}
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );
}