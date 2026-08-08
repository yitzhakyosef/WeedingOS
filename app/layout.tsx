import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  const socialImage = new URL("/og.png", origin).toString();
  return {
    metadataBase: new URL(origin),
    title: "WeddingOS — כל החתונה במקום אחד",
    description: "מערכת ניהול חתונה אישית לאורחים, אולמות, ספקים, תקציב, תשלומים, משימות ומסמכים.",
    applicationName: "WeddingOS",
    openGraph: {
      title: "WeddingOS — כל החתונה במקום אחד",
      description: "מתכננים יחד, מחליטים בביטחון ונשארים בשליטה.",
      type: "website",
      locale: "he_IL",
      images: [{ url: socialImage, width: 1705, height: 909, alt: "WeddingOS — כל החתונה במקום אחד" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "WeddingOS — כל החתונה במקום אחד",
      description: "מתכננים יחד, מחליטים בביטחון ונשארים בשליטה.",
      images: [socialImage],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#163f35",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl">
      <body className={geist.variable}>{children}</body>
    </html>
  );
}
