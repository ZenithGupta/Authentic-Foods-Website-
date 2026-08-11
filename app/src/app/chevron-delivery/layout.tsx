import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chevron Delivery - Authentic Foods",
  description: "Food delivery ordering for Chevron Campus",
  robots: "noindex, nofollow",
};

export default function ChevronLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
