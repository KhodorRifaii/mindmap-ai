import {
  Instrument_Serif,
  JetBrains_Mono,
  Noto_Naskh_Arabic,
  Plus_Jakarta_Sans,
} from "next/font/google";

export const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-p3d-serif",
});

export const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-p3d-sans",
});

export const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-p3d-mono",
});

export const notoNaskhArabic = Noto_Naskh_Arabic({
  weight: ["400", "600", "700"],
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  variable: "--font-p3d-arabic",
});

export const paperFontVariables = [
  instrumentSerif.variable,
  plusJakartaSans.variable,
  jetbrainsMono.variable,
  notoNaskhArabic.variable,
].join(" ");
