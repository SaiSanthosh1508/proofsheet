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
  title: "ProofSheet — Ask your spreadsheet anything. Every number comes with receipts.",
  description:
    "ProofSheet computes every number locally in your browser, traces it to source rows, and flags dirty data that changes the answer. Every step routed through Fireworks Nexus Auto.",
  metadataBase: new URL("https://proofsheet.vercel.app"),
  openGraph: {
    title: "ProofSheet — every number comes with receipts",
    description:
      "Drop a messy spend file. Ask in plain English. Numbers are computed locally, traced to rows, and dirty-data traps are flagged — never guessed.",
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
