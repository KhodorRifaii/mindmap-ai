"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { User, Lock, Bell, Trash2, Palette } from "lucide-react";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const tabs = [
  { href: "/settings", label: "Profile", icon: User },
  { href: "/settings/security", label: "Security", icon: Lock },
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/settings/appearance", label: "Appearance", icon: Palette },
  { href: "/settings/danger", label: "Danger zone", icon: Trash2 },
];

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function useSettingsBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const inited = useRef(false);
  useEffect(() => {
    if (inited.current || !canvasRef.current) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    inited.current = true;

    const canvas = canvasRef.current;
    const W = () => canvas.clientWidth || 1;
    const H = () => canvas.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H(), false);
    renderer.setClearColor(0x040308, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050409, 0.034);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(4, 0, 20);

    const rand = makeRng(29);
    const N = 50;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nBase: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.08, 12, 12);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 4 + Math.pow(rand(), 0.8) * 9;
      const p = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      );
      nPos.push(p);
      nPh.push(rand() * Math.PI * 2);
      const hue = 0.74 - (r / 13) * 0.2;
      const col = new THREE.Color().setHSL(hue, 0.8, 0.64);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 });
      nMats.push(mat);
      const sc = 0.5 + rand() * 0.85;
      nBase.push(sc);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(p);
      m.scale.setScalar(sc);
      scene.add(m);
      nMeshes.push(m);
    }

    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(196,181,253,1)");
      gr.addColorStop(0.3, "rgba(124,58,237,.4)");
      gr.addColorStop(1, "rgba(34,211,238,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nPos.forEach((p, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p);
      const sc = (0.75 + rand() * 0.85) * nBase[i];
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    type Edge = { a: number; b: number };
    const edges: Edge[] = [];
    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 5.2) {
          edges.push({ a: i, b: j });
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
        }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.11 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pulseCount = reduce ? 0 : Math.min(9, edges.length);
    const pulseGeo = new THREE.BufferGeometry();
    const pulsePos = new Float32Array(pulseCount * 3);
    pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
    const pulses = Array.from({ length: pulseCount }, () => ({
      e: (rand() * edges.length) | 0,
      t: rand(),
      spd: 0.12 + rand() * 0.28,
    }));
    const pulseMat = new THREE.PointsMaterial({ map: glowTex, color: 0xc4b5fd, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    if (pulseCount) scene.add(pulsePoints);

    const DUST = 320;
    const pPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.045, transparent: true, opacity: 0.22 }));
    scene.add(dust);

    const tmp = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0;
    let angle = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      angle += reduce ? 0.0002 : 0.0007;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.06;

      for (let i = 0; i < N; i++) {
        nMeshes[i].scale.setScalar(nBase[i] * (1 + 0.13 * Math.sin(t * 0.7 + nPh[i])));
        nMats[i].opacity = 0.35 + 0.3 * Math.sin(t * 0.6 + nPh[i]);
      }

      for (let k = 0; k < pulseCount; k++) {
        const pu = pulses[k];
        pu.t += pu.spd * 0.016;
        if (pu.t >= 1) {
          pu.t = 0;
          pu.e = (Math.random() * edges.length) | 0;
          pu.spd = 0.12 + Math.random() * 0.28;
        }
        const ed = edges[pu.e];
        tmp.copy(nPos[ed.a]).lerp(nPos[ed.b], pu.t);
        pulsePos[k * 3] = tmp.x;
        pulsePos[k * 3 + 1] = tmp.y;
        pulsePos[k * 3 + 2] = tmp.z;
      }
      if (pulseCount) pulseGeo.attributes.position.needsUpdate = true;

      dust.rotation.y = t * 0.004;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      renderer.setSize(W(), H(), false);
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      sGeo.dispose();
      glowTex.dispose();
      renderer.dispose();
      inited.current = false;
    };
  }, [canvasRef]);
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useSettingsBackground(canvasRef);

  return (
    <div className="relative min-h-full bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 65% at 55% 25%, transparent 0%, rgba(4,3,8,0.5) 68%, rgba(4,3,8,0.94) 100%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.94) 0%, rgba(4,3,8,0.4) 45%, transparent 70%)" }} />
      <div className="pointer-events-none absolute inset-0 z-[3] opacity-[0.045] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 pb-14 pt-8">
        <div className="mb-7">
          <div
            className="mb-4 inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 backdrop-blur-sm"
            style={{
              border: "1px solid color-mix(in oklab, var(--user-accent, #a78bfa) 30%, transparent)",
              background: "color-mix(in oklab, var(--user-accent, #a78bfa) 14%, transparent)",
            }}
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" style={{ boxShadow: "0 0 8px rgba(34,211,238,0.9)" }} />
            </span>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: "var(--user-accent, #c4b5fd)" }}
            >
              Account &amp; preferences
            </span>
          </div>
          <h1 className={`${anton.className} text-[clamp(2rem,5vw,3.6rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff]`}>
            Settings.
          </h1>
        </div>

        <div style={{ display: "flex", gap: "2rem" }} className="settings-shell">
          <nav className="settings-nav" style={{ width: 176, flexShrink: 0, display: "flex", flexDirection: "column", gap: 2 }}>
            {tabs.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: ".6rem .75rem",
                    borderRadius: 11,
                    fontSize: ".82rem",
                    transition: "all .2s",
                    ...(active
                      ? { background: "color-mix(in oklab, var(--user-accent, #a78bfa) 18%, transparent)", color: "#f0ebff", fontWeight: 500, border: "1px solid color-mix(in oklab, var(--user-accent, #a78bfa) 28%, transparent)" }
                      : { color: "rgba(196,181,253,.42)", border: "1px solid transparent" }),
                  }}
                  onMouseEnter={(e) => { if (!active) { e.currentTarget.style.background = "color-mix(in oklab, var(--user-accent, #a78bfa) 6%, transparent)"; e.currentTarget.style.color = "var(--user-accent, #a78bfa)"; } }}
                  onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.42)"; } }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
        </div>
      </div>

      <style>{`
        @media (max-width: 640px) {
          .settings-shell { flex-direction: column; gap: 1.25rem !important; }
          .settings-nav { width: 100% !important; flex-direction: row !important; overflow-x: auto; padding-bottom: 4px; }
          .settings-nav a { white-space: nowrap; }
        }
      `}</style>
    </div>
  );
}