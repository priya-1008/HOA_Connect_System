const { getCommunityFinancialSummary } = require("../../utils/financialSummary");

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
