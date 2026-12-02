import type { Metadata } from "next";
import { Barlow_Condensed, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { LayoutMode } from "@/components/layout-mode";
import { PrototypeBanner } from "@/components/prototype-banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Value Cycle Framework Certification",
    template: "%s · Value Cycle Framework Certification",
  },
  description:
    "Draft prototype of the Flux standard, its courses, and its certifications. Fictional data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} ${mono.variable}`}>
        <LayoutMode />
        <a className="skip" href="#content">
          Skip to content
        </a>
        <SiteHeader />
        <PrototypeBanner />
        <main id="content">
          <div className="frame stack">{children}</div>
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
