import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Astera Delivery - Authentic Foods",
  description: "Food delivery ordering for Astera Labs",
  robots: "noindex, nofollow",
};

export default function AsteraLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
