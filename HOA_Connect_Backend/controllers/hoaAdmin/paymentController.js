const Payment = require('../../models/Payment');
const Invoice = require('../../models/Invoice');
const BillingConfig = require('../../models/BillingConfig');
const {
  issueInvoicesForCommunity,
  runAutoBillingJob,
} = require('../../utils/billingAutomation');

exports.getPayments = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!req.user.community) {
      return res.status(400).json({ message: "HOA Admin is not assigned to any community" });
    }
    const payments = await Payment.find({ community: req.user.community, status: "completed" })
      .populate('user', 'name email houseNumber')
      .sort({ transactionDate: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching payments', error: err.message });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  try {
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, community: req.user.community },
      req.body,
      { new: true }
    );
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: 'Error updating payment', error: err.message });
  }
};

exports.getPaymentsByDate = async (req, res) => {
  try {
    const communityId = req.user.community;
    const { from, to } = req.query;

    let dateFilter = {};
    if (from && to) {
      dateFilter.transactionDate = {
        $gte: new Date(from),
        $lte: new Date(to),
      };
    } else if (from) {
      dateFilter.transactionDate = { $gte: new Date(from) };
    } else if (to) {
      dateFilter.transactionDate = { $lte: new Date(to) };
    }

    const payments = await Payment.find({
      community: communityId,
      ...dateFilter,
    })
      .populate("user", "name")
      .populate("community", "name")
      .sort({ transactionDate: -1 });

    res.json({ success: true, data: payments });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch payments",
      error: err.message,
    });
  }
};

exports.generateMonthlyInvoices = async (req, res) => {
  try {
    const communityId = req.user.community;
    const {
      title,
      billType = "maintenance",
      amount,
      lateFee = 0,
      dueDate,
      billingMonth,
    } = req.body;

    if (!title || !amount || !dueDate || !billingMonth) {
      return res.status(400).json({
        message: "Title, amount, due date, and billing month are required",
      });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }

    const result = await issueInvoicesForCommunity({
      communityId,
      title,
      billType,
      amount: numericAmount,
      lateFee,
      dueDate,
      billingMonth,
      createdBy: req.user._id,
      sendEmailAlert: false,
    });

    if (result.totalResidents === 0) {
      return res.status(404).json({ message: "No approved residents found in this community" });
    }

    if (result.createdCount === 0) {
      return res.status(400).json({
        message: `Invoices for ${billingMonth} (${billType}) have already been generated for all residents.`,
      });
    }

    res.status(201).json({
      success: true,
      message: `Generated ${result.createdCount} invoice(s) successfully.`,
      count: result.createdCount,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to generate invoices", error: err.message });
  }
};

exports.getBillingConfig = async (req, res) => {
  try {
    const communityId = req.user.community;
    const config = await BillingConfig.findOne({ community: communityId });

    res.status(200).json({
      success: true,
      config: config || {
        community: communityId,
        autoGenerateEnabled: false,
        title: "Monthly Maintenance",
        billType: "maintenance",
        amount: 2000,
        lateFee: 100,
        generationDay: 1,
        dueDaysAfterGeneration: 10,
        sendReminders: true,
        reminderDaysBeforeDue: 3,
        lastGeneratedMonth: "",
        lastRunAt: null,
        lastOverdueCheckAt: null,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load billing settings", error: err.message });
  }
};

exports.saveBillingConfig = async (req, res) => {
  try {
    const communityId = req.user.community;
    const {
      autoGenerateEnabled = false,
      title = "Monthly Maintenance",
      billType = "maintenance",
      amount,
      lateFee = 0,
      generationDay = 1,
      dueDaysAfterGeneration = 10,
      sendReminders = true,
      reminderDaysBeforeDue = 3,
    } = req.body || {};

    const numAmount = Number(amount);
    const numLateFee = Number(lateFee) || 0;
    const numGenDay = Number(generationDay);
    const numDueDays = Number(dueDaysAfterGeneration);
    const numReminderDays = Number(reminderDaysBeforeDue);

    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: "Default billing amount must be greater than 0." });
    }
    if (!Number.isInteger(numGenDay) || numGenDay < 1 || numGenDay > 28) {
      return res.status(400).json({ message: "Generation day must be between 1 and 28." });
    }
    if (!Number.isInteger(numDueDays) || numDueDays < 1 || numDueDays > 28) {
      return res.status(400).json({ message: "Due days after generation must be between 1 and 28." });
    }

    const config = await BillingConfig.findOneAndUpdate(
      { community: communityId },
      {
        community: communityId,
        autoGenerateEnabled: Boolean(autoGenerateEnabled),
        title: String(title || "Monthly Maintenance").trim(),
        billType,
        amount: numAmount,
        lateFee: Math.max(0, numLateFee),
        generationDay: numGenDay,
        dueDaysAfterGeneration: numDueDays,
        sendReminders: Boolean(sendReminders),
        reminderDaysBeforeDue: Math.min(14, Math.max(1, numReminderDays || 3)),
        updatedBy: req.user._id,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      success: true,
      message: "Automated billing schedule saved.",
      config,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to save billing settings", error: err.message });
  }
};

exports.runAutoBillingNow = async (req, res) => {
  try {
    const communityId = req.user.community;
    const config = await BillingConfig.findOne({ community: communityId });
    if (!config) {
      return res.status(400).json({
        message: "Please save your Auto-Billing schedule settings before running manually.",
      });
    }

    const [result] = await runAutoBillingJob({
      targetCommunityId: communityId,
      forceGenerate: true,
    });

    res.status(200).json({
      success: true,
      message: `Auto-billing run complete: ${result.generated.createdCount} invoice(s) created, ${result.overdueUpdated} marked overdue, ${result.remindersSent} reminder(s) sent.`,
      result,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to run automated billing", error: err.message });
  }
};

exports.getCommunityInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.find({ community: req.user.community })
      .populate("user", "name email houseNumber")
      .sort({ createdAt: -1 });

    const now = new Date();
    const enriched = invoices.map((inv) => {
      const obj = inv.toObject();
      if (obj.status === "unpaid" && obj.dueDate && new Date(obj.dueDate) < now) {
        obj.status = "overdue";
      }
      return obj;
    });

    res.status(200).json({ success: true, invoices: enriched });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch invoices", error: err.message });
  }
};
