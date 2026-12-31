import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jaka piosenka?",
  description: "Wspólny quiz muzyczny na telewizor i telefony.",
  icons: {
    icon: "/play/record.svg",
    shortcut: "/play/record.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
