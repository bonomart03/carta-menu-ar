import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const DESCRIPCION =
  "Carta digital con realidad aumentada: mirá cada plato en tu mesa, a tamaño real, antes de pedir.";

export const metadata: Metadata = {
  metadataBase: new URL("https://carta-ar-next.vercel.app"),
  title: "La Cocina de Bono — Carta AR",
  description: DESCRIPCION,
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Carta AR",
    title: "Mirá el plato en tu mesa antes de pedirlo",
    description: DESCRIPCION,
    url: "/",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Carta AR en el móvil" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mirá el plato en tu mesa antes de pedirlo",
    description: DESCRIPCION,
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1a0f0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`dark ${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
