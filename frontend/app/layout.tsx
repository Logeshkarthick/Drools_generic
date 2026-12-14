import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Generic Drools Rule Platform",
  description: "Reusable UI-driven rule engine",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
