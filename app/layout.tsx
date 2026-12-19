import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProofSheet — Your AI said this about your data. Every number comes with receipts.",
  description:
    "Paste any AI answer about a spreadsheet. ProofSheet extracts every number, recomputes it locally in your browser, and stamps each claim verified, wrong or unsupported — with source rows and code. Or ask the file yourself. Every step routed through Fireworks Nexus Auto.",
  metadataBase: new URL("https://quick-dune-iyican5.tmp.now"),
  openGraph: {
    title: "ProofSheet — every number comes with receipts",
    description:
      "Your AI said this about your data. ProofSheet checks every number locally against the file, stamps each claim verified / wrong / unsupported, and shows the receipts.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${instrument.variable}`}>
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
