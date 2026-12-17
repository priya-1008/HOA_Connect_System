const User = require('../../models/User');
const Notification = require('../../models/Notification');
const Complaint = require('../../models/Complaint');
const Payment = require('../../models/Payment');
const AmenityBooking = require('../../models/AmenityBooking');
const MeetingAttendee = require('../../models/MeetingAttendee');
const Vote = require('../../models/Vote');
const bcrypt = require('bcryptjs');
const sendEmail = require('../../utils/sendEmail');

exports.createResident = async (req, res) => {
  try {
    const { name, email, password, phoneNo, houseNumber, residentType } = req.body;

    const communityId = req.user.community || req.user.communityId;
    if (!communityId) {
      return res.status(400).json({ message: 'HOA Admin is not assigned to any community.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'User with this email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const resident = new User({
      name,
      email,
      password: hashedPassword,
      phoneNo,
      houseNumber,
      role: 'resident',
      community: communityId,
      isResident: true,
      approvalStatus: 'approved',
      residentType: ['owner', 'tenant'].includes(residentType) ? residentType : 'owner',
    });

    await resident.save();
    res.status(201).json({ message: 'Resident created successfully', resident });
  } catch(err){
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getResidents = async (req, res) => {
  try {
    const communityId = req.user.community;

    const residents = await User.find({ community: communityId, role: 'resident' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.status(200).json(residents);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateResidentApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { approvalStatus } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'approvalStatus must be approved or rejected' });
    }

    const resident = await User.findOneAndUpdate(
      { _id: id, community: req.user.community, role: 'resident' },
      { approvalStatus, updatedAt: Date.now() },
      { new: true }
    ).select('-password');

    if (!resident) {
      return res.status(404).json({ message: 'Resident not found' });
    }

    if (resident.email) {
      const subject =
        approvalStatus === 'approved'
          ? 'HOA Connect - Account Approved'
          : 'HOA Connect - Registration Declined';
      const html =
        approvalStatus === 'approved'
          ? `<p>Hello ${resident.name},</p><p>Your resident registration for House ${resident.houseNumber || ''} has been <strong>approved</strong> by the HOA Admin. You can now log in to HOA Connect.</p>`
          : `<p>Hello ${resident.name},</p><p>Your resident registration request was declined by the HOA Admin. Please contact your community office if you believe this is an error.</p>`;

      sendEmail(resident.email, subject, html).catch((e) =>
        console.error('Approval email failed:', e.message)
      );
    }

    res.status(200).json({
      success: true,
      message: `Resident ${approvalStatus} successfully`,
      resident,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateResident = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phoneNo, houseNumber, isResident } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phoneNo !== undefined) updates.phoneNo = phoneNo;
    if (houseNumber !== undefined) updates.houseNumber = houseNumber;
    if (isResident !== undefined) updates.isResident = isResident;
    updates.updatedAt = Date.now();

    const resident = await User.findOneAndUpdate(
      { _id: id, community: req.user.community, role: 'resident' },
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!resident) return res.status(404).json({ message: 'Resident not found' });

    res.status(200).json({ message: 'Resident updated successfully', resident });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteResident = async (req, res) => {
  try {
    const { id } = req.params;
    const communityId = req.user.community;

    const resident = await User.findOne({
      _id: id,
      community: communityId,
      role: "resident",
    });

    if (!resident) return res.status(404).json({ message: 'Resident not found' });
    
    await Promise.all([
      Notification.updateMany(
        { recipients: id },
        { $pull: { recipients: id } }
      ),
      Complaint.deleteMany({ user: id }),
      Payment.deleteMany({ user: id }),
      AmenityBooking.deleteMany({ user: id }),
      MeetingAttendee.deleteMany({ userId: id }),
      Vote.deleteMany({ resident: id }),
    ]);
    await User.deleteOne({ _id: id });
    
    res.status(200).json({
      success: true,
      message: "Resident and all related data deleted successfully",
    });
    
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};