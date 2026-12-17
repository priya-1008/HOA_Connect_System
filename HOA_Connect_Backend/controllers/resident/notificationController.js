const Notification = require("../../models/Notification");

exports.getNotification = async (req, res) => {
  try {
    const userId = req.user._id;
    const communityId = req.user.community;

    const notifications = await Notification.find({
      community: communityId,
      recipients: userId,
    })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    const enriched = notifications.map((n) => {
      const obj = n.toObject();
      obj.isRead = Array.isArray(n.readBy)
        ? n.readBy.some((id) => id.toString() === userId.toString())
        : false;
      return obj;
    });

    const unreadCount = enriched.filter((n) => !n.isRead).length;

    res.status(200).json({
      success: true,
      count: enriched.length,
      unreadCount,
      notifications: enriched,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message,
    });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      community: req.user.community,
      recipients: req.user._id,
      readBy: { $ne: req.user._id },
    });

    res.status(200).json({ success: true, unreadCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipients: req.user._id,
      },
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.status(200).json({ success: true, message: "Marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        community: req.user.community,
        recipients: req.user._id,
        readBy: { $ne: req.user._id },
      },
      { $addToSet: { readBy: req.user._id } }
    );

    res.status(200).json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
