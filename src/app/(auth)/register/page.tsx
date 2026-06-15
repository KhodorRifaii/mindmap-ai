"use client";

/**
 * MindMap AI — Premium Register Page
 * npm install three gsap
 * npm install --save-dev @types/three
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { gsap } from "gsap";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2, Sparkles, Mail, Lock, User,
  ArrowRight, Eye, EyeOff, Check,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

/* ─── schema ──────────────────────────────────────────────────────── */
const schema = z.object({
  name:     z.string().min(2, "Name must be at least 2 characters"),
  email:    z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm:  z.string(),
}).refine(d => d.password === d.confirm, {
  message: "Passwords do not match", path: ["confirm"],
});
type FormValues = z.infer<typeof schema>;

const FEATURES = [
  "3D interactive knowledge maps",
  "AI tutor that knows your content",
  "Real-time collaboration",
  "Flashcards & quiz generation",
];

const PW_RULES = [
  { label: "8+ characters",  test: (p: string) => p.length >= 8      },
  { label: "Has a number",   test: (p: string) => /\d/.test(p)        },
  { label: "Has a letter",   test: (p: string) => /[a-zA-Z]/.test(p) },
];

const STATS = [
  { val: "30s",  label: "PDF to map"      },
  { val: "100%", label: "Free to start"   },
  { val: "3D",   label: "Visual learning" },
];

