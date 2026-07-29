import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://amazeing-memory-maze.isaayo15.chatgpt.site"),
  title: "AmazeING — Memory Maze",
  description:
    "Choose your explorer, study the path, and enter a living 3D memory maze across forest, fire, and ice worlds.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "AmazeING — Memory Maze",
    description: "Remember the path. Trust the turn.",
    images: [
      {
        url: "/og.png",
        width: 1680,
        height: 941,
        alt: "Sprig, Ember, and Frost inside the three 3D worlds of AmazeING.",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AmazeING — Memory Maze",
    description: "Remember the path. Trust the turn.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#041513",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
