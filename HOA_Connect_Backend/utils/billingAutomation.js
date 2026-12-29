const cron = require("node-cron");
const BillingConfig = require("../models/BillingConfig");
const Invoice = require("../models/Invoice");
const User = require("../models/User");
const Notification = require("../models/Notification");
const sendEmail = require("./sendEmail");

const MS_PER_DAY = 24 * 60 * 60 * 1000;
let billingTask = null;

const getBillingMonthString = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

/**
 * Generates invoices for all approved residents of a community who do not yet have
 * an invoice for the given billingMonth and billType.
 */
const issueInvoicesForCommunity = async ({
  communityId,
  title,
  billType = "maintenance",
  amount,
  lateFee = 0,
  dueDate,
  billingMonth,
  createdBy = null,
  sendEmailAlert = false,
}) => {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  const residents = await User.find({
    community: communityId,
    role: "resident",
    $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false } }],
  }).select("_id name email");

  if (residents.length === 0) {
    return { createdCount: 0, skippedCount: 0, totalResidents: 0 };
  }

  const existing = await Invoice.find({
    community: communityId,
    billingMonth,
    billType,
    user: { $in: residents.map((r) => r._id) },
  }).select("user");

  const existingSet = new Set(existing.map((e) => e.user.toString()));
  const targetResidents = residents.filter((r) => !existingSet.has(r._id.toString()));

  if (targetResidents.length === 0) {
    return {
      createdCount: 0,
      skippedCount: residents.length,
      totalResidents: residents.length,
    };
  }

  const parsedDueDate = new Date(dueDate);
  const docs = targetResidents.map((r) => ({
    title: String(title).trim(),
    billType,
    amount: numericAmount,
    lateFee: Number(lateFee) || 0,
    dueDate: parsedDueDate,
    billingMonth,
    status: "unpaid",
    community: communityId,
    user: r._id,
    ...(createdBy ? { createdBy } : {}),
  }));

  const created = await Invoice.insertMany(docs);

  await Notification.create({
    title: `New Bill: ${String(title).trim()}`,
    message: `A ${billType} invoice of ₹${numericAmount} for ${billingMonth} is due by ${parsedDueDate.toLocaleDateString()}.`,
    type: "payment",
    community: communityId,
    recipients: targetResidents.map((r) => r._id),
    ...(createdBy ? { createdBy } : {}),
  });

  if (sendEmailAlert) {
    targetResidents.forEach((resident) => {
      if (!resident.email) return;
      sendEmail(
        resident.email,
        `HOA Connect - New ${billType} Invoice (${billingMonth})`,
        `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0f766e;margin-top:0;">New Maintenance Invoice</h2>
          <p>Hello ${resident.name || "Resident"},</p>
          <p>Your <strong>${String(title).trim()}</strong> invoice for <strong>${billingMonth}</strong> has been generated.</p>
          <p><strong>Amount:</strong> ₹${numericAmount}<br/>
          <strong>Due Date:</strong> ${parsedDueDate.toLocaleDateString()}<br/>
          <strong>Late Fee (after due date):</strong> ₹${Number(lateFee) || 0}</p>
          <p>Please log in to HOA Connect to complete your payment on time.</p>
        </div>`
      ).catch((e) => console.error("Invoice email error:", e.message));
    });
  }

  return {
    createdCount: created.length,
    skippedCount: existingSet.size,
    totalResidents: residents.length,
  };
};

/**
 * Updates unpaid past-due invoices to `overdue` and dispatches throttled upcoming/overdue reminders.
 */
