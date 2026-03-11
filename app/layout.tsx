import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
  title: "Top-Down Goal & Commission Calculator | David Allen Capital, Inc.",
  description:
    "Premium top-down goal and commission calculator with DAC-style funding lane logic, local trust-first positioning, and sharper funding-fit routing.",
  openGraph: {
    title: "Top-Down Goal & Commission Calculator",
    description:
      "Reverse-engineer monthly income targets into bonus revenue, funded clients, and owner conversations.",
      images: ["/linkedin-banner.jpeg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Top-Down Goal & Commission Calculator",
    description:
      "Reverse-engineer monthly income targets into bonus revenue, funded clients, and owner conversations.",
      images: ["/linkedin-banner.jpeg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body>{children}</body>
    </html>
  );
}