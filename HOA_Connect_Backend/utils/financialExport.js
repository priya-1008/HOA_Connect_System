const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");

const formatDateShort = (val) => {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatRs = (num) => `Rs. ${Number(num || 0).toLocaleString("en-IN")}`;

const styleHeaderRow = (row) => {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF134E4A" },
  };
  row.alignment = { vertical: "middle", horizontal: "left" };
  row.height = 24;
};

const autoFitColumns = (sheet) => {
  sheet.columns.forEach((col) => {
    let maxLen = 12;
    col.eachCell({ includeEmpty: true }, (cell) => {
      const len = cell.value ? String(cell.value).length : 0;
      if (len + 3 > maxLen) maxLen = Math.min(len + 3, 42);
    });
    col.width = maxLen;
  });
};

const ensurePdfSpace = (doc, needed = 70) => {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
};

const drawPdfSectionTitle = (doc, title) => {
  ensurePdfSpace(doc, 50);
  doc.moveDown(0.7);
  doc.font("Helvetica-Bold").fontSize(12).fillColor("#134E4A").text(title);
  doc
    .moveTo(doc.page.margins.left, doc.y + 2)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
    .strokeColor("#CBD5E1")
    .lineWidth(0.8)
    .stroke();
  doc.moveDown(0.4);
  doc.font("Helvetica").fontSize(9.5).fillColor("#1E293B");
};

/**
 * Streams a multi-sheet Financial Statement Excel workbook directly to the HTTP response.
 */
exports.streamFinancialStatementExcel = async (
  res,
  { communityName, totalIncome, totalExpenses, fundBalance, monthlyComparison, categoryBreakdown, expenses, payments, includePayments = true }
) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "HOA Connect System";
  workbook.created = new Date();

  // Sheet 1: Summary
  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.addRow([`${communityName} - Financial Statement`]).font = {
    bold: true,
    size: 14,
    color: { argb: "FF134E4A" },
  };
  summarySheet.addRow([`Generated On: ${formatDateShort(new Date())}`]);
  summarySheet.addRow([]);

  const kpiHeader = summarySheet.addRow(["Metric", "Amount (INR)"]);
  styleHeaderRow(kpiHeader);
  summarySheet.addRow(["Total Income Collected", Number(totalIncome || 0)]);
  summarySheet.addRow(["Total Community Expenses", Number(totalExpenses || 0)]);
  summarySheet.addRow(["Net Fund Balance", Number(fundBalance || 0)]);
  summarySheet.addRow([]);

  const monthlyHeader = summarySheet.addRow(["Month", "Income (INR)", "Expense (INR)", "Net (INR)"]);
  styleHeaderRow(monthlyHeader);
  (monthlyComparison || []).forEach((m) => {
    summarySheet.addRow([m.month, Number(m.income || 0), Number(m.expense || 0), Number(m.net || 0)]);
  });
  summarySheet.addRow([]);

  const catHeader = summarySheet.addRow(["Expense Category", "Total Spent (INR)"]);
  styleHeaderRow(catHeader);
  (categoryBreakdown || []).forEach((c) => {
    summarySheet.addRow([c.category, Number(c.total || 0)]);
  });
  autoFitColumns(summarySheet);

  // Sheet 2: Expenses
  const expSheet = workbook.addWorksheet("Expenses");
  const expHeader = expSheet.addRow(["Date", "Title", "Category", "Vendor", "Amount (INR)", "Notes"]);
  styleHeaderRow(expHeader);
  (expenses || []).forEach((e) => {
    expSheet.addRow([
      formatDateShort(e.date || e.createdAt),
      e.title || "-",
      e.category || "Other",
      e.vendor || "-",
      Number(e.amount || 0),
      e.notes || "",
    ]);
  });
  autoFitColumns(expSheet);

  // Sheet 3: Payments (Admin only)
  if (includePayments) {
    const paySheet = workbook.addWorksheet("Income Payments");
    const payHeader = paySheet.addRow([
      "Date",
      "Resident",
      "House No",
      "Email",
      "Bill Type",
      "Method",
      "Transaction ID",
      "Amount (INR)",
    ]);
    styleHeaderRow(payHeader);
    (payments || []).forEach((p) => {
      paySheet.addRow([
        formatDateShort(p.transactionDate),
        p.user?.name || "-",
        p.user?.houseNumber || "-",
        p.user?.email || "-",
        p.billType || "-",
        p.method || "-",
        p.transactionId || "-",
        Number(p.amount || 0),
      ]);
    });
    autoFitColumns(paySheet);
  }

  const safeSlug = String(communityName || "community")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeSlug}_financial_statement.xlsx"`
  );

  await workbook.xlsx.write(res);
  res.end();
};

