import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface ExpensePdfRow {
  title: string;
  category: string;
  amount: number;
  date: string;
  paymentMode: string;
  note?: string;
}

export interface LibraryBillInfo {
  libraryName: string;
  address: string;
  phone: string;
  email: string;
}

export interface ExpensePdfFilters {
  from?: string;
  to?: string;
  category?: string;
  search?: string;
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

export async function downloadExpenseBillPdf(
  rows: ExpensePdfRow[],
  library: LibraryBillInfo,
  filters: ExpensePdfFilters
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const burgundy: [number, number, number] = [90, 11, 13];
  const darkText: [number, number, number] = [38, 28, 23];
  const mutedText: [number, number, number] = [107, 83, 68];
  const borderColor: [number, number, number] = [225, 214, 198];
  const softBg: [number, number, number] = [250, 247, 242];

  // Top thin accent line
  doc.setFillColor(...burgundy);
  doc.rect(0, 0, pageWidth, 3, "F");

  // Logo
  const logoDataUrl = await loadLogoDataUrl("/images/Apna Abhyas Indore EdTech Logo.webp");
  let headerTextX = margin;
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, "PNG", margin, 11, 19, 19, undefined, "FAST");
    headerTextX = margin + 23;
  }

  // Left: Library details
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...burgundy);
  doc.text(library.libraryName || "Apna Abhyas Indore", headerTextX, 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedText);
  if (library.address) doc.text(library.address, headerTextX, 22.5);
  const contactLine = [library.phone, library.email].filter(Boolean).join("  |  ");
  if (contactLine) doc.text(contactLine, headerTextX, 27);

  // Right: Bill meta
  const now = new Date();
  const from = (filters.from || "").trim();
  const to = (filters.to || "").trim();
  const compactFrom = from ? from.replace(/-/g, "") : "ALL";
  const compactTo = to
    ? to.replace(/-/g, "")
    : `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const billNo = `EXP-${compactFrom}-${compactTo}`;
  const generatedStr = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...burgundy);
  doc.text("EXPENSE BILL", pageWidth - margin, 16, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...darkText);
  doc.text(`Bill No: ${billNo}`, pageWidth - margin, 22, { align: "right" });
  doc.setTextColor(...mutedText);
  doc.text(`Date: ${generatedStr}`, pageWidth - margin, 27, { align: "right" });

  // Header bottom divider
  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.5);
  doc.line(margin, 34, pageWidth - margin, 34);

  // Compact filter/period strip
  const periodLabel =
    from && to
      ? `${formatDate(from)} to ${formatDate(to)}`
      : from
        ? `From ${formatDate(from)}`
        : to
          ? `Up to ${formatDate(to)}`
          : "All Dates";

  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, 38, contentWidth, 12, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...darkText);
  doc.text(`Period: `, margin + 4, 45.2);
  const periodPrefixW = doc.getTextWidth("Period: ");
  doc.setFont("helvetica", "normal");
  doc.text(periodLabel, margin + 4 + periodPrefixW, 45.2);

  const catLabel = filters.category?.trim() || "All Categories";
  doc.setFont("helvetica", "bold");
  doc.text(`Category: `, margin + 88, 45.2);
  const catPrefixW = doc.getTextWidth("Category: ");
  doc.setFont("helvetica", "normal");
  doc.text(catLabel, margin + 88 + catPrefixW, 45.2);

  doc.setFont("helvetica", "bold");
  doc.text(`Entries: ${rows.length}`, pageWidth - margin - 4, 45.2, { align: "right" });

  // Table rows
  const totalAmount = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const tableBody = rows.map((r, idx) => [
    String(idx + 1),
    formatDate(r.date),
    r.note ? `${r.title}\n${r.note}` : r.title,
    r.category || "-",
    r.paymentMode || "-",
    Number(r.amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }),
  ]);

  autoTable(doc, {
    startY: 54,
    margin: { left: margin, right: margin, bottom: 26 },
    head: [["#", "Date", "Particulars", "Category", "Mode", "Amount (Rs.)"]],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: burgundy,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
      halign: "left",
      cellPadding: 3,
    },
    bodyStyles: {
      textColor: darkText,
      fontSize: 8.2,
      cellPadding: 2.8,
      lineColor: borderColor,
      lineWidth: 0.2,
      valign: "top",
    },
    alternateRowStyles: {
      fillColor: [252, 250, 246],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 26, halign: "left" },
      2: { cellWidth: "auto", halign: "left" },
      3: { cellWidth: 30, halign: "left" },
      4: { cellWidth: 18, halign: "center" },
      5: { cellWidth: 28, halign: "right", fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "head" && data.column.index === 5) {
        data.cell.styles.halign = "right";
      }
      if (data.section === "head" && (data.column.index === 0 || data.column.index === 4)) {
        data.cell.styles.halign = "center";
      }
    },
  });

  // Grand total block directly below table
  const lastTableY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;
  let y = lastTableY + 4;

  // Ensure space for total + signature
  if (y + 36 > pageHeight - 16) {
    doc.addPage();
    y = 20;
  }

  // Grand Total row box
  doc.setFillColor(...softBg);
  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.45);
  doc.rect(margin, y, contentWidth, 10, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...burgundy);
  doc.text(`Grand Total (${rows.length} ${rows.length === 1 ? "item" : "items"})`, margin + 4, y + 6.6);
  doc.text(formatMoney(totalAmount), pageWidth - margin - 4, y + 6.6, { align: "right" });

  // Amount in words
  y += 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(...mutedText);
  doc.text("In Words:", margin, y);
  const wordsPrefixW = doc.getTextWidth("In Words: ");
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...darkText);
  const wrappedWords = doc.splitTextToSize(
    numberToIndianWords(totalAmount),
    contentWidth - wordsPrefixW - 2
  );
  doc.text(wrappedWords, margin + wordsPrefixW, y);

  // Signature block
  const sigY = y + Math.max(18, wrappedWords.length * 4 + 14);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.3);
  doc.line(margin, sigY - 8, pageWidth - margin, sigY - 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...mutedText);
  doc.text("This is a computer-generated expense bill.", margin, sigY);

  doc.setDrawColor(...burgundy);
  doc.setLineWidth(0.35);
  doc.line(pageWidth - margin - 44, sigY - 1, pageWidth - margin, sigY - 1);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...burgundy);
  doc.text("Authorized Signature", pageWidth - margin - 22, sigY + 4, { align: "center" });

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedText);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  const fileName = `Expense-Bill-${from || "all"}-to-${to || "latest"}.pdf`;
  doc.save(fileName);
}