/* ─── seeded RNG ──────────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [error,         setError]         = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword,  setShowPassword]  = useState(false);
  const [showConfirm,   setShowConfirm]   = useState(false);
  const [password,      setPassword]      = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initedRef = useRef(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setError(null);
    try { await signUp(v.email, v.password, v.name); }
    catch (e: any) { setError(e.message ?? "Registration failed."); }
  };

  const handleGoogle = async () => { setGoogleLoading(true); await signInWithGoogle(); };

  /* ── Three.js ───────────────────────────────────────────────────── */
  useEffect(() => {
    if (initedRef.current || !canvasRef.current) return;
    initedRef.current = true;

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x050410, 1);

    const scene  = new THREE.Scene();
    scene.fog    = new THREE.FogExp2(0x050410, 0.025);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 22);

    const rand = makeRng(42);
    const N    = 60;

    /* nodes */
    const nPos:    THREE.Vector3[]           = [];
    const nPh:     number[]                  = [];
    const nMats:   THREE.MeshBasicMaterial[] = [];
    const nMeshes: THREE.Mesh[]              = [];
    const sGeo = new THREE.SphereGeometry(0.1, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi   = Math.acos(2 * rand() - 1);
      const r     = 4 + rand() * 11;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      /* teal-to-violet gradient across nodes */
      const col = new THREE.Color().setHSL(0.5 + rand() * 0.25, 0.85, 0.68);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    /* sprite glow — teal signature */
    const spTex = (() => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0,    "rgba(34,211,238,1)");
      gr.addColorStop(0.3,  "rgba(20,184,166,.4)");
      gr.addColorStop(0.7,  "rgba(109,40,217,.15)");
      gr.addColorStop(1,    "rgba(109,40,217,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nPos.forEach(p => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.28, depthWrite: false }));
      s.position.copy(p);
      const sc = 0.6 + rand() * 1.1;
      s.scale.set(sc, sc, 1);
      scene.add(s);
    });

    /* edges */
    const ePts: number[] = [];
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++)
        if (nPos[i].distanceTo(nPos[j]) < 6.5)
          ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
    const eMat = new THREE.LineBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.13 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    /* dual aura rings */
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(5.5, 0.015, 8, 120),
      new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.18 }),
    );
    ring1.rotation.x = Math.PI / 3;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(8, 0.012, 8, 140),
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.12 }),
    );
    ring2.rotation.x = -Math.PI / 5;
    ring2.rotation.y = Math.PI / 4;
    scene.add(ring2);

    /* core icosahedron */
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.8, 1),
      new THREE.MeshBasicMaterial({ color: 0x0d9488, wireframe: true, transparent: true, opacity: 0.07 }),
    );
    scene.add(core);

    /* star field */
    const pPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      pPos[i * 3]     = (rand() - 0.5) * 55;
      pPos[i * 3 + 1] = (rand() - 0.5) * 55;
      pPos[i * 3 + 2] = (rand() - 0.5) * 55;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x5eead4, size: 0.055, transparent: true, opacity: 0.3 }));
    scene.add(parts);

    /* divider */
    const divMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.04, 32),
      new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.2, side: THREE.DoubleSide }),
    );
    divMesh.position.set(0, 0, 5);
    scene.add(divMesh);

    /* mouse parallax */
    let mx = 0, my = 0, tx = 0, ty = 0, angle = 0;
    const onMouse = (e: MouseEvent) => { mx = (e.clientX / W() - 0.5) * 2; my = (e.clientY / H() - 0.5) * 2; };
    window.addEventListener("mousemove", onMouse);

    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      tx += (mx * 0.6 - tx) * 0.04; ty += (-my * 0.4 - ty) * 0.04;
      camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);

      angle += 0.0016;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.35) * 0.1;

      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.22 * Math.sin(t * 1.1 + nPh[i]));
        nMats[i].opacity = 0.55 + 0.4 * Math.sin(t * 0.85 + nPh[i]);
      });

      ring1.rotation.z = t * 0.08;
      ring2.rotation.z = -t * 0.06;
      ring1.rotation.y = t * 0.05;

      core.rotation.y = t * 0.1;
      core.rotation.z = t * 0.07;
      core.scale.setScalar(1 + 0.055 * Math.sin(t * 0.4));

      parts.rotation.y = t * 0.007;
      parts.rotation.x = t * 0.004;

      eMat.opacity = 0.08 + 0.07 * Math.sin(t * 0.55);

      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    /* ── GSAP entrance ── */
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from("#rg-lt",  { opacity: 0, y: -12,  duration: 0.7,  ease: "power3.out" })
      .from("#rg-mid", { opacity: 0, x: -22,  duration: 0.95, ease: "power3.out" }, "-=0.4")
      .from("#rg-lf",  { opacity: 0, y:  8,   duration: 0.6,  ease: "power2.out" }, "-=0.3")
      .to("#rg-fh",    { opacity: 1, y:  0,   duration: 0.75, ease: "power3.out" }, "-=0.5")
      .to("#rg-gb",    { opacity: 1, y:  0,   duration: 0.65, ease: "power3.out" }, "-=0.4")
      .to("#rg-dv",    { opacity: 1,           duration: 0.5,  ease: "power2.out" }, "-=0.3")
      .to("#rg-f1",    { opacity: 1, y:  0,   duration: 0.5,  ease: "power3.out" }, "-=0.2")
      .to("#rg-f2",    { opacity: 1, y:  0,   duration: 0.5,  ease: "power3.out" }, "-=0.35")
      .to("#rg-f3",    { opacity: 1, y:  0,   duration: 0.5,  ease: "power3.out" }, "-=0.35")
      .to("#rg-f4",    { opacity: 1, y:  0,   duration: 0.5,  ease: "power3.out" }, "-=0.35")
      .to("#rg-sb",    { opacity: 1, y:  0,   duration: 0.6,  ease: "power3.out" }, "-=0.3")
      .to("#rg-rl",    { opacity: 1,           duration: 0.5,  ease: "power2.out" }, "-=0.2");

    /* edge shimmer */
    gsap.to(eMat, { opacity: 0.22, duration: 2, yoyo: true, repeat: -1, ease: "sine.inOut" });

    /* ring aura pulse */
    gsap.to(ring1.material as THREE.MeshBasicMaterial, { opacity: 0.32, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
    gsap.to(ring2.material as THREE.MeshBasicMaterial, { opacity: 0.22, duration: 3.1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 0.6 });

    /* magnetic buttons */
    document.querySelectorAll<HTMLElement>(".rg-mag").forEach(btn => {
      btn.addEventListener("mousemove", e => {
        const r = btn.getBoundingClientRect();
        gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.1, y: (e.clientY - r.top - r.height / 2) * 0.1, duration: 0.22, ease: "power2.out" });
      });
      btn.addEventListener("mouseleave", () => gsap.to(btn, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1,0.4)" }));
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      initedRef.current = false;
    };
  }, []);

  /* ── shared style tokens ─────────────────────────────────────────── */
  const hidden: React.CSSProperties = { opacity: 0, transform: "translateY(12px)" };
  const inputCls = "w-full bg-white/[0.04] border border-white/10 hover:border-white/[0.18] focus:border-teal-500 focus:bg-teal-500/[0.05] focus:ring-1 focus:ring-teal-500/40 text-white placeholder:text-teal-950/70 rounded-xl pl-10 pr-4 py-3.5 text-sm outline-none transition-all duration-200";

  return (
    <div
      className="min-h-screen flex overflow-hidden"
      style={{ background: "#050410", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}
    >
      {/* Three.js canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" style={{ zIndex: 0 }} />

      {/* ── LEFT PANEL ─────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-10" style={{ zIndex: 10 }}>

        {/* Glow blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-15%] left-[-5%] w-[480px] h-[480px] rounded-full bg-teal-500/[0.15] blur-[110px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[360px] h-[360px] rounded-full bg-violet-600/[0.15] blur-[90px]" />
        </div>

        {/* Logo */}
        <div id="rg-lt" className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#0d9488,#7c3aed)" }}>
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-[15px] tracking-tight">
            MindMap<span className="text-teal-400">AI</span>
          </span>
        </div>

        {/* Body */}
        <div id="rg-mid" className="relative z-10 space-y-7">
          {/* Eyebrow + headline */}
          <div className="space-y-3">
            <p className="text-[.7rem] font-bold tracking-[.14em] uppercase text-teal-400/80">Free to start</p>
            <h2 className="text-[2rem] font-extrabold text-white leading-[1.08] tracking-[-0.04em]">
              Study smarter,<br />
              <span className="bg-gradient-to-r from-teal-400 to-violet-400 bg-clip-text text-transparent">
                not harder.
              </span>
            </h2>
            <p className="text-[.88rem] leading-relaxed text-teal-200/45 max-w-xs">
              Join thousands of students who transformed how they learn with AI-powered knowledge maps.
            </p>
          </div>

          {/* Feature list */}
          <div className="space-y-2.5">
            {FEATURES.map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-teal-500/15 border border-teal-500/35 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-teal-400" />
                </div>
                <span className="text-[.84rem] text-teal-100/60">{f}</span>
              </div>
            ))}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-3">
            {STATS.map((s, i) => (
              <div key={i}
                className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-4 text-center backdrop-blur-sm"
                style={{ boxShadow: "0 0 18px rgba(20,184,166,0.06) inset" }}
              >
                <p className="text-[1.5rem] font-extrabold tracking-tight"
                  style={{ background: "linear-gradient(135deg,#2dd4bf,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  {s.val}
                </p>
                <p className="text-[.68rem] text-teal-600/50 mt-1 tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer strip */}
        <div id="rg-lf" className="relative z-10 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-[.67rem] tracking-widest text-teal-700/50 uppercase">Trusted by students in 20+ universities</span>
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────────────── */}
      <div className="w-full lg:w-1/2 relative flex items-center justify-center p-6 lg:p-10 overflow-y-auto" style={{ zIndex: 10 }}>

        {/* Right glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-teal-500/[0.06] blur-[80px]" />
        </div>

        <div className="relative w-full max-w-sm space-y-5 py-8">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#0d9488,#7c3aed)" }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold text-[15px]">MindMap<span className="text-teal-400">AI</span></span>
          </div>

          {/* Heading */}
          <div id="rg-fh" style={hidden} className="space-y-1">
            <h2 className="text-[1.9rem] font-extrabold text-white tracking-[-0.04em]">Create account</h2>
            <p className="text-[.84rem] text-teal-200/40">Start mapping your knowledge — free forever</p>
          </div>

          {/* Google */}
          <button
            id="rg-gb"
            onClick={handleGoogle}
            disabled={googleLoading}
            style={hidden}
            className="rg-mag w-full flex items-center justify-center gap-3 bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 hover:border-white/20 text-white rounded-xl px-4 py-3.5 text-[.84rem] font-medium transition-all duration-200 disabled:opacity-50"
          >
            {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div id="rg-dv" style={{ opacity: 0 }} className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-[.7rem] text-teal-800/60 whitespace-nowrap">or register with email</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">

            {/* Name */}
            <div id="rg-f1" style={hidden} className="space-y-1.5">
              <label className="text-[.77rem] font-medium text-teal-200/60">Full name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-800/60 pointer-events-none" />
                <input type="text" placeholder="Lara Nasser" autoComplete="name" className={inputCls} {...register("name")} />
              </div>
              {errors.name && <p className="text-red-400/80 text-[.7rem]">{errors.name.message}</p>}
            </div>

            {/* Email */}
            <div id="rg-f2" style={hidden} className="space-y-1.5">
              <label className="text-[.77rem] font-medium text-teal-200/60">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-800/60 pointer-events-none" />
                <input type="email" placeholder="you@example.com" autoComplete="email" className={inputCls} {...register("email")} />
              </div>
              {errors.email && <p className="text-red-400/80 text-[.7rem]">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div id="rg-f3" style={hidden} className="space-y-1.5">
              <label className="text-[.77rem] font-medium text-teal-200/60">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-800/60 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 characters"
                  className={`${inputCls} pr-11`}
                  {...register("password", { onChange: e => setPassword(e.target.value) })}
                />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-700/50 hover:text-teal-300 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Strength bar */}
              {password.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex gap-1.5">
                    {PW_RULES.map((_, i) => {
                      const passed = PW_RULES.slice(0, i + 1).every(r => r.test(password));
                      return (
                        <div key={i} className="flex-1 h-0.5 rounded-full transition-all duration-300"
                          style={{ background: passed ? "linear-gradient(90deg,#14b8a6,#7c3aed)" : "rgba(255,255,255,0.08)" }} />
                      );
                    })}
                  </div>
                  <div className="flex gap-3">
                    {PW_RULES.map((rule, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-200 ${rule.test(password) ? "bg-teal-400" : "bg-white/15"}`} />
                        <span className={`text-[10px] transition-colors duration-200 ${rule.test(password) ? "text-teal-400" : "text-teal-900/60"}`}>
                          {rule.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {errors.password && <p className="text-red-400/80 text-[.7rem]">{errors.password.message}</p>}
            </div>

            {/* Confirm */}
            <div id="rg-f4" style={hidden} className="space-y-1.5">
              <label className="text-[.77rem] font-medium text-teal-200/60">Confirm password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-800/60 pointer-events-none" />
                <input
                  type={showConfirm ? "text" : "password"}
                  placeholder="••••••••"
                  className={`${inputCls} pr-11`}
                  {...register("confirm")}
                />
                <button type="button" onClick={() => setShowConfirm(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-700/50 hover:text-teal-300 transition-colors">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirm && <p className="text-red-400/80 text-[.7rem]">{errors.confirm.message}</p>}
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400/90 text-[.82rem]">
                {error}
              </div>
            )}

            {/* Terms */}
            <p className="text-[.7rem] leading-relaxed text-teal-800/55">
              By creating an account you agree to our{" "}
              <Link href="/terms"   className="text-teal-600/70 hover:text-teal-300 underline transition-colors">Terms of Service</Link>
              {" "}and{" "}
              <Link href="/privacy" className="text-teal-600/70 hover:text-teal-300 underline transition-colors">Privacy Policy</Link>.
            </p>

            {/* Submit */}
            <button
              id="rg-sb"
              type="submit"
              disabled={isSubmitting}
              style={{ ...hidden, position: "relative" }}
              className="rg-mag w-full flex items-center justify-center gap-2 text-white rounded-xl px-4 py-3.5 text-[.87rem] font-bold transition-all duration-200 disabled:opacity-50 group overflow-hidden"
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1.12)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1)")}
              onMouseDown={e  => ((e.currentTarget as HTMLElement).style.transform = "scale(0.98)")}
              onMouseUp={e    => ((e.currentTarget as HTMLElement).style.transform = "scale(1)")}
            >
              <span style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(135deg,#0d9488,#7c3aed)",
                boxShadow: "0 0 28px rgba(13,148,136,.4), 0 1px 0 rgba(255,255,255,.08) inset",
              }} />
              <span className="relative z-10 flex items-center gap-2">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <>Create account <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></>
                )}
              </span>
            </button>
          </form>

          {/* Login link */}
          <p id="rg-rl" style={{ opacity: 0 }} className="text-center text-[.77rem] text-teal-800/50">
            Already have an account?{" "}
            <Link href="/login" className="text-teal-400/80 hover:text-teal-300 font-semibold transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}