/**
 * Streams a formatted Financial Statement PDF directly to the HTTP response.
 */
exports.streamFinancialStatementPdf = (
  res,
  { communityName, totalIncome, totalExpenses, fundBalance, monthlyComparison, categoryBreakdown, expenses, payments, includePayments = true }
) => {
  const safeSlug = String(communityName || "community")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeSlug}_financial_statement.pdf"`
  );

  const doc = new PDFDocument({ margin: 45, size: "A4" });
  doc.pipe(res);

  // Title banner
  doc.font("Helvetica-Bold").fontSize(18).fillColor("#134E4A").text(`${communityName}`);
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor("#0F172A")
    .text("Community Financial Statement");
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor("#64748B")
    .text(`Generated on ${formatDateShort(new Date())}`);
  doc.moveDown(0.8);

  // KPI summary
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#0F172A");
  doc.text(`Total Income Collected:   ${formatRs(totalIncome)}`);
  doc.text(`Total Community Expenses: ${formatRs(totalExpenses)}`);
  doc.text(`Net Fund Balance:         ${formatRs(fundBalance)}`);

  // Monthly comparison
  drawPdfSectionTitle(doc, "Monthly Income vs. Expense");
  if (!monthlyComparison?.length) {
    doc.text("No monthly financial activity recorded.");
  } else {
    monthlyComparison.forEach((m) => {
      ensurePdfSpace(doc, 22);
      doc.text(
        `${m.month.padEnd(10)} | Income: ${formatRs(m.income).padEnd(15)} | Expense: ${formatRs(m.expense).padEnd(15)} | Net: ${formatRs(m.net)}`
      );
    });
  }

  // Category breakdown
  drawPdfSectionTitle(doc, "Expense Breakdown by Category");
  if (!categoryBreakdown?.length) {
    doc.text("No categorized expenses recorded.");
  } else {
    categoryBreakdown.forEach((c) => {
      ensurePdfSpace(doc, 20);
      const pct = totalExpenses > 0 ? Math.round((c.total / totalExpenses) * 100) : 0;
      doc.text(`• ${c.category}: ${formatRs(c.total)} (${pct}%)`);
    });
  }

  // Itemized expenses
  drawPdfSectionTitle(doc, `Expense Ledger (${expenses?.length || 0} entries)`);
  if (!expenses?.length) {
    doc.text("No expenses recorded.");
  } else {
    expenses.forEach((e, idx) => {
      ensurePdfSpace(doc, 28);
      doc
        .font("Helvetica-Bold")
        .text(
          `${idx + 1}. ${e.title || "Expense"} — ${formatRs(e.amount)}`,
          { continued: false }
        );
      doc
        .font("Helvetica")
        .fillColor("#475569")
        .text(
          `   Date: ${formatDateShort(e.date || e.createdAt)} | Category: ${e.category || "Other"} | Vendor: ${e.vendor || "N/A"}`
        )
        .fillColor("#1E293B");
    });
  }

  // Completed payments (Admin export only)
  if (includePayments) {
    drawPdfSectionTitle(doc, `Income / Completed Payments (${payments?.length || 0} entries)`);
    if (!payments?.length) {
      doc.text("No completed payments recorded.");
    } else {
      payments.forEach((p, idx) => {
        ensurePdfSpace(doc, 26);
        doc
          .font("Helvetica-Bold")
          .text(
            `${idx + 1}. ${p.user?.name || "Resident"} ${p.user?.houseNumber ? `(${p.user.houseNumber})` : ""} — ${formatRs(p.amount)}`
          );
        doc
          .font("Helvetica")
          .fillColor("#475569")
          .text(
            `   Date: ${formatDateShort(p.transactionDate)} | Type: ${p.billType || "-"} | Method: ${p.method || "-"} | TXN: ${p.transactionId || "-"}`
          )
          .fillColor("#1E293B");
      });
    }
  }

  doc.end();
};

/**
 * Streams a Pending Dues & Invoices Excel workbook directly to the HTTP response.
 */
