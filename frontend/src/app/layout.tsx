import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Farm Rich | Abuja Scheduled Fresh Produce & Curated Boxes",
  description:
    "You plan it. We source it fresh. Every week. Demand-led curated farm boxes and 4-week fresh produce subscriptions delivered across Abuja before the Thursday 6:00 PM WAT cut-off.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakartaSans.variable} scroll-smooth`}
    >
      <body className="bg-farm-cream text-farm-charcoal font-sans antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
