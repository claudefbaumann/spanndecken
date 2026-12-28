import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Spanndecken-Konfigurator", template: "%s · Spanndecken-Konfigurator" },
  description: "Spanndecken online konfigurieren, kalkulieren und in 3D ansehen.",
};
export const viewport: Viewport = { themeColor: "#b59626" };

// Jede Antwort trägt eine eigene CSP-Nonce und muss darum pro Aufruf entstehen.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de-CH" className={schibsted.variable}>
      <body className="min-h-dvh font-sans antialiased">
        <a href="#inhalt" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
          Zum Inhalt
        </a>
        {children}
      </body>
    </html>
  );
}
