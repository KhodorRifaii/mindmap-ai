"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import * as THREE from "three";
import { gsap } from "gsap";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, Lock, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm: z.string(),
}).refine(d => d.password === d.confirm, {
  message: "Passwords do not match", path: ["confirm"],
});
type FormValues = z.infer<typeof schema>;

const PW_RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Has a number", test: (p: string) => /[0-9]/.test(p) },
  { label: "Has a letter", test: (p: string) => /[a-zA-Z]/.test(p) },
];

function makeRng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [password, setPassword] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setError(null);
    try { await signUp(v.email, v.password, v.name); }
    catch (e: any) { setError(e.message ?? "Registration failed."); }
  };

  const handleGoogle = async () => { setGoogleLoading(true); await signInWithGoogle(); };

  useEffect(() => {
    let cleanup: (() => void) | null = null;
    const timeout = setTimeout(() => {
      if (!canvasRef.current) return;

      const canvas = canvasRef.current;
      const W = () => window.innerWidth;
      const H = () => window.innerHeight;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W(), H());
      renderer.setClearColor(0x040308, 1);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x040308, 0.022);
      const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 500);
      camera.position.set(5, 0, 19);

      const rand = makeRng(42);
      const N = 70;

      const nPos: THREE.Vector3[] = [];
      const nPh: number[] = [];
      const nMats: THREE.MeshBasicMaterial[] = [];
      const nMeshes: THREE.Mesh[] = [];
      const sGeo = new THREE.SphereGeometry(0.1, 8, 8);

      for (let i = 0; i < N; i++) {
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = 4 + rand() * 11;
        nPos.push(new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ));
        nPh.push(rand() * Math.PI * 2);
        const col = new THREE.Color().setHSL(0.5 + rand() * 0.25, 0.85, 0.68);
        const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
        nMats.push(mat);
        const m = new THREE.Mesh(sGeo, mat);
        m.position.copy(nPos[i]);
        scene.add(m);
        nMeshes.push(m);
      }

      const spTex = (() => {
        const c = document.createElement("canvas"); c.width = 64; c.height = 64;
        const g = c.getContext("2d")!;
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, "rgba(34,211,238,1)");
        gr.addColorStop(0.3, "rgba(20,184,166,.4)");
        gr.addColorStop(0.7, "rgba(109,40,217,.15)");
        gr.addColorStop(1, "rgba(109,40,217,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })();
      nPos.forEach(p => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, opacity: 0.42, depthWrite: false }));
        s.position.copy(p);
        const sc = 0.6 + rand() * 1.2;
        s.scale.set(sc, sc, 1);
        scene.add(s);
      });

      const ePts: number[] = [];
      for (let i = 0; i < N; i++)
        for (let j = i + 1; j < N; j++)
          if (nPos[i].distanceTo(nPos[j]) < 6.5)
            ePts.push(...nPos[i].toArray(), ...nPos[j].toArray());
      const eGeo = new THREE.BufferGeometry();
      eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ePts), 3));
      const eMat = new THREE.LineBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.2 });
      scene.add(new THREE.LineSegments(eGeo, eMat));

      const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(5.5, 0.015, 8, 120),
        new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.22 }),
      );
      ring1.rotation.x = Math.PI / 3;
      scene.add(ring1);

      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(8, 0.012, 8, 140),
        new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16 }),
      );
      ring2.rotation.x = -Math.PI / 5;
      ring2.rotation.y = Math.PI / 4;
      scene.add(ring2);

      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.8, 1),
        new THREE.MeshBasicMaterial({ color: 0x0d9488, wireframe: true, transparent: true, opacity: 0.08 }),
      );
      scene.add(core);

      const pPos = new Float32Array(600 * 3);
      for (let i = 0; i < 600; i++) {
        pPos[i * 3] = (rand() - 0.5) * 55;
        pPos[i * 3 + 1] = (rand() - 0.5) * 55;
        pPos[i * 3 + 2] = (rand() - 0.5) * 55;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x5eead4, size: 0.055, transparent: true, opacity: 0.35 }));
      scene.add(parts);

      let mx = 0, my = 0, tx = 5, ty = 0, angle = 0;
      const onMouse = (e: MouseEvent) => { mx = (e.clientX / W() - 0.5) * 2; my = (e.clientY / H() - 0.5) * 2; };
      window.addEventListener("mousemove", onMouse);

      const clock = new THREE.Clock();
      let raf = 0;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        const t = clock.getElapsedTime();
        tx += (5 + mx * 0.8 - tx) * 0.04; ty += (-my * 0.4 - ty) * 0.04;
        camera.position.x = tx; camera.position.y = ty; camera.lookAt(0, 0, 0);
        angle += 0.0015;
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
        renderer.render(scene, camera);
      };
      tick();

      const onResize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
      window.addEventListener("resize", onResize);

      gsap.timeline({ delay: 0.15 })
        .to("#rg-logo", { opacity: 1, duration: 0.7, ease: "power2.out" })
        .to("#rg-eyebrow", { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.3")
        .to("#rg-h", { opacity: 1, y: 0, duration: 1.0, ease: "power4.out" }, "-=0.4")
        .to("#rg-card", { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, "-=0.7");

      gsap.to(eMat, { opacity: 0.34, duration: 2, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(ring1.material as THREE.MeshBasicMaterial, { opacity: 0.36, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(ring2.material as THREE.MeshBasicMaterial, { opacity: 0.26, duration: 3.1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 0.6 });

      document.querySelectorAll<HTMLElement>(".rg-mag").forEach(btn => {
        btn.addEventListener("mousemove", e => {
          const r = btn.getBoundingClientRect();
          gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.08, y: (e.clientY - r.top - r.height / 2) * 0.08, duration: 0.22, ease: "power2.out" });
        });
        btn.addEventListener("mouseleave", () => gsap.to(btn, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1,0.4)" }));
      });

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("mousemove", onMouse);
        window.removeEventListener("resize", onResize);
        gsap.killTweensOf("*");
        renderer.dispose();
      };
    }, 50);

    return () => {
      clearTimeout(timeout);
      cleanup?.();
    };
  }, []);

  const inputCls = "w-full bg-white/[0.04] border border-white/10 hover:border-white/[0.18] focus:border-teal-500 focus:bg-teal-500/[0.05] focus:ring-1 focus:ring-teal-500/40 text-white placeholder:text-teal-300/30 rounded-xl pl-10 pr-4 py-3 text-sm outline-none transition-all duration-200";

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#040308] font-sans">
      <canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full" />

      <div className="pointer-events-none fixed inset-0 z-[1]" style={{ background: "radial-gradient(ellipse 85% 70% at 55% 42%, transparent 0%, rgba(4,3,8,0.35) 72%, rgba(4,3,8,0.92) 100%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[2]" style={{ background: "linear-gradient(to top, rgba(4,3,8,0.9) 0%, rgba(4,3,8,0.35) 35%, transparent 60%)" }} />
      <div className="pointer-events-none fixed inset-0 z-[3] opacity-[0.05] mix-blend-soft-light" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <header className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-7 pt-7 sm:px-12">
        <span id="rg-logo" className="text-[15px] font-extrabold tracking-[-0.04em] text-[#e6fbf7] opacity-0">
          MINDMAP<span className="text-teal-400">·AI</span>
        </span>
      </header>

      <div className="relative z-10 flex min-h-screen items-center lg:items-end">
        <div className="w-full px-7 py-10 sm:px-12 lg:pb-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-md">
              <div id="rg-eyebrow" className="mb-5 inline-flex translate-y-5 items-center gap-2 rounded-full border border-teal-500/30 bg-teal-900/15 px-4 py-1.5 opacity-0 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" style={{ boxShadow: "0 0 8px rgba(45,212,191,0.9)" }} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-300">Free forever · No card needed</span>
              </div>
              <h1 id="rg-h" className={`${anton.className} max-w-[11ch] translate-y-8 text-[clamp(2.3rem,6.5vw,5rem)] uppercase leading-[0.9] tracking-[-0.01em] text-[#f0fdfa] opacity-0`}>
                Study<br />
                <span className="bg-gradient-to-r from-teal-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">smarter.</span>
              </h1>
            </div>

            <div id="rg-card" className="w-full max-w-sm translate-y-8 rounded-2xl border border-white/[0.12] bg-white/[0.06] p-6 opacity-0 backdrop-blur-2xl" style={{ boxShadow: "0 24px 70px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)" }}>
              <p className="mb-5 text-[.84rem] text-teal-200/50">Create your account — free forever</p>

              <button onClick={handleGoogle} disabled={googleLoading}
                className="rg-mag mb-4 flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[.84rem] font-medium text-white transition-all duration-200 hover:border-white/20 hover:bg-white/[0.09] disabled:opacity-50">
                {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                Continue with Google
              </button>

              <div className="mb-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="whitespace-nowrap text-[.7rem] text-teal-300/40">or with email</span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[.77rem] font-medium text-teal-200/60">Full name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input type="text" placeholder="Lara Nasser" autoComplete="name" className={inputCls} {...register("name")} />
                  </div>
                  {errors.name && <p className="text-[.7rem] text-red-400/80">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[.77rem] font-medium text-teal-200/60">Email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input type="email" placeholder="you@example.com" autoComplete="email" className={inputCls} {...register("email")} />
                  </div>
                  {errors.email && <p className="text-[.7rem] text-red-400/80">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[.77rem] font-medium text-teal-200/60">Password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input type={showPassword ? "text" : "password"} placeholder="Min. 8 characters"
                      className={`${inputCls} pr-11`}
                      {...register("password", { onChange: e => setPassword(e.target.value) })} />
                    <button type="button" onClick={() => setShowPassword(s => !s)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-300/40 transition-colors hover:text-teal-200">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1.5">
                        {PW_RULES.map((_, i) => {
                          const passed = PW_RULES.slice(0, i + 1).every(r => r.test(password));
                          return (
                            <div key={i} className="h-0.5 flex-1 rounded-full transition-all duration-300"
                              style={{ background: passed ? "linear-gradient(90deg,#14b8a6,#7c3aed)" : "rgba(255,255,255,0.08)" }} />
                          );
                        })}
                      </div>
                      <div className="flex gap-3">
                        {PW_RULES.map((rule, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <div className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${rule.test(password) ? "bg-teal-400" : "bg-white/15"}`} />
                            <span className={`text-[10px] transition-colors duration-200 ${rule.test(password) ? "text-teal-400" : "text-teal-300/40"}`}>
                              {rule.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {errors.password && <p className="text-[.7rem] text-red-400/80">{errors.password.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[.77rem] font-medium text-teal-200/60">Confirm password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input type={showConfirm ? "text" : "password"} placeholder="••••••••"
                      className={`${inputCls} pr-11`} {...register("confirm")} />
                    <button type="button" onClick={() => setShowConfirm(s => !s)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-300/40 transition-colors hover:text-teal-200">
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.confirm && <p className="text-[.7rem] text-red-400/80">{errors.confirm.message}</p>}
                </div>

                {error && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-[.82rem] text-red-400/90">
                    {error}
                  </div>
                )}

                <button type="submit" disabled={isSubmitting}
                  className="rg-mag group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br from-teal-600 to-violet-600 px-4 py-3.5 text-[.87rem] font-bold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-50"
                  style={{ boxShadow: "0 0 28px rgba(13,148,136,.4), inset 0 1px 0 rgba(255,255,255,.1)" }}>
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                    <>Create account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                  )}
                </button>

                <p className="text-[.68rem] leading-relaxed text-teal-300/35">
                  By creating an account you agree to our{" "}
                  <Link href="/terms" className="text-teal-400/60 underline transition-colors hover:text-teal-300">Terms</Link>
                  {" "}and{" "}
                  <Link href="/privacy" className="text-teal-400/60 underline transition-colors hover:text-teal-300">Privacy Policy</Link>.
                </p>
              </form>

              <p className="mt-5 text-center text-[.77rem] text-teal-300/40">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-teal-400/80 transition-colors hover:text-teal-300">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}