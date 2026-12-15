const Complaint = require('../../models/Complaint');
const Payment = require('../../models/Payment');
const Community = require('../../models/Community');

exports.getAnalytics = async (req, res) => {
  try {
    const communityId = req.user.community;
    const complaints = await Complaint.countDocuments({ community: communityId });
    const payments = await Payment.find({ community: communityId });
    const totalCollected = payments.reduce((sum, p) => (p.status === 'completed' ? sum + p.amount : sum), 0);
    const community = await Community.findById(communityId).populate('amenities');
    const availableAmenities = (community?.amenities || []).filter(
      (a) => a.isActive && a.maintenanceStatus === 'available'
    ).length;

    res.json({ complaints, totalCollected, availableAmenities });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching analytics', error: err.message });
  }
};