const processOverdueAndReminders = async ({
  communityId = null,
  sendReminders = true,
  reminderDaysBeforeDue = 3,
} = {}) => {
  const now = new Date();
  const scopeFilter = communityId ? { community: communityId } : {};

  // 1. Mark overdue invoices persistently
  const overdueUpdate = await Invoice.updateMany(
    { ...scopeFilter, status: "unpaid", dueDate: { $lt: now } },
    { $set: { status: "overdue" } }
  );

  let remindersSent = 0;
  if (!sendReminders) {
    return { overdueUpdated: overdueUpdate.modifiedCount || 0, remindersSent };
  }

  // 2. Send reminders (throttled to max once every 3 days per invoice)
  const threeDaysAgo = new Date(now.getTime() - 3 * MS_PER_DAY);
  const upcomingCutoff = new Date(now.getTime() + reminderDaysBeforeDue * MS_PER_DAY);

  const candidates = await Invoice.find({
    ...scopeFilter,
    status: { $in: ["unpaid", "overdue"] },
    dueDate: { $lte: upcomingCutoff },
    $or: [
      { lastReminderSentAt: { $exists: false } },
      { lastReminderSentAt: null },
      { lastReminderSentAt: { $lte: threeDaysAgo } },
    ],
  }).populate("user", "name email");

  for (const inv of candidates) {
    if (!inv.user?._id) continue;
    const isOverdue = inv.status === "overdue" || new Date(inv.dueDate) < now;
    const totalPayable = Number(inv.amount || 0) + (isOverdue ? Number(inv.lateFee || 0) : 0);

    await Notification.create({
      title: isOverdue
        ? `Overdue Bill Reminder: ${inv.title}`
        : `Upcoming Bill Due: ${inv.title}`,
      message: isOverdue
        ? `Your ${inv.billingMonth} invoice is overdue. Total payable including late fee: ₹${totalPayable}.`
        : `Reminder: Your ${inv.billingMonth} invoice of ₹${inv.amount} is due on ${new Date(inv.dueDate).toLocaleDateString()}.`,
      type: "payment",
      community: inv.community,
      recipients: [inv.user._id],
    });

    if (inv.user.email) {
      sendEmail(
        inv.user.email,
        isOverdue
          ? `HOA Connect - Overdue Invoice Reminder (${inv.billingMonth})`
          : `HOA Connect - Payment Due Reminder (${inv.billingMonth})`,
        `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:${isOverdue ? "#dc2626" : "#0f766e"};margin-top:0;">${
            isOverdue ? "Overdue Maintenance Notice" : "Upcoming Payment Reminder"
          }</h2>
          <p>Hello ${inv.user.name || "Resident"},</p>
          <p><strong>Invoice:</strong> ${inv.title} (${inv.billingMonth})<br/>
          <strong>Due Date:</strong> ${new Date(inv.dueDate).toLocaleDateString()}<br/>
          <strong>Total Payable:</strong> ₹${totalPayable}</p>
          <p>Please log in to HOA Connect to pay at your earliest convenience.</p>
        </div>`
      ).catch((e) => console.error("Reminder email error:", e.message));
    }

    inv.lastReminderSentAt = now;
    inv.reminderCount = (inv.reminderCount || 0) + 1;
    await inv.save();
    remindersSent += 1;
  }

  return { overdueUpdated: overdueUpdate.modifiedCount || 0, remindersSent };
};

/**
 * Executes scheduled billing generation + overdue/reminder checks for either one community
 * (manual "Run Now") or all communities with auto-billing enabled (daily cron).
 */
const runAutoBillingJob = async ({ targetCommunityId = null, forceGenerate = false } = {}) => {
  const now = new Date();
  const todayDay = now.getDate();
  const currentMonth = getBillingMonthString(now);

  const query = targetCommunityId
    ? { community: targetCommunityId }
    : { autoGenerateEnabled: true };
  const configs = await BillingConfig.find(query);

  const results = [];

  for (const cfg of configs) {
    let generated = { createdCount: 0, skippedCount: 0, totalResidents: 0 };
    const shouldGenerate =
      forceGenerate ||
      (cfg.autoGenerateEnabled &&
        todayDay === cfg.generationDay &&
        cfg.lastGeneratedMonth !== currentMonth);

    if (shouldGenerate) {
      const dueDate = new Date(now.getTime() + (cfg.dueDaysAfterGeneration || 10) * MS_PER_DAY);
      generated = await issueInvoicesForCommunity({
        communityId: cfg.community,
        title: cfg.title || "Monthly Maintenance",
        billType: cfg.billType || "maintenance",
        amount: cfg.amount,
        lateFee: cfg.lateFee || 0,
        dueDate,
        billingMonth: currentMonth,
        createdBy: cfg.updatedBy || null,
        sendEmailAlert: true,
      });

      cfg.lastGeneratedMonth = currentMonth;
      cfg.lastRunAt = now;
    }

    const overdueResult = await processOverdueAndReminders({
      communityId: cfg.community,
      sendReminders: cfg.sendReminders,
      reminderDaysBeforeDue: cfg.reminderDaysBeforeDue || 3,
    });

    cfg.lastOverdueCheckAt = now;
    await cfg.save();

    results.push({
      community: cfg.community,
      generated,
      ...overdueResult,
    });
  }

  // Also keep overdue statuses updated for communities without a BillingConfig
  if (!targetCommunityId) {
    await Invoice.updateMany(
      { status: "unpaid", dueDate: { $lt: now } },
      { $set: { status: "overdue" } }
    );
  }

  return results;
};

const BILLING_CRON_TIMEZONE = process.env.BILLING_CRON_TIMEZONE || "Asia/Kolkata";

const startBillingCron = () => {
  if (billingTask) return billingTask;
  // Runs daily at 08:00 AM IST (Asia/Kolkata) by default
  billingTask = cron.schedule(
    "0 8 * * *",
    async () => {
      try {
        const summary = await runAutoBillingJob();
        console.log(`[BillingCron] Completed daily run for ${summary.length} community config(s).`);
      } catch (err) {
        console.error("[BillingCron] Error during scheduled billing run:", err.message);
      }
    },
    { timezone: BILLING_CRON_TIMEZONE }
  );
  console.log(`[BillingCron] Scheduled daily at 08:00 (${BILLING_CRON_TIMEZONE}).`);
  return billingTask;
};

module.exports = {
  getBillingMonthString,
  issueInvoicesForCommunity,
  processOverdueAndReminders,
  runAutoBillingJob,
  startBillingCron,
};
