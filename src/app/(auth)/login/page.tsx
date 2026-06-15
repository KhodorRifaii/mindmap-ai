"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { gsap } from "gsap";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, Lock, ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const schema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

/* ─── tiny seeded RNG ─────────────────────────────────────────────── */
function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [error,         setError]         = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword,  setShowPassword]  = useState(false);

  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const initedRef  = useRef(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setError(null);
    try { await signInWithEmail(v.email, v.password); }
    catch (e: any) { setError(e.message ?? "Sign in failed."); }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    await signInWithGoogle();
  };

  /* ── Three.js background ──────────────────────────────────────────── */
  useEffect(() => {
    if (initedRef.current || !canvasRef.current) return;
    initedRef.current = true;

    const canvas = canvasRef.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.setClearColor(0x06040f, 1);

    const scene  = new THREE.Scene();
    scene.fog    = new THREE.FogExp2(0x06040f, 0.028);
    const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
    camera.position.set(0, 0, 22);

    const rand = makeRng(77);
    const N    = 55;

    const nPos:   THREE.Vector3[]             = [];
    const nPh:    number[]                    = [];
    const nMats:  THREE.MeshBasicMaterial[]   = [];
    const nMeshes: THREE.Mesh[]               = [];
    const sGeo = new THREE.SphereGeometry(0.1, 8, 8);

    for (let i = 0; i < N; i++) {
      const theta = rand() * Math.PI * 2;
      const phi   = Math.acos(2 * rand() - 1);
      const r     = 4 + rand() * 10;
      nPos.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
      nPh.push(rand() * Math.PI * 2);
      const col = new THREE.Color().setHSL(0.73 - (i / N) * 0.2, 0.85, 0.7);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
      nMats.push(mat);
      const m = new THREE.Mesh(sGeo, mat);
      m.position.copy(nPos[i]);
      scene.add(m);
      nMeshes.push(m);
    }

    /* sprite glow */
    const spTex = (() => {
      const c = document.createElement("canvas"); c.width = 64; c.height = 64;
      const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0,    "rgba(167,139,250,1)");
      gr.addColorStop(0.35, "rgba(109,40,217,.35)");
      gr.addColorStop(1,    "rgba(34,211,238,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    nPos.forEach(p => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.3, depthWrite: false }));
      s.position.copy(p);
      const sc = 0.7 + rand() * 0.9;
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
    const eMat = new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.15 });
    scene.add(new THREE.LineSegments(eGeo, eMat));

    /* divider plane */
    const divMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.04, 30),
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.22, side: THREE.DoubleSide }),
    );
    divMesh.position.set(0, 0, 5);
    scene.add(divMesh);

    /* core */
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.5, 1),
      new THREE.MeshBasicMaterial({ color: 0x6d28d9, wireframe: true, transparent: true, opacity: 0.07 }),
    );
    scene.add(core);

    /* stars */
    const pPos = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      pPos[i * 3]     = (rand() - 0.5) * 50;
      pPos[i * 3 + 1] = (rand() - 0.5) * 50;
      pPos[i * 3 + 2] = (rand() - 0.5) * 50;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.055, transparent: true, opacity: 0.35 }));
    scene.add(parts);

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
      angle += 0.0015;
      scene.rotation.y = angle;
      scene.rotation.x = Math.sin(angle * 0.4) * 0.1;
      nMeshes.forEach((m, i) => {
        m.scale.setScalar(1 + 0.22 * Math.sin(t * 1.1 + nPh[i]));
        nMats[i].opacity = 0.55 + 0.4 * Math.sin(t * 0.9 + nPh[i]);
      });
      core.rotation.y = t * 0.12; core.rotation.z = t * 0.07;
      core.scale.setScalar(1 + 0.05 * Math.sin(t * 0.45));
      parts.rotation.y = t * 0.008; parts.rotation.x = t * 0.004;
      eMat.opacity = 0.1 + 0.07 * Math.sin(t * 0.5);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
    window.addEventListener("resize", onResize);

    /* ── GSAP entrance ── */
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from("#mm-lt",   { opacity: 0, y: -12,  duration: 0.7, ease: "power3.out" })
      .from("#mm-mid",  { opacity: 0, x: -20,  duration: 0.9, ease: "power3.out" }, "-=0.4")
      .from("#mm-lf",   { opacity: 0, y:  8,   duration: 0.6, ease: "power2.out" }, "-=0.3")
      .to("#mm-fh",     { opacity: 1, y:  0,   duration: 0.75, ease: "power3.out" }, "-=0.5")
      .to("#mm-gb",     { opacity: 1, y:  0,   duration: 0.65, ease: "power3.out" }, "-=0.4")
      .to("#mm-dv",     { opacity: 1,           duration: 0.5,  ease: "power2.out" }, "-=0.3")
      .to("#mm-f1",     { opacity: 1, y:  0,   duration: 0.55, ease: "power3.out" }, "-=0.2")
      .to("#mm-f2",     { opacity: 1, y:  0,   duration: 0.55, ease: "power3.out" }, "-=0.35")
      .to("#mm-sb",     { opacity: 1, y:  0,   duration: 0.6,  ease: "power3.out" }, "-=0.3")
      .to("#mm-rl",     { opacity: 1,           duration: 0.5,  ease: "power2.out" }, "-=0.2");

    gsap.to(eMat, { opacity: 0.25, duration: 1.8, yoyo: true, repeat: -1, ease: "sine.inOut" });

    /* magnetic buttons */
    document.querySelectorAll<HTMLElement>(".mm-mag").forEach(btn => {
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

  /* ── shared style tokens ── */
  const hidden: React.CSSProperties  = { opacity: 0, transform: "translateY(14px)" };
  const inputCls = "w-full bg-white/[0.04] border border-white/10 hover:border-white/[0.18] focus:border-violet-500 focus:bg-violet-500/[0.06] focus:ring-1 focus:ring-violet-500/40 text-white placeholder:text-violet-900/60 rounded-xl pl-10 pr-4 py-3.5 text-sm outline-none transition-all duration-200";

  return (
    <div
      className="min-h-screen flex overflow-hidden"
      style={{ background: "#06040f", fontFamily: "-apple-system,BlinkMacSystemFont,'Inter',sans-serif" }}
    >
      {/* Three.js canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" style={{ zIndex: 0 }} />

      {/* ── LEFT PANEL ─────────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-10" style={{ zIndex: 10 }}>

        {/* Glow blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-15%] right-[-5%] w-[500px] h-[500px] rounded-full bg-violet-600/[0.18] blur-[110px]" />
          <div className="absolute bottom-[-10%] left-[-5%] w-[350px] h-[350px] rounded-full bg-teal-500/[0.12] blur-[90px]" />
        </div>

        {/* Logo */}
        <div id="mm-lt" className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#7c3aed,#0891b2)" }}>
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-[15px] tracking-tight">
            MindMap<span className="text-violet-400">AI</span>
          </span>
        </div>

        {/* Graph + copy */}
        <div id="mm-mid" className="relative z-10 space-y-6">
          {/* Node illustration */}
          <div className="relative w-64 h-64 mx-auto">
            <svg className="absolute inset-0 w-full h-full" style={{ zIndex: 0 }}>
              {[
                ["50%","32%","22%","58%","rgba(139,92,246,.35)"],
                ["50%","32%","76%","56%","rgba(139,92,246,.35)"],
                ["22%","58%","40%","78%","rgba(34,211,238,.3)"],
                ["76%","56%","40%","78%","rgba(34,211,238,.3)"],
                ["50%","32%","68%","22%","rgba(167,139,250,.3)"],
              ].map(([x1,y1,x2,y2,stroke], i) => (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth="1.5" strokeDasharray="4 3" />
              ))}
            </svg>
            {[
              { x:"50%", y:"32%", sz:"w-12 h-12", bg:"rgba(124,58,237,.75)",  border:"rgba(167,139,250,.8)", delay:"0s"    },
              { x:"22%", y:"58%", sz:"w-9  h-9",  bg:"rgba(8,145,178,.7)",    border:"rgba(34,211,238,.7)",  delay:".4s"   },
              { x:"76%", y:"56%", sz:"w-11 h-11", bg:"rgba(109,40,217,.65)",  border:"rgba(139,92,246,.7)",  delay:".8s"   },
              { x:"40%", y:"78%", sz:"w-7  h-7",  bg:"rgba(8,145,178,.6)",    border:"rgba(34,211,238,.6)",  delay:"1.2s"  },
              { x:"68%", y:"22%", sz:"w-7  h-7",  bg:"rgba(167,139,250,.55)", border:"rgba(196,181,253,.6)", delay:".6s"   },
            ].map((n, i) => (
              <div key={i} className={`absolute ${n.sz} rounded-full border-2 backdrop-blur-sm flex items-center justify-center shadow-lg animate-pulse`}
                style={{ left: n.x, top: n.y, transform: "translate(-50%,-50%)", background: n.bg, borderColor: n.border, animationDelay: n.delay }}>
                <div className="w-2 h-2 rounded-full bg-white/70" />
              </div>
            ))}
          </div>

          {/* Tagline */}
          <div>
            <h2 className="text-[2rem] font-extrabold text-white leading-[1.1] tracking-[-0.04em] mb-3">
              Turn your notes into<br />
              <span className="bg-gradient-to-r from-violet-400 to-teal-400 bg-clip-text text-transparent">
                living knowledge.
              </span>
            </h2>
            <p className="text-[.88rem] leading-relaxed text-violet-200/50 max-w-xs">
              Upload a PDF, get a 3D knowledge map in seconds. Study smarter with AI that knows your material.
            </p>
          </div>

          {/* Testimonial */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-[.8rem] leading-relaxed text-violet-200/60 italic">
              "I uploaded my anatomy PDF and had a full knowledge map in 30 seconds. It changed how I study completely."
            </p>
            <div className="flex items-center gap-3 mt-4">
              <div className="w-8 h-8 rounded-full bg-violet-600/50 border border-violet-400/50 flex items-center justify-center text-[10px] text-white font-bold">LN</div>
              <div>
                <p className="text-white text-[.8rem] font-semibold">Lara N.</p>
                <p className="text-violet-600/60 text-[.7rem]">3rd year Medicine</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer strip */}
        <div id="mm-lf" className="relative z-10 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-[.67rem] tracking-widest text-violet-600/40 uppercase">AI-powered · Real-time collaboration · 3D visual learning</span>
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────────────────── */}
      <div className="w-full lg:w-1/2 relative flex items-center justify-center p-6 lg:p-12" style={{ zIndex: 10 }}>

        {/* Right glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-violet-600/[0.07] blur-[80px]" />
        </div>

        <div className="relative w-full max-w-sm space-y-6">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#7c3aed,#0891b2)" }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold text-[15px]">MindMap<span className="text-violet-400">AI</span></span>
          </div>

          {/* Heading */}
          <div id="mm-fh" style={hidden} className="space-y-1">
            <h2 className="text-[1.9rem] font-extrabold text-white tracking-[-0.04em]">Welcome back</h2>
            <p className="text-[.84rem] text-violet-200/45">Sign in to continue your learning journey</p>
          </div>

          {/* Google */}
          <button
            id="mm-gb"
            onClick={handleGoogle}
            disabled={googleLoading}
            style={hidden}
            className="mm-mag w-full flex items-center justify-center gap-3 bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 hover:border-white/20 text-white rounded-xl px-4 py-3.5 text-[.84rem] font-medium transition-all duration-200 disabled:opacity-50"
          >
            {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div id="mm-dv" style={{ opacity: 0 }} className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-[.7rem] text-violet-700/60 whitespace-nowrap">or continue with email</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

            {/* Email */}
            <div id="mm-f1" style={hidden} className="space-y-1.5">
              <label className="text-[.77rem] font-medium text-violet-200/65">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-700/50 pointer-events-none" />
                <input type="email" placeholder="you@example.com" autoComplete="email" className={inputCls} {...register("email")} />
              </div>
              {errors.email && <p className="text-red-400/80 text-[.7rem]">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div id="mm-f2" style={hidden} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[.77rem] font-medium text-violet-200/65">Password</label>
                <Link href="/forgot-password" className="text-[.72rem] text-violet-500/70 hover:text-violet-400 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-violet-700/50 pointer-events-none" />
                <input type={showPassword ? "text" : "password"} placeholder="••••••••" autoComplete="current-password"
                  className={`${inputCls} pr-11`} {...register("password")} />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-violet-600/50 hover:text-violet-300 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-400/80 text-[.7rem]">{errors.password.message}</p>}
            </div>

            {/* Error banner */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400/90 text-[.82rem]">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              id="mm-sb"
              type="submit"
              disabled={isSubmitting}
              style={hidden}
              className="mm-mag w-full flex items-center justify-center gap-2 text-white rounded-xl px-4 py-3.5 text-[.87rem] font-bold transition-all duration-200 disabled:opacity-50 group"
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1.13)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.filter = "brightness(1)")}
              onMouseDown={e  => ((e.currentTarget as HTMLElement).style.transform = "scale(0.98)")}
              onMouseUp={e    => ((e.currentTarget as HTMLElement).style.transform = "scale(1)")}
            >
              <span style={{
                position: "absolute", inset: 0, borderRadius: "0.75rem",
                background: "linear-gradient(135deg,#7c3aed,#0891b2)",
                boxShadow: "0 0 28px rgba(109,40,217,.4), 0 1px 0 rgba(255,255,255,.08) inset",
                zIndex: 0,
              }} />
              <span className="relative z-10 flex items-center gap-2">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  <>Sign in <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></>
                )}
              </span>
            </button>
          </form>

          {/* Register */}
          <p id="mm-rl" style={{ opacity: 0 }} className="text-center text-[.77rem] text-violet-700/50">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-violet-400/80 hover:text-violet-300 font-semibold transition-colors">
              Create one free
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes nodeFloat {
          0%,100%{transform:translate(-50%,-50%) translateY(0)}
          50%{transform:translate(-50%,-50%) translateY(-6px)}
        }
      `}</style>
    </div>
  );
}