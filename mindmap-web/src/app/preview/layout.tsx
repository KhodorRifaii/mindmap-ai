import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Newsreader } from "next/font/google";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-rd-serif", axes: ["opsz"], style: ["normal", "italic"], display: "swap" });
const sans = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-rd-sans", display: "swap" });

export const metadata: Metadata = {
  title: "MindMap AI · redesign preview",
  robots: { index: false, follow: false },
};

// Before first paint: the saved theme, and html.motion when motion is welcome
// (the landing story will hide its start state only under that class).
const THEME_SCRIPT = `try{var t=localStorage.getItem("rd-theme");if(t==="light"||t==="dark")document.currentScript.parentElement.dataset.theme=t;if(matchMedia("(prefers-reduced-motion: no-preference)").matches)document.documentElement.classList.add("motion")}catch(e){}`;

/** Redesign preview: static screens with mock data, no auth or API. */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    // The inline script applies the saved theme before first paint, so a reload
    // in dark mode never flashes light. It changes data-theme before hydration,
    // hence suppressHydrationWarning on this one element.
    <div className={`rd ${serif.variable} ${sans.variable} min-h-dvh antialiased`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      {children}
    </div>
  );
}
