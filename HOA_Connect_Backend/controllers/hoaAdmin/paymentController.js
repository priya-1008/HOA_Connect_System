const Payment = require('../../models/Payment');
const Invoice = require('../../models/Invoice');
const User = require('../../models/User');
const Notification = require('../../models/Notification');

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

    const residents = await User.find({
      community: communityId,
      role: "resident",
      $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false } }],
    }).select("_id name email");

    if (residents.length === 0) {
      return res.status(404).json({ message: "No approved residents found in this community" });
    }

    const existing = await Invoice.find({
      community: communityId,
      billingMonth,
      billType,
      user: { $in: residents.map((r) => r._id) },
    }).select("user");

    const existingUserSet = new Set(existing.map((e) => e.user.toString()));
    const targetResidents = residents.filter((r) => !existingUserSet.has(r._id.toString()));

    if (targetResidents.length === 0) {
      return res.status(400).json({
        message: `Invoices for ${billingMonth} (${billType}) have already been generated for all residents.`,
      });
    }

    const docs = targetResidents.map((r) => ({
      title: title.trim(),
      billType,
      amount: numericAmount,
      lateFee: Number(lateFee) || 0,
      dueDate: new Date(dueDate),
      billingMonth,
      status: "unpaid",
      community: communityId,
      user: r._id,
      createdBy: req.user._id,
    }));

    const created = await Invoice.insertMany(docs);

    await Notification.create({
      title: `New Bill: ${title.trim()}`,
      message: `A ${billType} invoice of ₹${numericAmount} for ${billingMonth} is due by ${new Date(dueDate).toLocaleDateString()}.`,
      type: "payment",
      community: communityId,
      recipients: targetResidents.map((r) => r._id),
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: `Generated ${created.length} invoice(s) successfully.`,
      count: created.length,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to generate invoices", error: err.message });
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
