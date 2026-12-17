const AmenityBooking = require("../../models/AmenityBooking");
const Community = require("../../models/Community");

const normalizeDateRange = (dateStr) => {
  const start = new Date(dateStr);
  if (Number.isNaN(start.getTime())) return null;
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
};

exports.bookAminity = async (req, res) => {
  try {
    const {
      amenityId,
      bookingDate,
      startTime = "09:00",
      endTime = "10:00",
      purpose = "",
    } = req.body;
    const userId = req.user._id;
    const communityId = req.user.community;

    if (!amenityId || !bookingDate) {
      return res
        .status(400)
        .json({ message: "Amenity and booking date are required" });
    }

    const range = normalizeDateRange(bookingDate);
    if (!range) {
      return res.status(400).json({ message: "Invalid booking date" });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (range.start < today) {
      return res.status(400).json({ message: "Cannot book a past date" });
    }

    if (startTime >= endTime) {
      return res
        .status(400)
        .json({ message: "End time must be after start time" });
    }

    const community = await Community.findById(communityId).populate("amenities");
    if (!community) {
      return res.status(400).json({ message: "Community not found" });
    }

    const amenity = community.amenities.find(
      (a) => a._id.toString() === amenityId
    );
    if (!amenity) {
      return res
        .status(400)
        .json({ message: "Amenity not found in your Community" });
    }

    if (amenity.maintenanceStatus !== "available") {
      return res
        .status(400)
        .json({ message: "Amenity is currently not available" });
    }

    // Check overlapping time slots for this amenity on the same date
    const sameDayBookings = await AmenityBooking.find({
      amenity: amenityId,
      bookingDate: { $gte: range.start, $lte: range.end },
      status: { $in: ["Pending", "Approved"] },
    });

    const hasConflict = sameDayBookings.some((b) => {
      const bStart = b.startTime || "09:00";
      const bEnd = b.endTime || "10:00";
      return startTime < bEnd && endTime > bStart;
    });

    if (hasConflict) {
      return res.status(400).json({
        success: false,
        message:
          "This time slot is already booked or pending approval. Please pick another slot.",
      });
    }

    const booking = await AmenityBooking.create({
      amenity: amenityId,
      community: communityId,
      user: userId,
      bookingDate: range.start,
      startTime,
      endTime,
      purpose: String(purpose).trim(),
      status: "Pending",
    });

    res.status(201).json({
      success: true,
      message: "Booking request submitted (Pending Admin Approval)",
      booking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await AmenityBooking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (!["Pending", "Approved"].includes(booking.status)) {
      return res
        .status(400)
        .json({ message: `Cannot cancel a ${booking.status} booking` });
    }

    booking.status = "Cancelled";
    booking.updatedAt = Date.now();
    await booking.save();

    res.json({
      success: true,
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMyBooking = async (req, res) => {
  try {
    const userId = req.user._id;

    const booking = await AmenityBooking.find({ user: userId })
      .populate("amenity", "name description maintenanceStatus")
      .sort({ bookingDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAmenitiesByResident = async (req, res) => {
  try {
    const communityId = req.user.community;

    const community = await Community.findById(communityId).populate("amenities");

    if (!community) {
      return res.status(404).json({ message: "Community not found." });
    }

    res.status(200).json(community.amenities);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
