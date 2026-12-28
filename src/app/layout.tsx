import type { Metadata, Viewport } from "next";
import {
  Baloo_2,
  Baloo_Bhai_2,
  Baloo_Bhaijaan_2,
  Baloo_Bhaina_2,
  Baloo_Chettan_2,
  Baloo_Da_2,
  Baloo_Paaji_2,
  Baloo_Tamma_2,
  Baloo_Tammudu_2,
  Baloo_Thambi_2,
} from "next/font/google";
import "./globals.css";

// One type family drawn for every script. The browser fetches a script's file only when it is used.
// The automatic Arial stand-ins are off because Arial has Urdu letters, so it would be used for them.
const latin = Baloo_2({ variable: "--font-latin", subsets: ["latin"], adjustFontFallback: false });
const gujarati = Baloo_Bhai_2({ variable: "--font-gujarati", preload: false, adjustFontFallback: false });
const urdu = Baloo_Bhaijaan_2({ variable: "--font-urdu", preload: false, adjustFontFallback: false });
const odia = Baloo_Bhaina_2({ variable: "--font-odia", preload: false, adjustFontFallback: false });
const malayalam = Baloo_Chettan_2({ variable: "--font-malayalam", preload: false, adjustFontFallback: false });
const bengali = Baloo_Da_2({ variable: "--font-bengali", preload: false, adjustFontFallback: false });
const punjabi = Baloo_Paaji_2({ variable: "--font-punjabi", preload: false, adjustFontFallback: false });
const kannada = Baloo_Tamma_2({ variable: "--font-kannada", preload: false, adjustFontFallback: false });
const telugu = Baloo_Tammudu_2({ variable: "--font-telugu", preload: false, adjustFontFallback: false });
const tamil = Baloo_Thambi_2({ variable: "--font-tamil", preload: false, adjustFontFallback: false });
const fonts = [latin, gujarati, urdu, odia, malayalam, bengali, punjabi, kannada, telugu, tamil];

export const metadata: Metadata = {
  title: "Jawab: repairs, without the phone calls",
  description: "Say what's broken in your own language. Jawab phones shops near you and compares their answers.",
};

export const viewport: Viewport = { themeColor: "#d8282f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fonts.map((font) => font.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
