import type { Metadata } from "next";
import { Inter, Cormorant_Garamond } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Authentic Parathas | Fresh Homemade Indian Vegetarian Parathas",
  description:
    "Order authentic homemade vegetarian parathas in Bangalore. Fresh, made with love using traditional recipes. Preorder online for pickup.",
  keywords:
    "authentic parathas, homemade parathas, vegetarian food, Indian food, Bangalore, Chikkabellandur, preorder food",
  icons: {
    icon: "/landing-page-images/authentic_parathas_logo.jpeg",
    apple: "/landing-page-images/authentic_parathas_logo.jpeg",
  },
  openGraph: {
    title: "Authentic Parathas | Fresh Homemade Indian Vegetarian Parathas",
    description:
      "Order authentic homemade vegetarian parathas in Bangalore. Fresh, made with love using traditional recipes.",
    type: "website",
    images: [
      {
        url: "/landing-page-images/authentic_parathas_logo.jpeg",
        width: 512,
        height: 512,
        alt: "Authentic Parathas Logo",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body className={inter.className}>
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
