import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SoundWeb — Visualize the DNA of Your Music",
  description:
    "Transform Spotify playlists into interactive graph visualizations. Explore musical connections between songs through BPM, key, genre, energy, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full dark`}>
      <body className="h-full antialiased">{children}</body>
    </html>
  );
}
