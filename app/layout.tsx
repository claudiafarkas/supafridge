import type { Metadata, Viewport } from "next";
import { Caveat, Fraunces, Outfit, Syne } from "next/font/google";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const syne = Syne({ subsets: ["latin"], variable: "--font-syne" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#efe8df",
};

export const metadata: Metadata = {
  title: "Supafridge",
  description: "A shared fridge door with a whiteboard, a selfie frame, a photo strip, and reminders.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${fraunces.variable} ${syne.variable} ${caveat.variable}`}>{children}</body>
    </html>
  );
}
