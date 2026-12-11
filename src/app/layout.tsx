import type { Metadata } from "next";
import "./globals.css";
import { AksesRuangProvider } from "@/context/AksesRuangContext";

export const metadata: Metadata = {
  title: "AksesRuang · Perencana perjalanan",
  description:
    "Bandingkan jalur dan kondisi aksesibilitas koridor Blok M sebelum berangkat. Kelompok 44 · AI4SDGs Lab Indonesia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className="min-h-screen flex flex-col font-sans"
        suppressHydrationWarning
      >
        <AksesRuangProvider>{children}</AksesRuangProvider>
      </body>
    </html>
  );
}

