import type { Metadata } from "next";
import { Geist, Noto_Sans_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { ensureSeeded } from "@/lib/backup";
import "./globals.css";

const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist" });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic" });

export const metadata: Metadata = {
  title: "Ausbildung Intelligence — Imad",
  description: "بحث وتتبع شركات Technischer Produktdesigner فألمانيا",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  await ensureSeeded();
  return (
    <html lang="ar-MA" dir="rtl" className={`${geist.variable} ${arabic.variable}`}>
      <body className="bg-paper font-sans">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
