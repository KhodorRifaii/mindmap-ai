import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CustomCursor from "@/components/CustomCursor";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title:       "MindMap AI",
  description: "AI-powered 3D knowledge mapping & collaborative study platform",
};

const themeInit = `
(function () {
  try {
    var root = document.documentElement;
    var stored = localStorage.getItem("mm-appearance");
    var theme = "dark";
    var accent = "#a78bfa";
    var density = "default";
    if (stored) {
      var p = JSON.parse(stored);
      if (p.theme) theme = p.theme;
      if (p.accent) {
        var map = { violet:"#a78bfa", blue:"#38bdf8", green:"#34d399", rose:"#fb7185", orange:"#fb923c" };
        accent = map[p.accent] || accent;
      }
      if (p.density) density = p.density;
    }
    var resolved =
      theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
    if (resolved === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    root.style.colorScheme = resolved;
    root.style.setProperty("--user-accent", accent);
    root.setAttribute("data-density", density);
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInit}
        </Script>
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}