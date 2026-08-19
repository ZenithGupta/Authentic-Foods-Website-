"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { COMPANIES, CompanyId, getCompanyOrDefault } from "@/lib/company";
import { downloadReportPDF } from "@/lib/pdf";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ReportEntry {
  customerName: string;
  customerContact: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  orderDate: string;
  paymentStatus: string;
}

interface ItemGroup {
  itemName: string;
  orderCount: number;
  totalQuantity: number;
  totalValue: number;
  entries: ReportEntry[];
}

interface Batch {
  id: string;
  name: string;
  status: "open" | "closed";
}

interface ReportData {
  companyId: CompanyId;
  generatedAt: string;
  orderCount: number;
  itemGroups: ItemGroup[];
  summary: {
    itemName: string;
    orderCount: number;
    totalQuantity: number;
    totalValue: number;
  }[];
  grandTotals: {
    itemCount: number;
    totalOrderLines: number;
    totalQuantity: number;
    totalValue: number;
  };
}

function formatINR(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toLocaleString("en-IN", {
    maximumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
  });
}

function AdminReportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = getCompanyOrDefault(searchParams.get("company"));

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    searchParams.get("batchId") || "current"
  );

  async function loadReport(
    company: CompanyId,
    batchId: string
  ): Promise<ReportData> {
    const res = await fetch(
      `/api/admin/reports/items?company=${company}&batchId=${batchId}`
    );
    if (!res.ok) {
      throw new Error(`Request failed with status ${res.status}`);
    }
    return res.json();
  }

  function applyReport(data: ReportData | null, err: string | null) {
    setReport(data);
    setError(err);
    setLoading(false);
  }

  // Load the list of batches for the batch selector
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/batches?company=${companyId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setBatches(data);
      })
      .catch((err) => console.error("Failed to fetch batches:", err));
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  useEffect(() => {
    let cancelled = false;
    loadReport(companyId, selectedBatchId)
      .then((data) => {
        if (!cancelled) applyReport(data, null);
      })
      .catch((err) => {
        console.error("Failed to fetch item report:", err);
        if (!cancelled) applyReport(null, "Failed to load report data. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, selectedBatchId]);

  function handleBatchChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newBatchId = e.target.value;
    setSelectedBatchId(newBatchId);
    // Persist the selection in the URL so it survives refresh / navigation
    const params = new URLSearchParams(searchParams.toString());
    params.set("batchId", newBatchId);
    router.replace(`/mgmt-panel-8472/reports?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleRetry() {
    setLoading(true);
    loadReport(companyId, selectedBatchId)
      .then((data) => applyReport(data, null))
      .catch((err) => {
        console.error("Failed to fetch item report:", err);
        applyReport(null, "Failed to load report data. Please try again.");
      });
  }

  function handleDownloadPDF() {
    if (!report) return;
    downloadReportPDF(report.itemGroups, report.summary, {
      companyLabel: COMPANIES[report.companyId]?.label ?? report.companyId,
      batchLabel,
    });
  }

  // The "current" option represents the open batch; hide it from the
  // individual-batch list to avoid duplicates, but never remove the batch
  // that is currently selected (that caused the selector to snap back).
  const openBatchId = batches.find((b) => b.status === "open")?.id;
  const individualBatches = batches.filter((b) => b.id !== openBatchId);
  const needsFallbackOption =
    selectedBatchId !== "current" &&
    selectedBatchId !== "all" &&
    !individualBatches.some((b) => b.id === selectedBatchId);

  const currentActiveBatch = batches.find((b) =>
    selectedBatchId === "current" ? b.status === "open" : b.id === selectedBatchId
  );
  const batchLabel =
    selectedBatchId === "all"
      ? "All Batches"
      : currentActiveBatch
      ? currentActiveBatch.name
      : selectedBatchId !== "current" && selectedBatchId !== "all"
      ? "Batch"
      : "Current Open Batch";

  const companyLabel = COMPANIES[companyId]?.label ?? companyId;
  const generatedLabel = report
    ? new Date(report.generatedAt).toLocaleString()
    : null;

  return (
    <div className="space-y-6">
      {/* Header — always visible */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Item-wise Order Report</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {companyLabel} • {batchLabel} •{" "}
            {report ? `${report.orderCount} paid orders` : "loading orders"}•{" "}
            {generatedLabel ? `Generated at ${generatedLabel}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadPDF}
            disabled={!report}
            className="flex-1 sm:flex-none bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            title="Download item report PDF (no amounts)"
          >
            <span>📄</span>
            <span>Download PDF</span>
          </button>
          <div className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-2 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
              Grand Total Value
            </p>
            <p className="text-xl font-extrabold text-[var(--color-primary)]">
              {report ? `₹${formatINR(report.grandTotals.totalValue)}` : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Batch selector — always visible */}
      <div className="bg-white rounded-3xl border border-gray-200 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
            Report Batch:
          </label>
          <select
            value={selectedBatchId}
            onChange={handleBatchChange}
            className="w-full sm:w-auto bg-gray-50 border border-gray-300 font-semibold text-gray-800 text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
          >
            <option value="current">⚡ Current Open Batch</option>
            <option value="all">🌐 All Batches (All Orders)</option>
            {needsFallbackOption && (
              <option value={selectedBatchId}>{batchLabel}</option>
            )}
            {individualBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {b.status === "open" ? " ⚡ (Open)" : " 🔒 (Closed)"}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500">
            Showing <span className="font-bold text-gray-700">{batchLabel}</span>{" "}
            (paid orders only).
          </p>
        </div>
      </div>

      {/* Report content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
          <div className="text-4xl mb-3">⚠️</div>
          <h3 className="font-bold text-gray-800 text-lg mb-1">Something went wrong</h3>
          <p className="text-gray-500 text-sm mb-4">{error}</p>
          <button
            onClick={handleRetry}
            className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-dark)] transition-colors"
          >
            Retry
          </button>
        </div>
      ) : !report ? null : (
        <div className="space-y-8">
          {/* Section 1: Per-item tables — which user ordered each item */}
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Orders by Item</h2>
              <p className="text-sm text-gray-500">
                Every customer who ordered each item, grouped per item with line totals.
              </p>
            </div>

            {report.itemGroups.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <div className="text-4xl mb-3">🍽️</div>
                <h3 className="font-bold text-gray-800 text-lg mb-1">No Orders Yet</h3>
                <p className="text-gray-500 text-sm">
                  Once customers place paid orders, the per-item breakdown will appear here.
                </p>
              </div>
            ) : (
              report.itemGroups.map((group) => (
                <div
                  key={group.itemName}
                  className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-gray-100 bg-gray-50/60">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-gray-900">
                        {group.itemName}
                      </h3>
                      <span className="text-xs font-bold text-gray-500 bg-white px-2.5 py-1 rounded-full shadow-sm border border-gray-200">
                        {group.orderCount} order{group.orderCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-[var(--color-primary)]">
                      ₹{formatINR(group.totalValue)}
                    </span>
                  </div>

                  <div className="px-2 sm:px-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Customer</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Unit Price</TableHead>
                          <TableHead className="text-right">Line Total</TableHead>
                          <TableHead>Payment</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.entries.map((entry, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-semibold text-gray-900">
                              {entry.customerName}
                            </TableCell>
                            <TableCell className="font-mono text-gray-500">
                              {entry.customerContact}
                            </TableCell>
                            <TableCell className="text-right">{entry.quantity}</TableCell>
                            <TableCell className="text-right">
                              ₹{formatINR(entry.unitPrice)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              ₹{formatINR(entry.lineTotal)}
                            </TableCell>
                            <TableCell>
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                  entry.paymentStatus === "paid"
                                    ? "bg-green-100 text-green-700"
                                    : entry.paymentStatus === "failed"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {entry.paymentStatus.toUpperCase()}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell colSpan={2} className="font-bold text-gray-900">
                            Item Total
                          </TableCell>
                          <TableCell className="text-right font-bold">
                            {group.totalQuantity}
                          </TableCell>
                          <TableCell />
                          <TableCell className="text-right font-extrabold text-[var(--color-primary)]">
                            ₹{formatINR(group.totalValue)}
                          </TableCell>
                          <TableCell />
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Section 2: Summary table — all items with counts and values */}
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Item Summary</h2>
              <p className="text-sm text-gray-500">
                Order count and total order value per item across all paid orders.
              </p>
            </div>

            {report.summary.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
                <p className="text-gray-500 text-sm">No items ordered yet.</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm">
                <div className="px-2 sm:px-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[40%]">Item</TableHead>
                        <TableHead className="text-right">Orders</TableHead>
                        <TableHead className="text-right">Total Qty</TableHead>
                        <TableHead className="text-right">Total Order Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.summary.map((row) => (
                        <TableRow key={row.itemName}>
                          <TableCell className="font-semibold text-gray-900">
                            {row.itemName}
                          </TableCell>
                          <TableCell className="text-right">{row.orderCount}</TableCell>
                          <TableCell className="text-right">{row.totalQuantity}</TableCell>
                          <TableCell className="text-right font-medium">
                            ₹{formatINR(row.totalValue)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell className="font-bold text-gray-900">
                          Grand Total ({report.grandTotals.itemCount} items)
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {report.grandTotals.totalOrderLines}
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {report.grandTotals.totalQuantity}
                        </TableCell>
                        <TableCell className="text-right font-extrabold text-[var(--color-primary)]">
                          ₹{formatINR(report.grandTotals.totalValue)}
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AdminReportContent />
    </Suspense>
  );
}
