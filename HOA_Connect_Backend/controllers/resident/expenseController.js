const Community = require("../../models/Community");
const { getCommunityFinancialSummary } = require("../../utils/financialSummary");
const {
  streamFinancialStatementExcel,
  streamFinancialStatementPdf,
} = require("../../utils/financialExport");

exports.getFinancialLedger = async (req, res) => {
  try {
    if (!req.user.community) {
      return res.status(400).json({ message: "User is not linked to any community." });
    }

    const summary = await getCommunityFinancialSummary(req.user.community);
    res.status(200).json({ success: true, ...summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.exportFinancialLedger = async (req, res) => {
  try {
    if (!req.user.community) {
      return res.status(400).json({ message: "User is not linked to any community." });
    }
    const format = String(req.query.format || "pdf").toLowerCase();
    if (!["pdf", "excel"].includes(format)) {
      return res.status(400).json({ message: "Invalid export format. Use 'pdf' or 'excel'." });
    }

    const [community, summary] = await Promise.all([
      Community.findById(req.user.community).select("name"),
      getCommunityFinancialSummary(req.user.community),
    ]);

    const payload = {
      communityName: community?.name || "HOA Community",
      ...summary,
      payments: [],
      includePayments: false,
    };

    if (format === "excel") {
      return await streamFinancialStatementExcel(res, payload);
    }
    return streamFinancialStatementPdf(res, payload);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};
