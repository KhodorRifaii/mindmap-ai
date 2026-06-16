"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { User, Lock, Bell, Trash2, Palette } from "lucide-react";

const tabs = [
  { href: "/settings",               label: "Profile",       icon: User    },
  { href: "/settings/security",      label: "Security",      icon: Lock    },
  { href: "/settings/notifications", label: "Notifications", icon: Bell    },
  { href: "/settings/appearance",    label: "Appearance",    icon: Palette },
  { href: "/settings/danger",        label: "Danger zone",   icon: Trash2  },
];

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/**
 * ONE Three.js context for the whole settings section. A separate canvas
 * per page would spawn five WebGL contexts and the browser would start
 * dropping them — so it lives here in the layout, behind every page.
 * Tuned quieter than the dashboard so it doesn't compete with the forms.
 */
function useSettingsBackground(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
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
    scene.fog = new THREE.FogExp2(0x050410, 0.04);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 20);

    const rand = makeRng(29);
    const N = 38;
    const nPos: THREE.Vector3[] = [];
    const nPh: number[] = [];
    const nMats: THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[] = [];
    const sGeo = new THREE.SphereGeometry(0.07, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 4 + rand() * 9;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.72 - (i / N) * 0.18, 0.7, 0.6);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4 });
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.05 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    const pPos = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      pPos[i * 3] = (rand() - 0.5) * 44;
      pPos[i * 3 + 1] = (rand() - 0.5) * 44;
      pPos[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.04, transparent: true, opacity: 0.18 }));
    scene.add(parts);

    const clock = new THREE.Clock();
    let raf = 0;
    let angle = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      angle += 0.0006;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.3) * 0.06;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.12 * Math.sin(t * 0.7 + nPh[i]));
        nMats[i].opacity = 0.25 + 0.18 * Math.sin(t * 0.6 + nPh[i]);
      });
      parts.rotation.y = t * 0.004;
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
    <div style={{ minHeight: "100%", background: "#050410", position: "relative", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}>
      <canvas
        ref={canvasRef}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none", opacity: 0.5 }}
      />

      <div style={{ position: "relative", zIndex: 10, maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem 3.5rem" }}>
        <div style={{ marginBottom: "1.75rem" }}>
          <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", color: "#f0ebff" }}>
            Settings
          </h1>
          <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.38)", marginTop: ".2rem" }}>
            Manage your account and preferences
          </p>
        </div>

        <div style={{ display: "flex", gap: "2rem" }}>
          <nav style={{ width: 176, flexShrink: 0, display: "flex", flexDirection: "column", gap: 2 }}>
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
                    padding: ".55rem .7rem",
                    borderRadius: 10,
                    fontSize: ".82rem",
                    transition: "all .2s",
                    ...(active
                      ? { background: "rgba(139,92,246,.14)", color: "#f0ebff", fontWeight: 500, border: "1px solid rgba(139,92,246,.14)" }
                      : { color: "rgba(196,181,253,.38)", border: "1px solid transparent" }),
                  }}
                  onMouseEnter={(e) => { if (!active) { e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.color = "#a78bfa"; } }}
                  onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.38)"; } }}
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
    </div>
  );
}