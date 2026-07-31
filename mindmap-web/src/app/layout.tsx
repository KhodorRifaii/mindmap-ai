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

const appearanceInit = `
(function () {
  try {
    var root = document.documentElement;
    var stored = localStorage.getItem("mm-appearance");
    var accent = "#a78bfa";
    var density = "default";
    if (stored) {
      var p = JSON.parse(stored);
      if (p.accent) {
        var map = { violet:"#a78bfa", blue:"#38bdf8", green:"#34d399", rose:"#fb7185", orange:"#fb923c" };
        accent = map[p.accent] || accent;
      }
      if (p.density) density = p.density;
    }
    root.classList.add("dark");
    root.style.setProperty("--user-accent", accent);
    root.setAttribute("data-density", density);
  } catch (e) {
    document.documentElement.classList.add("dark");
    document.documentElement.style.setProperty("--user-accent", "#a78bfa");
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <Script id="appearance-init" strategy="beforeInteractive">
          {appearanceInit}
        </Script>
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}