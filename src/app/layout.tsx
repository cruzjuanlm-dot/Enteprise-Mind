import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./v2.css";

// Self-hosted SIL OFL latin cuts in ./fonts. next/font/google fetches CSS
// during `next build`, so a fonts.googleapis.com blip can fail production.
const sans = localFont({
  src: [
    { path: "./fonts/inter/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/inter/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/inter/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/inter/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sans-face",
  display: "swap",
});
const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono/jetbrains-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jetbrains-mono/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jetbrains-mono/jetbrains-mono-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-mono-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Flux",
  description:
    "Review proposed decisions and tasks before they become shared context, and browse the governed knowledge catalog.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
