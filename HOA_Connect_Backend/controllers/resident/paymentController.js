const Payment = require("../../models/Payment");
const Receipt = require("../../models/Receipt");
const Invoice = require("../../models/Invoice");
const generatePdfReceipt = require("../../utils/generatePdfReceipt");
const sendEmail = require("../../utils/sendEmail");
const User = require("../../models/User");
const Community = require("../../models/Community");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

exports.getMyInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.find({ user: req.user._id }).sort({
      dueDate: 1,
      createdAt: -1,
    });

    const now = new Date();
    const enriched = invoices.map((inv) => {
      const obj = inv.toObject();
      const isOverdue =
        obj.status === "unpaid" && obj.dueDate && new Date(obj.dueDate) < now;
      if (isOverdue) obj.status = "overdue";
      obj.isOverdue = isOverdue;
      obj.totalPayable = obj.amount + (isOverdue ? obj.lateFee || 0 : 0);
      return obj;
    });

    res.status(200).json({ success: true, invoices: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error loading invoices", error: err.message });
  }
};

exports.initiatePayment = async (req, res) => {
  try {
    const { amount, billType, method, invoiceId } = req.body;
    const userId = req.user._id;
    const communityId = req.user.community;

    if (!userId || !communityId) {
      return res
        .status(400)
        .json({ message: "User must belong to a community to make payments" });
    }

    let finalAmount = Number(amount);
    let finalBillType = billType;
    let linkedInvoiceId = undefined;

    if (invoiceId) {
      const invoice = await Invoice.findOne({ _id: invoiceId, user: userId });
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      if (invoice.status === "paid") {
        return res.status(400).json({ message: "This invoice is already paid" });
      }
      const isOverdue = invoice.dueDate && new Date(invoice.dueDate) < new Date();
      finalAmount = invoice.amount + (isOverdue ? invoice.lateFee || 0 : 0);
      finalBillType = invoice.billType;
      linkedInvoiceId = invoice._id;
    }

    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }

    const transactionId = "TXN-" + Date.now();

    const payment = await Payment.create({
      amount: finalAmount,
      method,
      billType: finalBillType,
      community: communityId,
      user: userId,
      invoice: linkedInvoiceId,
      status: "pending",
      transactionId,
    });

    res.json({
      message: "Payment initiated",
      paymentId: payment._id,
      transactionId: payment.transactionId,
      amount: payment.amount,
      billType: payment.billType,
    });
  } catch (err) {
    res.status(500).json({ message: "Payment failed", error: err.message });
  }
};

exports.paymentSuccess = async (req, res) => {
  try {
    const { gatewayOrderId, gatewayPaymentId, gatewaySignature } = req.body || {};

    // Verify gateway signature automatically if Razorpay keys & signature are supplied
    if (process.env.RAZORPAY_KEY_SECRET && gatewayOrderId && gatewayPaymentId && gatewaySignature) {
      const expected = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${gatewayOrderId}|${gatewayPaymentId}`)
        .digest("hex");
      if (expected !== gatewaySignature) {
        return res.status(400).json({ message: "Payment signature verification failed" });
      }
    }

    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      {
        status: "completed",
        transactionDate: new Date(),
        ...(gatewayOrderId ? { gatewayOrderId } : {}),
        ...(gatewayPaymentId ? { gatewayPaymentId } : {}),
      },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    if (payment.invoice) {
      await Invoice.findByIdAndUpdate(payment.invoice, {
        status: "paid",
        paymentId: payment._id,
        paidAt: new Date(),
      });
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

    // Auto-email PDF receipt (non-blocking)
    if (user?.email) {
      sendEmail(
        user.email,
        `HOA Connect - Payment Receipt (${payment.transactionId})`,
        `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0f766e;margin-top:0;">Payment Confirmed</h2>
          <p>Hello ${user.name},</p>
          <p>Thank you for your payment to <strong>${community?.name || "your HOA"}</strong>.</p>
          <p><strong>Transaction ID:</strong> ${payment.transactionId}<br/>
          <strong>Bill Type:</strong> ${payment.billType}<br/>
          <strong>Amount Paid:</strong> ₹${payment.amount}</p>
          <p>Your PDF receipt is attached to this email.</p>
        </div>`,
        [
          {
            filename: `receipt_${payment.transactionId}.pdf`,
            path: path.resolve(pdfPath),
          },
        ]
      ).catch((e) => console.error("Receipt email error:", e.message));
    }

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

    const payments = await Payment.find({ user: userId, status: { $in: ["completed", "failed"] } })
      .populate("community", "name")
      .sort({ transactionDate: -1 });

    res.json({ success: true, payments });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error fetching payment history" });
  }
};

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
