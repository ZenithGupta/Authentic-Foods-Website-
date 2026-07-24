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

export async function shareOrdersPDFToWhatsApp(orders: Order[], dateLabel: string = "Today") {
  const doc = generateDailyOrdersPDF(orders, dateLabel);
  const pdfBlob = doc.output("blob");
  const fileName = `Authentic_Foods_Orders_${dateLabel.replace(/\s+/g, "_")}.pdf`;
  const file = new File([pdfBlob], fileName, { type: "application/pdf" });

  // Use Web Share API if supported
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Authentic Foods Order Summary (${dateLabel})`,
        text: `Here is the daily order summary for Authentic Foods (${dateLabel}).`,
        files: [file],
      });
      return;
    } catch (err) {
      console.log("Web Share cancelled or failed, falling back to WhatsApp link", err);
    }
  }

  // Fallback: Generate text summary and open WhatsApp link
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  let text = `*Authentic Foods - Daily Order Summary (${dateLabel})*\n`;
  text += `Total Orders: ${orders.length} | Revenue: ₹${totalRevenue}\n\n`;

  orders.forEach((o, idx) => {
    const items = o.items.map((i) => `${i.quantity}x ${i.itemName}`).join(", ");
    text += `${idx + 1}. *${o.customerName}* (${o.customerContact})\n`;
    text += `   Items: ${items}\n`;
    text += `   Amount: ₹${o.totalAmount} | ${o.paymentStatus.toUpperCase()} | ${o.isFulfilled ? "Fulfilled ✓" : "Pending ⏳"}\n\n`;
  });

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, "_blank");
}
