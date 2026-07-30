"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

export default function AdminNav() {
  const pathname = usePathname();

  // Hide nav on login page
  if (pathname === "/astera-food-delivery-1536/admin/login") return null;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link
            href="/astera-food-delivery-1536/admin"
            className="text-lg font-bold text-[var(--color-primary)] flex items-center gap-1.5"
          >
            <span>🍛</span>
            <span>Admin</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/astera-food-delivery-1536/admin"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname === "/astera-food-delivery-1536/admin"
                  ? "bg-orange-50 text-[var(--color-primary)]"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Menu
            </Link>
            <Link
              href="/astera-food-delivery-1536/admin/orders"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname === "/astera-food-delivery-1536/admin/orders"
                  ? "bg-orange-50 text-[var(--color-primary)]"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Orders
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/astera-food-delivery-1536"
            className="text-xs text-gray-500 hover:text-gray-700 transition-colors hidden sm:block"
          >
            ← View Customer Site
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/astera-food-delivery-1536/admin/login" })}
            className="text-xs bg-red-50 text-red-600 hover:bg-red-100 font-semibold px-3 py-1.5 rounded-lg transition-colors"
          >
            Logout 🚪
          </button>
        </div>
      </div>
    </nav>
  );
}
