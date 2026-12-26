import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Tamil, Kalam } from "next/font/google";
import "./globals.css";

const latin = Anek_Latin({ variable: "--font-anek-latin", subsets: ["latin"] });
const devanagari = Anek_Devanagari({ variable: "--font-anek-deva", subsets: ["devanagari"] });
const tamil = Anek_Tamil({ variable: "--font-anek-tamil", subsets: ["tamil"], preload: false });
const pen = Kalam({ variable: "--font-pen", subsets: ["latin"], weight: "700" });

export const metadata: Metadata = {
  title: "Jawab: repairs, without the phone calls",
  description: "Say what needs fixing in your own language, and Jawab writes the job slip.",
};

export const viewport: Viewport = { themeColor: "#0b5f5a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${latin.variable} ${devanagari.variable} ${tamil.variable} ${pen.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
