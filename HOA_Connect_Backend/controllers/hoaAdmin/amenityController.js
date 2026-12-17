const Amenity = require('../../models/Amenity');
const AmenityBooking = require('../../models/AmenityBooking');
const Community = require('../../models/Community');
const Notification = require('../../models/Notification');
const User = require('../../models/User');
const sendEmail = require('../../utils/sendEmail');

exports.getAmenities = async (req, res) => {
  try {

    const communityId = req.user.community;

    const community = await Community.findById(communityId).populate("amenities");
    
    if (!community) {
      return res.status(404).json({ message: "Community not found." });
    }
    
    // const amenities = await Amenity.find({ community: communityId });
    res.status(200).json(community.amenities);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
exports.updateAmenity = async (req, res) => {
  try {
    const communityId = req.user.community;
    const { maintenanceStatus } = req.body;
    const { id } = req.params; // amenity id

    // 1️⃣ find community that contains the amenity
    const community = await Community.findOne({
      _id: communityId,
      amenities: id
    });

    if (!community) {
      return res.status(404).json({
        message: "Amenity not found for this community (ID mismatch)"
      });
    }

    // 2️⃣ update amenity safely
    const amenity = await Amenity.findByIdAndUpdate(
      id,
      { maintenanceStatus },
      { new: true }
    );

    res.status(200).json({
      message: "Maintenance status updated successfully",
      amenity
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error while updating amenity" });
  }
};

exports.getAmenityById = async (req, res) => {
  try {
    const communityId = req.user.community;
    const { id } = req.params;

    const community = await Community.findOne({
      _id: communityId,
      amenities: id
    });
    if (!community) {
      return res.status(404).json({ message: 'Amenity not found in your community.' });
    }

    const amenity = await Amenity.findById(id);
    if (!amenity) {
      return res.status(404).json({ message: 'Amenity not found in your community.' });
    }

    res.status(200).json({ amenity });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getAmenityBookings = async (req, res) => {
  try {
    const communityId = req.user.community;
    const community = await Community.findById(communityId).select('amenities');
    if (!community) {
      return res.status(404).json({ message: 'Community not found.' });
    }

    const communityUsers = await User.find({ community: communityId }).select('_id');
    const userIds = communityUsers.map((u) => u._id);

    const bookings = await AmenityBooking.find({
      $or: [
        { community: communityId },
        { amenity: { $in: community.amenities || [] }, user: { $in: userIds } },
      ],
    })
      .populate('amenity', 'name description maintenanceStatus')
      .populate('user', 'name email phoneNo houseNumber')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const communityId = req.user.community;
    const { id } = req.params;
    const { status, adminRemarks = '' } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Approved or Rejected' });
    }

    const booking = await AmenityBooking.findById(id)
      .populate('amenity', 'name')
      .populate('user', 'name email community');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const belongsToCommunity =
      (booking.community && booking.community.toString() === communityId.toString()) ||
      (booking.user?.community && booking.user.community.toString() === communityId.toString());

    if (!belongsToCommunity) {
      return res.status(403).json({ message: 'Unauthorized for this community booking' });
    }

    if (status === 'Approved' && booking.bookingDate) {
      const start = new Date(booking.bookingDate);
      start.setUTCHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setUTCHours(23, 59, 59, 999);

      const approvedSameDay = await AmenityBooking.find({
        _id: { $ne: booking._id },
        amenity: booking.amenity._id,
        bookingDate: { $gte: start, $lte: end },
        status: 'Approved',
      });

      const bStart = booking.startTime || '09:00';
      const bEnd = booking.endTime || '10:00';
      const conflict = approvedSameDay.some((other) => {
        const oStart = other.startTime || '09:00';
        const oEnd = other.endTime || '10:00';
        return bStart < oEnd && bEnd > oStart;
      });

      if (conflict) {
        return res.status(400).json({ message: 'Another booking is already approved for this time slot' });
      }
    }

    booking.status = status;
    booking.adminRemarks = String(adminRemarks).trim();
    booking.community = booking.community || communityId;
    booking.updatedAt = Date.now();
    await booking.save();

    // Send in-app notification + email to resident
    const dateLabel = booking.bookingDate
      ? new Date(booking.bookingDate).toISOString().substring(0, 10)
      : '';
    const slotLabel = `${booking.startTime || '09:00'} - ${booking.endTime || '10:00'}`;
    const notifTitle = `Amenity Booking ${status}`;
    const notifMsg = `Your booking for ${booking.amenity?.name || 'Amenity'} on ${dateLabel} (${slotLabel}) was ${status.toLowerCase()}.${booking.adminRemarks ? ` Note: ${booking.adminRemarks}` : ''}`;

    if (booking.user?._id) {
      await Notification.create({
        title: notifTitle,
        message: notifMsg,
        type: 'booking',
        community: communityId,
        recipients: [booking.user._id],
        createdBy: req.user._id,
      });

      if (booking.user.email) {
        sendEmail(
          booking.user.email,
          `HOA Connect - ${notifTitle}`,
          `<p>Hello ${booking.user.name},</p><p>${notifMsg}</p>`
        ).catch((e) => console.error('Booking email error:', e.message));
      }
    }

    res.status(200).json({
      success: true,
      message: `Booking ${status.toLowerCase()} successfully`,
      booking,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};