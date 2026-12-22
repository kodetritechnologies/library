import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { LibraryBillInfo } from "./expense-pdf";

export interface ReceiptPdfData {
  receiptNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  planName?: string;
  seatNumber?: string;
  amount: number;
  discount?: number;
  securityDeposit?: number;
  paymentMode: string;
  transactionRef?: string;
  status: string;
  paidAt: string;
  notes?: string;
  collectedBy?: string;
}

function formatDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "-";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatMoney(val: number): string {
  return `Rs. ${Number(val || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function numberToIndianWords(num: number): string {
  const n = Math.round(Math.max(0, num));
  if (n === 0) return "Zero Rupees Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return `${tens[t]}${o ? ` ${ones[o]}` : ""}`;
  };

  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h ? `${ones[h]} Hundred` : ""}${h && r ? " " : ""}${r ? twoDigits(r) : ""}`;
  };

  let rem = n;
  const parts: string[] = [];
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rem) parts.push(threeDigits(rem));

  return `Rupees ${parts.join(" ")} Only`;
}

async function loadLogoDataUrl(url: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const loaded = await new Promise<boolean>((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
    if (!loaded || !img.naturalWidth) return null;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function downloadFeeReceiptPdf(
  payment: ReceiptPdfData,
  library: LibraryBillInfo
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const burgundy: [number, number, number] = [90, 11, 13];
  const darkText: [number, number, number] = [38, 28, 23];
  const mutedText: [number, number, number] = [107, 83, 68];
  const borderColor: [number, number, number] = [225, 214, 198];
  const softBg: [number, number, number] = [250, 247, 242];

  // Outer receipt border frame (classic single-sheet bill look)
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin - 3, 10, contentWidth + 6, 148, 2, 2);

  // Top burgundy accent bar inside frame
  doc.setFillColor(...burgundy);
  doc.rect(margin - 3, 10, contentWidth + 6, 3, "F");

  // Logo
  const logoDataUrl = await loadLogoDataUrl("/images/Apna Abhyas Indore EdTech Logo.webp");
  let headerTextX = margin + 1;
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, "PNG", margin + 1, 18, 17, 17, undefined, "FAST");
    headerTextX = margin + 21;
  }

  // Left: Library details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14.5);
  doc.setTextColor(...burgundy);
  doc.text(library.libraryName || "Apna Abhyas Indore", headerTextX, 23.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...mutedText);
  if (library.address) doc.text(library.address, headerTextX, 28.5);
  const contactLine = [library.phone, library.email].filter(Boolean).join("  |  ");
  if (contactLine) doc.text(contactLine, headerTextX, 33);

  // Right: Receipt info
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...burgundy);
  doc.text("FEE RECEIPT", pageWidth - margin - 1, 22.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...darkText);
  doc.text(`Receipt No: ${payment.receiptNumber || "-"}`, pageWidth - margin - 1, 28, {
    align: "right",
  });
  doc.setTextColor(...mutedText);
  doc.text(`Date: ${formatDate(payment.paidAt)}`, pageWidth - margin - 1, 33, {
    align: "right",
  });

  // Divider
  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.45);
  doc.line(margin, 39, pageWidth - margin, 39);

  // Compact two-column info box
  const infoY = 43;
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, infoY, contentWidth, 24, 1.5, 1.5, "FD");

  // Left column: Received From
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...mutedText);
  doc.text("RECEIVED FROM", margin + 4, infoY + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...darkText);
  doc.text(payment.customerName || "-", margin + 4, infoY + 11);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mutedText);
  if (payment.customerPhone) doc.text(payment.customerPhone, margin + 4, infoY + 16);
  if (payment.customerEmail) doc.text(payment.customerEmail, margin + 4, infoY + 20.5);

  // Right column: Payment Details
  const rightColX = margin + contentWidth / 2 + 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...mutedText);
  doc.text("PAYMENT DETAILS", rightColX, infoY + 5.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...darkText);
  doc.text(`Plan: ${payment.planName || "-"}`, rightColX, infoY + 11);
  doc.text(
    `Seat: ${payment.seatNumber || "-"}    |    Mode: ${payment.paymentMode || "-"}`,
    rightColX,
    infoY + 16
  );
  const statusText = `Status: ${String(payment.status || "paid").toUpperCase()}`;
  const refText = payment.transactionRef ? `    |    Ref: ${payment.transactionRef}` : "";
  doc.text(`${statusText}${refText}`, rightColX, infoY + 20.5);

  // Table rows
  const feeAmount = Number(payment.amount || 0);
  const deposit = Number(payment.securityDeposit || 0);
  const discount = Number(payment.discount || 0);
  const totalReceived = feeAmount + deposit;

  const bodyRows: string[][] = [
    [
      "1",
      payment.planName ? `Membership Fee (${payment.planName})` : "Membership Fee",
      feeAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 }),
    ],
  ];
  let idx = 2;
  if (deposit > 0) {
    bodyRows.push([
      String(idx++),
      "Refundable Security Deposit",
      deposit.toLocaleString("en-IN", { maximumFractionDigits: 2 }),
    ]);
  }
  if (discount > 0) {
    bodyRows.push([
      String(idx++),
      "Discount Applied (included above)",
      `- ${discount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
    ]);
  }

  autoTable(doc, {
    startY: 72,
    margin: { left: margin, right: margin },
    head: [["#", "Description", "Amount (Rs.)"]],
    body: bodyRows,
    theme: "grid",
    headStyles: {
      fillColor: burgundy,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: 3,
    },
    bodyStyles: {
      textColor: darkText,
      fontSize: 8.5,
      cellPadding: 3,
      lineColor: borderColor,
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      1: { cellWidth: "auto", halign: "left" },
      2: { cellWidth: 36, halign: "right", fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "head" && data.column.index === 0) {
        data.cell.styles.halign = "center";
      }
      if (data.section === "head" && data.column.index === 2) {
        data.cell.styles.halign = "right";
      }
    },
  });

  const lastY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 95;
  let y = lastY + 3;

  // Total Received Bar
  doc.setFillColor(...softBg);
  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.4);
  doc.rect(margin, y, contentWidth, 10, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...burgundy);
  doc.text(`Total Received (${String(payment.status || "paid").toUpperCase()})`, margin + 4, y + 6.5);
  doc.text(formatMoney(totalReceived), pageWidth - margin - 4, y + 6.5, { align: "right" });

  // Amount in words
  y += 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...mutedText);
  doc.text("In Words:", margin, y);
  const wordsW = doc.getTextWidth("In Words: ");
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...darkText);
  const wrapped = doc.splitTextToSize(numberToIndianWords(totalReceived), contentWidth - wordsW - 2);
  doc.text(wrapped, margin + wordsW, y);

  if (payment.notes) {
    y += wrapped.length * 4 + 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...mutedText);
    doc.text("Notes:", margin, y);
    const notesW = doc.getTextWidth("Notes: ");
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...darkText);
    const wrappedNotes = doc.splitTextToSize(payment.notes, contentWidth - notesW - 2);
    doc.text(wrappedNotes, margin + notesW, y);
  }

  // Footer inside frame
  const footerY = 148;
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.25);
  doc.line(margin, footerY - 8, pageWidth - margin, footerY - 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...mutedText);
  doc.text(`Collected by: ${payment.collectedBy || "Admin"}`, margin, footerY - 2);
  doc.text("This is a computer-generated fee receipt.", margin, footerY + 2.5);

  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.35);
  doc.line(pageWidth - margin - 42, footerY - 2, pageWidth - margin, footerY - 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...burgundy);
  doc.text("Authorized Signature", pageWidth - margin - 21, footerY + 2.5, {
    align: "center",
  });

  const safeReceipt = String(payment.receiptNumber || "receipt").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`Fee-Receipt-${safeReceipt}.pdf`);
}
