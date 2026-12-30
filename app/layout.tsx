import type { Metadata, Viewport } from "next";
import { Libre_Caslon_Condensed, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { LangProvider } from "@/lib/i18n";
import "./globals.css";

// Caslon yüzyıllardır kitap basılan bir harftir; dar kesimi başlıklarda ve kapaklarda.
const caslon = Libre_Caslon_Condensed({ subsets: ["latin", "latin-ext"], variable: "--font-caslon" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  description: "Öğretmenler ve öğrenciler için üç yapay zekâ destekli araç: ders hazırlığı, soru defteri, değerlendirme.",
};

export const viewport: Viewport = { themeColor: "#f8f4ed" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={`${caslon.variable} ${schibsted.variable}`} suppressHydrationWarning>
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
