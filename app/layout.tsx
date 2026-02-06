import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WineWorth - Find Non-Alcoholic Wine Near You",
  description:
    "Discover stores, bars, and restaurants that sell non-alcoholic wine in your area.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 min-h-screen">{children}</body>
    </html>
  );
}
