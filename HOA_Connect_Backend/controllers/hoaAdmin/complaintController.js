const Complaint = require("../../models/Complaint");
const Notification = require("../../models/Notification");
const User = require("../../models/User");
const sendEmail = require("../../utils/sendEmail");

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const buildAttachments = (files = [], role = "admin", stage = "after") =>
  (files || []).map((f) => ({
    url: `/uploads/complaints/${f.filename}`,
    filename: f.originalname,
    uploadedByRole: role,
    stage,
  }));

exports.getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ community: req.user.community })
      .populate("user", "name email houseNumber phoneNo")
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: "Error fetching complaints", error: err.message });
  }
};

exports.updateComplaintStatus = async (req, res) => {
  try {
    const complaintId = req.params.id;
    const {
      status,
      priority,
      assignedName,
      assignedContact,
      remark,
    } = req.body || {};

    const complaint = await Complaint.findOne({
      _id: complaintId,
      community: req.user.community,
    });
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const previousStatus = complaint.status;

    if (status !== undefined) {
      if (!["Pending", "In Progress", "Resolved"].includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid complaint status" });
      }
      complaint.status = status;
    }

    if (priority !== undefined && PRIORITIES.includes(priority)) {
      complaint.priority = priority;
    }

    if (assignedName !== undefined || assignedContact !== undefined) {
      complaint.assignedTo = {
        name: assignedName !== undefined ? String(assignedName).trim() : complaint.assignedTo?.name || "",
        contact: assignedContact !== undefined ? String(assignedContact).trim() : complaint.assignedTo?.contact || "",
        assignedAt: new Date(),
      };
    }

    const afterPhotos = buildAttachments(req.files, "admin", "after");
    if (afterPhotos.length > 0) {
      complaint.attachments.push(...afterPhotos);
    }

    if (remark && String(remark).trim()) {
      complaint.comments.push({
        text: String(remark).trim(),
        author: req.user._id,
        authorName: req.user.name || "HOA Admin",
        authorRole: "admin",
        createdAt: new Date(),
      });
    }

    complaint.updatedAt = Date.now();
    await complaint.save();

    await complaint.populate("user", "name email houseNumber phoneNo");

    if (complaint.user?._id && status && status !== previousStatus) {
      const notifTitle = `Complaint Status: ${status}`;
      const assignedNote = complaint.assignedTo?.name
        ? ` Assigned to: ${complaint.assignedTo.name}${complaint.assignedTo.contact ? ` (${complaint.assignedTo.contact})` : ""}.`
        : "";
      const notifMsg = `Your complaint "${complaint.subject}" has been updated to "${status}".${assignedNote}`;

      await Notification.create({
        title: notifTitle,
        message: notifMsg,
        type: "complaint",
        community: req.user.community,
        recipients: [complaint.user._id],
        createdBy: req.user._id,
      });

      if (complaint.user.email) {
        sendEmail(
          complaint.user.email,
          `HOA Connect - ${notifTitle}`,
          `<p>Hello ${complaint.user.name},</p><p>${notifMsg}</p>`
        ).catch((e) => console.error("Complaint email error:", e.message));
      }
    }

    res.status(200).json({
      success: true,
      message: "Complaint ticket updated",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addAdminComment = async (req, res) => {
  try {
    const { text = "" } = req.body;
    const complaint = await Complaint.findOne({
      _id: req.params.id,
      community: req.user.community,
    }).populate("user", "name email houseNumber phoneNo");

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const newAttachments = buildAttachments(req.files, "admin", "update");
    if (!String(text).trim() && newAttachments.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a comment or attach a photo." });
    }

    if (newAttachments.length > 0) {
      complaint.attachments.push(...newAttachments);
    }

    if (String(text).trim()) {
      complaint.comments.push({
        text: String(text).trim(),
        author: req.user._id,
        authorName: req.user.name || "HOA Admin",
        authorRole: "admin",
        createdAt: new Date(),
      });
    }

    complaint.updatedAt = Date.now();
    await complaint.save();

    if (complaint.user?._id && String(text).trim()) {
      await Notification.create({
        title: `New Reply on "${complaint.subject}"`,
        message: `${req.user.name || "HOA Admin"}: ${String(text).trim()}`,
        type: "complaint",
        community: req.user.community,
        recipients: [complaint.user._id],
        createdBy: req.user._id,
      });
    }

    res.status(200).json({
      success: true,
      message: "Reply added to ticket",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
