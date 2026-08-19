"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { COMPANIES, CompanyId, getCompanyOrDefault } from "@/lib/company";

export default function AdminNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Hide nav on login page
  if (pathname === "/mgmt-panel-8472/login") return null;

  const currentCompany = getCompanyOrDefault(searchParams.get("company"));

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCompany = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    params.set("company", newCompany);
    router.push(`${pathname}?${params.toString()}`);
  };

  const getLinkHref = (path: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("company", currentCompany);
    return `${path}?${params.toString()}`;
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href={getLinkHref("/mgmt-panel-8472")}
            className="text-lg font-bold text-[var(--color-primary)] flex items-center gap-1.5"
          >
            <span>🍛</span>
            <span className="hidden sm:inline">Unified Admin</span>
          </Link>
          
          <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-lg">
            <Link
              href={getLinkHref("/mgmt-panel-8472")}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                pathname === "/mgmt-panel-8472"
                  ? "bg-white text-[var(--color-primary)] shadow-sm border border-gray-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Menu
            </Link>
            <Link
              href={getLinkHref("/mgmt-panel-8472/orders")}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                pathname === "/mgmt-panel-8472/orders"
                  ? "bg-white text-[var(--color-primary)] shadow-sm border border-gray-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Orders
            </Link>
            <Link
              href={getLinkHref("/mgmt-panel-8472/reports")}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                pathname === "/mgmt-panel-8472/reports"
                  ? "bg-white text-[var(--color-primary)] shadow-sm border border-gray-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent"
              }`}
            >
              Reports
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="company-select" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Tenant:
            </label>
            <select
              id="company-select"
              value={currentCompany}
              onChange={handleCompanyChange}
              className="text-sm bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent transition-all"
            >
              {Object.entries(COMPANIES).map(([id, company]) => (
                <option key={id} value={id}>
                  {company.label}
                </option>
              ))}
            </select>
          </div>

          <a
            href={COMPANIES[currentCompany].basePath}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium transition-colors hidden md:block flex-shrink-0"
          >
            Open Store ↗
          </a>
          
          <button
            onClick={() => signOut({ callbackUrl: "/mgmt-panel-8472/login" })}
            className="text-xs bg-red-50 text-red-600 hover:bg-red-100 font-semibold px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
          >
            Logout 🚪
          </button>
        </div>
      </div>
    </nav>
  );
}
