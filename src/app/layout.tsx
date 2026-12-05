import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a1410",
};

export const metadata: Metadata = {
  title: "Our Places — A Shared Memory Archive",
  description:
    "A private, collaborative memory archive for our friend group. Relive moments, leave voice notes, unlock time capsules.",
  keywords: ["memories", "friends", "photo album", "time capsule", "shared journal"],
  openGraph: {
    title: "Our Places",
    description: "A private memory archive for friends.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#1a1410] overflow-x-hidden">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
