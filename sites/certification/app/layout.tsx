import type { Metadata } from "next";
import { LayoutMode } from "@/components/layout-mode";
import { PrototypeBanner } from "@/components/prototype-banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { display, mono, sans } from "./fonts";
import "./globals.css";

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
