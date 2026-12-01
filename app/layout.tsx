import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import ThemeProvider from "@/components/theme-provider";
import "./globals.css";
import { BRAND } from "@/lib/brand";

// Official Ventti face: wordmark, titles and body text (one family). Files live in app/fonts so the
// build never downloads anything (Gold Standard §6.4). OFL licenses next to the files.
const schibsted = localFont({
  variable: "--font-schibsted",
  src: [
    { path: "./fonts/SchibstedGrotesk-Variable.woff2", weight: "400 900", style: "normal" },
    { path: "./fonts/SchibstedGrotesk-Italic-Variable.woff2", weight: "400 900", style: "italic" },
  ],
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

// Receipt face: tickets and amounts that should read like a cash register
const plexMono = localFont({
  variable: "--font-plex-mono",
  src: [
    { path: "./fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  title: BRAND.displayName,
  description: "Gestión para tu negocio: ventas, salón y caja",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: BRAND.displayName, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: BRAND.colors.primary,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${schibsted.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
