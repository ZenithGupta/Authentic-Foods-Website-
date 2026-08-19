import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface OrderItem {
  itemName: string;
  itemPrice: number;
  quantity: number;
}

interface Order {
  id: string;
  customerName: string;
  customerContact: string;
  totalAmount: number;
  paymentStatus: "pending" | "paid" | "failed";
  cfPaymentId?: string;
  bankReference?: string;
  isFulfilled: boolean;
  orderDate: string;
  items: OrderItem[];
}

interface ReportEntry {
  customerName: string;
  customerContact: string;
  quantity: number;
}

interface ReportGroup {
  itemName: string;
  totalQuantity: number;
  entries: ReportEntry[];
}

export function generateDailyOrdersPDF(orders: Order[], dateLabel: string = "Today"): jsPDF {
  const doc = new jsPDF();

  // Header Branding
  doc.setFontSize(20);
  doc.setTextColor(230, 81, 0); // Primary orange
  doc.text("Authentic Foods", 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Daily Order Summary Report • Date: ${dateLabel}`, 14, 27);
  doc.text(`Generated at: ${new Date().toLocaleString()}`, 14, 32);

  // Summary Metrics Box
  const totalOrders = orders.length;
  const paidOrders = orders.filter((o) => o.paymentStatus === "paid").length;
  const fulfilledOrders = orders.filter((o) => o.isFulfilled).length;
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  doc.setDrawColor(220, 220, 220);
  doc.setFillColor(250, 247, 242);
  doc.roundedRect(14, 37, 182, 22, 3, 3, "FD");

  doc.setFontSize(10);
  doc.setTextColor(40, 40, 40);
  doc.text(`Total Orders: ${totalOrders}`, 20, 46);
  doc.text(`Paid: ${paidOrders}`, 65, 46);
  doc.text(`Fulfilled: ${fulfilledOrders}`, 105, 46);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(230, 81, 0);
  doc.text(`Total Revenue: INR ${totalRevenue}`, 145, 46);

  // Table Data Preparation
  const tableRows = orders.map((order, index) => {
    const itemsSummary = order.items
      .map((i) => `${i.quantity}x ${i.itemName}`)
      .join("\n");

    return [
      (index + 1).toString(),
      order.customerName,
      order.customerContact,
      itemsSummary,
      `INR ${order.totalAmount}`,
      order.paymentStatus.toUpperCase(),
      order.bankReference || "-",
      order.isFulfilled ? "Fulfilled" : "Pending",
    ];
  });

  autoTable(doc, {
    startY: 65,
    head: [
      [
        "#",
        "Customer Name",
        "Contact",
        "Items Ordered",
        "Amount",
        "Payment",
        "Ref / UTR",
        "Fulfillment",
      ],
    ],
    body: tableRows,
    headStyles: {
      fillColor: [230, 81, 0],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [250, 250, 250],
    },
    margin: { left: 14, right: 14 },
  });

  return doc;
}

export function downloadOrdersPDF(orders: Order[], dateLabel: string = "Today") {
  const doc = generateDailyOrdersPDF(orders, dateLabel);
  doc.save(`Authentic_Foods_Orders_${dateLabel.replace(/\s+/g, "_")}.pdf`);
}

export async function shareOrdersPDFToWhatsApp(orders: Order[], dateLabel: string = "Today") {  const doc = generateDailyOrdersPDF(orders, dateLabel);
  const fileName = `Authentic_Foods_Orders_${dateLabel.replace(/\s+/g, "_")}.pdf`;

  // Always download the PDF report so the admin has the file ready to attach
  doc.save(fileName);

  // Generate text summary for WhatsApp
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  let text = `*Authentic Foods - Daily Order Summary (${dateLabel})*\n`;
  text += `Total Orders: ${orders.length} | Revenue: ₹${totalRevenue}\n\n`;

  orders.forEach((o, idx) => {
    const items = o.items.map((i) => `${i.quantity}x ${i.itemName}`).join(", ");
    text += `${idx + 1}. *${o.customerName}* (${o.customerContact})\n`;
    text += `   Items: ${items}\n`;
    text += `   Amount: ₹${o.totalAmount} | ${o.paymentStatus.toUpperCase()}\n\n`;
  });

  // Open WhatsApp Web/App directly
  const encodedText = encodeURIComponent(text);
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
  
  window.open(whatsappUrl, "_blank");
}

/**
 * Generates and downloads a shareable PDF of the item-wise order report.
 * Intentionally contains NO monetary amounts — only customer details and
 * quantities — so it is safe to share with customers/kitchen staff.
 */
export function downloadReportPDF(
  groups: ReportGroup[],
  summary: { itemName: string; totalQuantity: number }[],
  opts: { companyLabel?: string; batchLabel?: string } = {}
): jsPDF {
  const doc = new jsPDF();
  const companyLabel = opts.companyLabel || "Authentic Foods";
  const batchLabel = opts.batchLabel || "All Batches";

  // Header
  doc.setFontSize(20);
  doc.setTextColor(230, 81, 0); // Primary orange
  doc.text("Authentic Foods", 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Item-wise Order Report • ${companyLabel}`, 14, 27);
  doc.text(`Batch: ${batchLabel}`, 14, 32);
  doc.text(`Generated at: ${new Date().toLocaleString()}`, 14, 37);

  let y = 44;

  // Section 1: one table per item with customer details + quantity only
  doc.setFontSize(12);
  doc.setTextColor(40, 40, 40);
  doc.setFont("helvetica", "bold");
  doc.text("Orders by Item", 14, y);
  y += 4;

  if (groups.length === 0) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text("No orders yet for this batch.", 14, y + 4);
  } else {
    groups.forEach((group, idx) => {
      autoTable(doc, {
        startY: y,
        head: [
          [
            {
              content: `${idx + 1}. ${group.itemName}`,
              colSpan: 3,
              styles: { fillColor: [230, 81, 0], fontStyle: "bold" },
            },
          ],
          ["Customer Name", "Contact", "Qty"],
        ],
        body: group.entries.map((e) => [
          e.customerName,
          e.customerContact,
          String(e.quantity),
        ]),
        foot: [
          [
            {
              content: `Total Qty: ${group.totalQuantity}`,
              colSpan: 3,
              styles: { halign: "right", fontStyle: "bold" },
            },
          ],
        ],
        headStyles: { fillColor: [230, 81, 0], textColor: [255, 255, 255], fontSize: 9 },
        footStyles: { fillColor: [245, 245, 245], textColor: [40, 40, 40], fontSize: 9 },
        bodyStyles: { fontSize: 8.5 },
        alternateRowStyles: { fillColor: [250, 250, 250] },
        margin: { left: 14, right: 14 },
        theme: "striped",
      });
      const tableEnd = (doc as unknown as { lastAutoTable?: { finalY?: number } })
        .lastAutoTable?.finalY;
      y = (tableEnd ?? y + 40) + 8;
    });
  }

  // Section 2: summary table — item + total quantity only
  const grandTotalQty = summary.reduce((sum, row) => sum + row.totalQuantity, 0);

  doc.setFontSize(12);
  doc.setTextColor(40, 40, 40);
  doc.setFont("helvetica", "bold");
  doc.text("Item Summary", 14, y + 2);
  y += 6;

  autoTable(doc, {
    startY: y,
    head: [["Item", "Total Qty"]],
    body: summary.map((row) => [row.itemName, String(row.totalQuantity)]),
    foot: [
      [
        {
          content: `Grand Total Qty: ${grandTotalQty}`,
          colSpan: 2,
          styles: { halign: "right", fontStyle: "bold" },
        },
      ],
    ],
    headStyles: { fillColor: [230, 81, 0], textColor: [255, 255, 255], fontSize: 9 },
    footStyles: { fillColor: [245, 245, 245], textColor: [40, 40, 40], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    margin: { left: 14, right: 14 },
    theme: "striped",
  });

  doc.save(`Authentic_Foods_Item_Report_${batchLabel.replace(/\s+/g, "_")}.pdf`);
  return doc;
}
