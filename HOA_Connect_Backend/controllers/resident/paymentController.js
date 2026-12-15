const Payment = require("../../models/Payment");
const Receipt = require("../../models/Receipt");
const Notification = require("../../models/Notification");
const generatePdfReceipt = require("../../utils/generatePdfReceipt");
const User = require("../../models/User");
const Community = require("../../models/Community");
const path = require("path");
const fs = require("fs");

exports.initiatePayment = async (req, res) => {
  try {
    const { amount, billType, method } = req.body;
    const userId = req.user._id;
    const communityId = req.user.community;

    if (!userId || !communityId) {
      return res
        .status(400)
        .json({ message: "User must belong to a community to make payments" });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }

    const transactionId = "TXN-" + Date.now();

    const payment = await Payment.create({
      amount: numericAmount,
      method,
      billType,
      community: communityId,
      user: userId,
      status: "pending",
      transactionId,
    });

    res.json({
      message: "Payment initiated",
      paymentId: payment._id,
      transactionId: payment.transactionId,
    });
  } catch (err) {
    res.status(500).json({ message: "Payment failed", error: err.message });
  }
};

exports.paymentSuccess = async (req, res) => {
  try {
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: "completed", transactionDate: new Date() },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    let receipt = await Receipt.findOne({ paymentId: payment._id });
    if (!receipt) {
      receipt = await Receipt.create({
        paymentId: payment._id,
        user: payment.user,
        community: payment.community,
        amount: payment.amount,
        transactionId: payment.transactionId,
        billType: payment.billType,
      });
    }

    const user = await User.findById(payment.user);
    const community = await Community.findById(payment.community);

    // Generate PDF
    const pdfPath = await generatePdfReceipt(receipt, user, community);

    // Save path to DB
    receipt.pdfPath = pdfPath;
    await receipt.save();

    res.json({
      message: "Payment completed & receipt generated",
      receiptId: receipt._id,
      pdf: pdfPath,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error updating payment", error: err.message });
  }
};

exports.downloadReceipt = async (req, res) => {
  try {
    const transactionId = req.params.transactionId;

    const receipt = await Receipt.findOne({ transactionId });

    if (!receipt) {
      return res.status(404).json({ message: "Receipt not found" });
    }

    if (
      req.user.role === "resident" &&
      receipt.user &&
      receipt.user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Unauthorized receipt access" });
    }

    let filePath = receipt.pdfPath ? path.resolve(receipt.pdfPath) : null;

    // Regenerate on-demand if missing from ephemeral disk storage
    if (!filePath || !fs.existsSync(filePath)) {
      const user = await User.findById(receipt.user);
      const community = await Community.findById(receipt.community);
      if (!user || !community) {
        return res.status(404).json({ message: "Receipt metadata incomplete" });
      }
      const regeneratedPath = await generatePdfReceipt(receipt, user, community);
      receipt.pdfPath = regeneratedPath;
      await receipt.save();
      filePath = path.resolve(regeneratedPath);
    }

    res.setHeader("Content-Type", "application/pdf");
    res.download(filePath, `receipt_${transactionId}.pdf`);

  } catch (err) {
    res
      .status(500)
      .json({ message: "Error downloading receipt", error: err.message });
  }
};

exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const payments = await Payment.find({ user: userId,status: { $in: ["completed", "failed"] } })
      .populate("community", "name")
      .sort({ transactionDate: -1 });

    res.json({ success: true, payments });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error fetching payment history" });
  }
};

// PUT /resident/payment/:id/cancel
exports.cancelPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (payment.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Payment already processed" });
    }

    payment.status = "failed";
    await payment.save();

    res.json({ success: true, message: "Payment cancelled" });
  } catch (error) {
    res.status(500).json({ message: "Cancel failed" });
  }
};