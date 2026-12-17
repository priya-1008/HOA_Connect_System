const Complaints = require("../../models/Complaint");

const CATEGORIES = ["Plumbing", "Electrical", "Security", "Cleanliness", "Parking", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const buildAttachments = (files = [], role = "resident", stage = "before") =>
  (files || []).map((f) => ({
    url: `/uploads/complaints/${f.filename}`,
    filename: f.originalname,
    uploadedByRole: role,
    stage,
  }));

//--------------Submit Complaint-------------------
exports.submitComplaint = async (req, res) => {
  try {
    const {
      subject,
      description,
      category = "Other",
      priority = "Medium",
    } = req.body || {};
    const communityId = req.user.community;
    const userId = req.user._id;

    if (!subject || !description) {
      return res
        .status(400)
        .json({ success: false, message: "Subject and description are required." });
    }

    const attachments = buildAttachments(req.files, "resident", "before");

    const complaint = await Complaints.create({
      subject: String(subject).trim(),
      description: String(description).trim(),
      category: CATEGORIES.includes(category) ? category : "Other",
      priority: PRIORITIES.includes(priority) ? priority : "Medium",
      attachments,
      user: userId,
      community: communityId,
    });

    res.status(201).json({
      success: true,
      message: "Complaint Submitted Successfully!",
      complaint,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//--------------Get My Complaint-------------------
exports.getMyComplaint = async (req, res) => {
  try {
    const userId = req.user._id;

    const complaint = await Complaints.find({ user: userId }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      complaint,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//--------------Update Complaint-------------------
exports.updateComplaint = async (req, res) => {
  try {
    const userId = req.user._id;
    const complaintId = req.params.id;

    const complaint = await Complaints.findOne({ _id: complaintId, user: userId });

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint Not Found!" });
    }

    if (complaint.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only complaints with status 'Pending' can be updated",
      });
    }

    complaint.subject = req.body.subject ?? complaint.subject;
    complaint.description = req.body.description ?? complaint.description;
    if (CATEGORIES.includes(req.body.category)) {
      complaint.category = req.body.category;
    }
    if (PRIORITIES.includes(req.body.priority)) {
      complaint.priority = req.body.priority;
    }
    complaint.updatedAt = Date.now();
    await complaint.save();

    res.status(200).json({
      success: true,
      message: "Complaint updated successfully",
      complaint,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//--------------Add Resident Comment / Photo-------------------
exports.addResidentComment = async (req, res) => {
  try {
    const { text = "" } = req.body || {};
    const complaint = await Complaints.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const newAttachments = buildAttachments(req.files, "resident", "update");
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
        authorName: req.user.name,
        authorRole: "resident",
        createdAt: new Date(),
      });
    }

    complaint.updatedAt = Date.now();
    await complaint.save();

    res.status(200).json({
      success: true,
      message: "Update added to ticket",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//--------------Submit Resolution Feedback-------------------
exports.submitFeedback = async (req, res) => {
  try {
    const { rating, comment = "" } = req.body;
    const numericRating = Number(rating);

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res
        .status(400)
        .json({ success: false, message: "Rating must be between 1 and 5 stars." });
    }

    const complaint = await Complaints.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    if (complaint.status !== "Resolved") {
      return res.status(400).json({
        success: false,
        message: "Feedback can only be submitted once the complaint is Resolved.",
      });
    }

    complaint.feedback = {
      rating: numericRating,
      comment: String(comment).trim(),
      submittedAt: new Date(),
    };
    complaint.updatedAt = Date.now();
    await complaint.save();

    res.status(200).json({
      success: true,
      message: "Thank you for your feedback!",
      complaint,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
