"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import * as THREE from "three";
import { Loader2, Search, GitFork, Globe, Users } from "lucide-react";

/* ─── types ───────────────────────────────────────────────────────── */
type PublicMap = {
  id: string;
  title: string;
  description: string | null;
  nodeCount: number;
  collaborators: number;
  ownerName: string;
  ownerAvatar: string | null;
  updatedAt: string;
};

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ─── shared Three.js node-field background ───────────────────────── */
function useDiscoverBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const inited = useRef(false);
  useEffect(() => {
    if (inited.current || !canvasRef.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    inited.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x050410, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050410, 0.032);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 18);

    const rand = makeRng(31);
    const N = 42;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 3 + rand() * 9;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.2, 0.8, 0.65);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.5)
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.07 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pPos = new Float32Array(350 * 3);
    for (let i = 0; i < 350; i++) {
      pPos[i * 3] = (rand() - 0.5) * 42;
      pPos[i * 3 + 1] = (rand() - 0.5) * 42;
      pPos[i * 3 + 2] = (rand() - 0.5) * 42;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.22 }));
    scene.add(parts);

    let mx = 0, my = 0, tx = 0, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      tx += (mx * 0.4 - tx) * 0.04; ty += (-my * 0.25 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
      angle += 0.0008;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.07;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.15 * Math.sin(t + nPh[i]));
        nMats[i].opacity = 0.3 + 0.25 * Math.sin(t * 0.8 + nPh[i]);
      });
      parts.rotation.y = t * 0.005;
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      renderer.dispose();
      inited.current = false;
    };
  }, [canvasRef]);
}

const border = "rgba(139,92,246,.14)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

/* ─── map card ────────────────────────────────────────────────────── */
function DiscoverCard({ map, onFork, forking }: { map: PublicMap; onFork: (id: string) => void; forking: boolean }) {
  const initials = map.ownerName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div
      data-disc-card
      style={{
        opacity: 0,
        borderRadius: 16,
        border: `1px solid ${border}`,
        background: "rgba(255,255,255,.03)",
        backdropFilter: "blur(8px)",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        transition: "border-color .2s, transform .2s",
      }}
      onMouseEnter={(e) => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.32)", duration: .25 })}
      onMouseLeave={(e) => gsap.to(e.currentTarget, { y: 0, borderColor: border, duration: .3 })}
    >
      <h3 style={{ fontSize: ".95rem", fontWeight: 700, color: "#f0ebff", letterSpacing: "-.01em" }}>{map.title}</h3>
      <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.45)", marginTop: ".35rem", lineHeight: 1.5, minHeight: "2.25rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {map.description || "No description provided."}
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: ".85rem", fontSize: ".7rem", color: "rgba(196,181,253,.4)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Globe className="w-3 h-3" /> {map.nodeCount} nodes
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Users className="w-3 h-3" /> {map.collaborators}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {map.ownerAvatar ? (
            <img src={map.ownerAvatar} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", fontWeight: 700, color: "#0a0118" }}>
              {initials}
            </div>
          )}
          <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.5)" }}>{map.ownerName}</span>
        </div>

        <button
          onClick={() => onFork(map.id)}
          disabled={forking}
          style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 8, padding: ".35rem .7rem", fontSize: ".72rem", fontWeight: 600, color: "#a78bfa", background: "rgba(139,92,246,.1)", border: `1px solid ${border}`, cursor: forking ? "default" : "pointer", opacity: forking ? .5 : 1, transition: "all .2s" }}
          onMouseEnter={(e) => { if (!forking) e.currentTarget.style.background = "rgba(139,92,246,.2)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.1)"; }}
        >
          {forking ? <Loader2 className="w-3 h-3 animate-spin" /> : <GitFork className="w-3 h-3" />}
          Fork
        </button>
      </div>
    </div>
  );
}

/* ─── page ────────────────────────────────────────────────────────── */
export default function DiscoverPage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useDiscoverBackground(canvasRef);

  const [maps,    setMaps]    = useState<PublicMap[]>([]);
  const [loading, setLoading] = useState(true);
  const [query,   setQuery]   = useState("");
  const [sort,    setSort]    = useState<"recent" | "popular">("recent");
  const [forkingId, setForkingId] = useState<string | null>(null);

  const fetchMaps = useCallback(async (q: string, s: string) => {
    setLoading(true);
    try {
      const res  = await fetch(`/api/discover?q=${encodeURIComponent(q)}&sort=${s}`);
      const data = await res.json();
      setMaps(data.maps ?? []);
    } catch {
      setMaps([]);
    }
    setLoading(false);
  }, []);

  // initial load + react to sort changes
  useEffect(() => { fetchMaps(query, sort); /* eslint-disable-next-line */ }, [sort]);

  // debounced search
  useEffect(() => {
    const t = setTimeout(() => fetchMaps(query, sort), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [query]);

  useEffect(() => {
    gsap.to(["#disc-head", "#disc-controls"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
  }, []);

  useEffect(() => {
    if (loading) return;
    gsap.fromTo("[data-disc-card]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: "power3.out" });
    gsap.fromTo("#disc-empty", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: "power3.out" });
  }, [loading, maps.length]);

  const handleFork = async (mapId: string) => {
    setForkingId(mapId);
    try {
      const res  = await fetch("/api/discover/fork", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId }),
      });
      const data = await res.json();
      if (data.mapId) router.push(`/maps/${data.mapId}`);
    } finally {
      setForkingId(null);
    }
  };

  return (
    <div style={{ minHeight: "100%", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 1024, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>

        {/* Header */}
        <div id="disc-head" style={{ marginBottom: "1.5rem", opacity: 0, transform: "translateY(14px)" }}>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
            Discover{" "}
            <span style={{ background: gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              public maps
            </span>
          </h1>
          <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.4)", marginTop: ".2rem" }}>
            Explore knowledge maps shared by the community — fork any to make it your own.
          </p>
        </div>

        {/* Controls */}
        <div id="disc-controls" style={{ display: "flex", gap: 10, marginBottom: "1.75rem", opacity: 0, transform: "translateY(14px)", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
            <Search className="w-4 h-4" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "rgba(167,139,250,.5)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search maps by title or topic..."
              style={{ width: "100%", borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", padding: ".6rem .75rem .6rem 2.25rem", fontSize: ".85rem", color: "#f0ebff", outline: "none", backdropFilter: "blur(8px)" }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; }}
            />
          </div>

          <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, borderRadius: 10, padding: 3 }}>
            {(["recent", "popular"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSort(s)}
                style={{ borderRadius: 8, padding: ".4rem .85rem", fontSize: ".78rem", fontWeight: 600, border: "none", cursor: "pointer", textTransform: "capitalize", transition: "all .2s", ...(sort === s ? { background: "rgba(139,92,246,.2)", color: "#f0ebff" } : { background: "transparent", color: "rgba(196,181,253,.45)" }) }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "5rem 0" }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
          </div>
        ) : maps.length === 0 ? (
          <div id="disc-empty" style={{ borderRadius: 16, border: "1px dashed rgba(139,92,246,.25)", background: "rgba(255,255,255,.02)", backdropFilter: "blur(8px)", padding: "4rem", textAlign: "center" }}>
            <Globe className="w-10 h-10" style={{ color: "rgba(167,139,250,.3)", margin: "0 auto 1rem" }} />
            <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.45)" }}>
              {query ? `No public maps match "${query}".` : "No public maps to discover yet."}
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: "1rem" }}>
            {maps.map((m) => (
              <DiscoverCard key={m.id} map={m} onFork={handleFork} forking={forkingId === m.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}