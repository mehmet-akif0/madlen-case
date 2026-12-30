import type { Metadata, Viewport } from "next";
import { Besley, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { LangProvider } from "@/lib/i18n";
import "./globals.css";

// Besley eski ders kitaplarının kapak harflerini andırır: başlıklarda ve kitaplarda.
const besley = Besley({ subsets: ["latin", "latin-ext"], variable: "--font-besley" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  description: "Öğretmenler ve öğrenciler için üç yapay zekâ destekli araç: ders hazırlığı, soru defteri, değerlendirme.",
};

export const viewport: Viewport = { themeColor: "#dfe1e0" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={`${besley.variable} ${schibsted.variable}`} suppressHydrationWarning>
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
