import type { Metadata } from "next";
import Link from "next/link";
import { Martian_Mono, Noto_Naskh_Arabic, Schibsted_Grotesk } from "next/font/google";
import { Logo } from "@/components/redesign/Logo";
import { ThemeToggle } from "@/components/redesign/ThemeToggle";
import { buildModel } from "@/components/zoom/extract";
import { SAMPLES } from "@/components/zoom/samples";
import { ZoomHero } from "@/components/zoom/ZoomHero";

// Fonts for this route only.
const grotesk = Schibsted_Grotesk({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-zm-head", display: "swap" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--font-zm-mono", display: "swap" });
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-zm-ar", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "MindMap AI · your notes as a reading dial (preview)",
  robots: { index: false, follow: false },
};

// Dark first on this page when the visitor has not chosen a theme.
const DARK_FIRST = `try{if(!localStorage.getItem("rd-theme")){var r=document.currentScript.closest(".rd");if(r)r.dataset.theme="dark"}}catch(e){}`;

export default function ZoomPreview() {
  // Same extraction as a dropped file, run on the server for the first paint (and the no-JS frame).
  const initial = buildModel(SAMPLES[0].source);
  return (
    <div className={`${grotesk.variable} ${mono.variable} ${naskh.variable} zm-page`}>
      <script dangerouslySetInnerHTML={{ __html: DARK_FIRST }} />
      <a href="#main" className="zm-skip">
        Skip to content
      </a>
      <header className="zm-header">
        <Logo />
        <nav aria-label="Main" className="zm-nav">
          <ThemeToggle />
          <Link href="/register" className="zm-btn zm-btn-solid zm-btn-sm">
            Open the app
          </Link>
        </nav>
      </header>
      <ZoomHero initial={initial} />
    </div>
  );
}
