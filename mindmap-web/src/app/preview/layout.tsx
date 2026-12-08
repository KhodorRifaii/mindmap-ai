import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Newsreader } from "next/font/google";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-rd-serif", axes: ["opsz"], display: "swap" });
const sans = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-rd-sans", display: "swap" });

export const metadata: Metadata = {
  title: "MindMap AI · redesign preview",
  robots: { index: false, follow: false },
};

/** Redesign preview: static screens with mock data, no auth or API. */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <div className={`rd ${serif.variable} ${sans.variable} min-h-dvh antialiased`}>{children}</div>;
}
