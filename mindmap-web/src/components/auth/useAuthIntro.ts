"use client";

import { useEffect, RefObject } from "react";
import { gsap } from "gsap";

export function useAuthIntro(scope: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".auth-h", { opacity: 0, y: 32 });
      gsap.set(".auth-eyebrow", { opacity: 0, y: 20 });
      gsap.set(".auth-card", { opacity: 0, y: 32 });
      gsap.set(".auth-logo", { opacity: 0 });

      gsap.timeline({ delay: 0.15, defaults: { ease: "power3.out" } })
        .to(".auth-logo", { opacity: 1, duration: 0.7 })
        .to(".auth-eyebrow", { opacity: 1, y: 0, duration: 0.7 }, "-=0.3")
        .to(".auth-h", { opacity: 1, y: 0, duration: 1, ease: "power4.out" }, "-=0.4")
        .to(".auth-card", { opacity: 1, y: 0, duration: 0.9 }, "-=0.7");

      gsap.utils.toArray<HTMLElement>(".auth-mag").forEach((btn) => {
        btn.addEventListener("mousemove", (e) => {
          const r = btn.getBoundingClientRect();
          gsap.to(btn, {
            x: (e.clientX - r.left - r.width / 2) * 0.06,
            y: (e.clientY - r.top - r.height / 2) * 0.06,
            duration: 0.25, ease: "power2.out",
          });
        });
        btn.addEventListener("mouseleave", () =>
          gsap.to(btn, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1,0.4)" }));
      });
    }, scope);

    return () => ctx.revert();
  }, [scope]);
}