exports.streamInvoicesDuesExcel = async (res, { communityName, invoices, onlyPending = false }) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "HOA Connect System";

  const rows = onlyPending
    ? (invoices || []).filter((inv) => inv.status !== "paid")
    : invoices || [];

  const totalPendingAmount = rows
    .filter((i) => i.status !== "paid")
    .reduce((sum, i) => sum + Number(i.totalPayable || i.amount || 0), 0);
  const totalCollected = (invoices || [])
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const summary = workbook.addWorksheet("Dues Summary");
  summary.addRow([`${communityName} - Maintenance & Dues Report`]).font = {
    bold: true,
    size: 14,
    color: { argb: "FF134E4A" },
  };
  summary.addRow([`Generated On: ${formatDateShort(new Date())}`]);
  summary.addRow([]);
  const sHdr = summary.addRow(["Summary Metric", "Value"]);
  styleHeaderRow(sHdr);
  summary.addRow(["Total Invoices in Scope", rows.length]);
  summary.addRow(["Total Collected (Paid Invoices, INR)", totalCollected]);
  summary.addRow(["Total Outstanding Dues (INR)", totalPendingAmount]);
  autoFitColumns(summary);

  const sheet = workbook.addWorksheet(onlyPending ? "Pending Dues" : "All Invoices");
  const header = sheet.addRow([
    "Resident Name",
    "House No",
    "Email",
    "Title",
    "Bill Type",
    "Billing Month",
    "Due Date",
    "Status",
    "Base Amount (INR)",
    "Late Fee (INR)",
    "Total Payable (INR)",
    "Paid Date",
  ]);
  styleHeaderRow(header);

  rows.forEach((inv) => {
    sheet.addRow([
      inv.user?.name || "-",
      inv.user?.houseNumber || "-",
      inv.user?.email || "-",
      inv.title || "-",
      inv.billType || "-",
      inv.billingMonth || "-",
      formatDateShort(inv.dueDate),
      String(inv.status || "unpaid").toUpperCase(),
      Number(inv.amount || 0),
      Number(inv.appliedLateFee || 0),
      Number(inv.totalPayable ?? inv.amount ?? 0),
      inv.paidAt ? formatDateShort(inv.paidAt) : "-",
    ]);
  });
  autoFitColumns(sheet);

  const safeSlug = String(communityName || "community")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
  const suffix = onlyPending ? "pending_dues" : "invoices_report";

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeSlug}_${suffix}.xlsx"`
  );

  await workbook.xlsx.write(res);
  res.end();
};

/**
 * Streams a Pending Dues & Invoices PDF directly to the HTTP response.
 */
exports.streamInvoicesDuesPdf = (res, { communityName, invoices, onlyPending = false }) => {
  const rows = onlyPending
    ? (invoices || []).filter((inv) => inv.status !== "paid")
    : invoices || [];

  const totalPendingAmount = rows
    .filter((i) => i.status !== "paid")
    .reduce((sum, i) => sum + Number(i.totalPayable || i.amount || 0), 0);
  const totalCollected = (invoices || [])
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const safeSlug = String(communityName || "community")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
  const suffix = onlyPending ? "pending_dues" : "invoices_report";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeSlug}_${suffix}.pdf"`
  );

  const doc = new PDFDocument({ margin: 45, size: "A4" });
  doc.pipe(res);

  doc.font("Helvetica-Bold").fontSize(18).fillColor("#134E4A").text(`${communityName}`);
  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor("#0F172A")
    .text(onlyPending ? "Outstanding / Pending Dues Report" : "Community Invoices Report");
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor("#64748B")
    .text(`Generated on ${formatDateShort(new Date())}`);
  doc.moveDown(0.7);

  doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#0F172A");
  doc.text(`Records Included: ${rows.length}`);
  doc.text(`Total Collected (Paid): ${formatRs(totalCollected)}`);
  doc.text(`Total Outstanding Dues: ${formatRs(totalPendingAmount)}`);

  drawPdfSectionTitle(doc, onlyPending ? "Pending & Overdue Residents" : "Invoice Details");

  if (!rows.length) {
    doc.text("No matching invoices found.");
  } else {
    rows.forEach((inv, idx) => {
      ensurePdfSpace(doc, 30);
      const statusLabel = String(inv.status || "unpaid").toUpperCase();
      doc
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text(
          `${idx + 1}. ${inv.user?.name || "Resident"} ${inv.user?.houseNumber ? `(${inv.user.houseNumber})` : ""} — ${formatRs(inv.totalPayable ?? inv.amount)} [${statusLabel}]`
        );
      doc
        .font("Helvetica")
        .fillColor("#475569")
        .text(
          `   ${inv.title || "Invoice"} | Month: ${inv.billingMonth || "-"} | Due: ${formatDateShort(inv.dueDate)}${inv.appliedLateFee ? ` | Late Fee: ${formatRs(inv.appliedLateFee)}` : ""}`
        )
        .fillColor("#1E293B");
    });
  }

  doc.end();
};
