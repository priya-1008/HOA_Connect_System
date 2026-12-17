const Complaint = require('../../models/Complaint');
const Notification = require('../../models/Notification');
const User = require('../../models/User');
const sendEmail = require('../../utils/sendEmail');

exports.getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ community: req.user.community })
      .populate('user', 'name email houseNumber')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching complaints', error: err.message });
  }
};

exports.updateComplaintStatus = async (req, res) => {
  try {
    const complaintId = req.params.id;
    const { status } = req.body; // "Pending" | "In Progress" | "Resolved"

    if (!['Pending', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid complaint status" });
    }

    const complaint = await Complaint.findOne({
      _id: complaintId,
      community: req.user.community,
    });
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    complaint.status = status;
    complaint.updatedAt = Date.now();
    await complaint.save();

    if (complaint.user) {
      const notifTitle = `Complaint Status: ${status}`;
      const notifMsg = `Your complaint "${complaint.subject}" has been updated to "${status}".`;

      await Notification.create({
        title: notifTitle,
        message: notifMsg,
        type: 'complaint',
        community: req.user.community,
        recipients: [complaint.user],
        createdBy: req.user._id,
      });

      const resident = await User.findById(complaint.user).select('name email');
      if (resident?.email) {
        sendEmail(
          resident.email,
          `HOA Connect - ${notifTitle}`,
          `<p>Hello ${resident.name},</p><p>${notifMsg}</p>`
        ).catch((e) => console.error('Complaint email error:', e.message));
      }
    }

    res.status(200).json({
      success: true,
      message: "Complaint status updated",
      complaint
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
