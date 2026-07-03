import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dini | ديني",
  description: "Source-grounded Islamic knowledge chatbot",
  icons: {
    icon: "/dini-logo.svg",
    shortcut: "/dini-logo.svg",
    apple: "/dini-logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
