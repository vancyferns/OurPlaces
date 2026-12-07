import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#130E0B",
};

export const metadata: Metadata = {
  title: "Keepsly — Private Social Memory Galleries",
  description:
    "Collaborative trip albums stored in each friend's own Cloudinary account with owner-enforced download and resharing privacy locks.",
  keywords: ["memories", "friends", "photo gallery", "private sharing", "Keepsly", "Cloudinary"],
  openGraph: {
    title: "Keepsly",
    description: "Private collaborative galleries stored on your own cloud, shared only with the friends you choose.",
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
      className={`${playfair.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#130E0B] text-[#F7F1E8] overflow-x-hidden">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
