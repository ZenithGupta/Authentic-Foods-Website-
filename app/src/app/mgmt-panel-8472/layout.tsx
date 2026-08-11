import type { Metadata } from "next";
import { Suspense } from "react";
import AdminNav from "@/components/AdminNav";

export const metadata: Metadata = {
  title: "Admin Dashboard - Authentic Parathas",
  description: "Manage menu, orders, and settings for Authentic Parathas.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<div className="h-16 bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm" />}>
        <AdminNav />
      </Suspense>
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
