const Community = require("../../models/Community");
const Payment = require("../../models/Payment");
const Invoice = require("../../models/Invoice");
const { getCommunityFinancialSummary } = require("../../utils/financialSummary");
const {
  streamFinancialStatementExcel,
  streamFinancialStatementPdf,
  streamInvoicesDuesExcel,
  streamInvoicesDuesPdf,
} = require("../../utils/financialExport");

const resolveCommunityAndFormat = async (req) => {
  const communityId = req.user.community;
  if (!communityId) {
    const err = new Error("Admin is not assigned to any community.");
    err.statusCode = 400;
    throw err;
  }
  const community = await Community.findById(communityId).select("name");
  const format = String(req.query.format || "pdf").toLowerCase();
  if (!["pdf", "excel"].includes(format)) {
    const err = new Error("Invalid export format. Use 'pdf' or 'excel'.");
    err.statusCode = 400;
    throw err;
  }
  return {
    communityId,
    communityName: community?.name || "HOA Community",
    format,
  };
};

exports.exportFinancialStatement = async (req, res) => {
  try {
    const { communityId, communityName, format } = await resolveCommunityAndFormat(req);
    const [summary, payments] = await Promise.all([
      getCommunityFinancialSummary(communityId),
      Payment.find({ community: communityId, status: "completed" })
        .populate("user", "name email houseNumber")
        .sort({ transactionDate: -1 }),
    ]);

    const payload = {
      communityName,
      ...summary,
      payments,
      includePayments: true,
    };

    if (format === "excel") {
      return await streamFinancialStatementExcel(res, payload);
    }
    return streamFinancialStatementPdf(res, payload);
  } catch (err) {
    if (!res.headersSent) {
      res.status(err.statusCode || 500).json({ success: false, message: err.message });
    }
  }
};

exports.exportInvoicesDues = async (req, res) => {
  try {
    const { communityId, communityName, format } = await resolveCommunityAndFormat(req);
    const onlyPending = String(req.query.scope || "pending").toLowerCase() === "pending";

    const rawInvoices = await Invoice.find({ community: communityId })
      .populate("user", "name email houseNumber")
      .sort({ dueDate: 1, createdAt: -1 });

    const now = new Date();
    const invoices = rawInvoices.map((inv) => {
      const obj = inv.toObject();
      const isOverdue =
        obj.status === "unpaid" && obj.dueDate && new Date(obj.dueDate) < now;
      if (isOverdue) obj.status = "overdue";
      const appliedLateFee = obj.status === "overdue" ? Number(obj.lateFee || 0) : 0;
      obj.appliedLateFee = appliedLateFee;
      obj.totalPayable = Number(obj.amount || 0) + appliedLateFee;
      return obj;
    });

    const payload = {
      communityName,
      invoices,
      onlyPending,
    };

    if (format === "excel") {
      return await streamInvoicesDuesExcel(res, payload);
    }
    return streamInvoicesDuesPdf(res, payload);
  } catch (err) {
    if (!res.headersSent) {
      res.status(err.statusCode || 500).json({ success: false, message: err.message });
    }
  }
};
