const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['superadmin','admin','resident'], 
    required: true 
  },
  phoneNo: { type: String },
  houseNumber: { type: String },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community'}, // Links to Community.communityId
  isResident: { type: Boolean, default: false },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'
  },
  residentType: {
    type: String,
    enum: ['owner', 'tenant'],
    default: 'owner'
  },
  familyMembers: [
    {
      name: { type: String, trim: true },
      relation: { type: String, trim: true },
      age: { type: Number }
    }
  ],
  vehicles: [
    {
      number: { type: String, trim: true },
      type: { type: String, trim: true }
    }
  ],
  resetOtpHash: { type: String },
  resetOtpExpires: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);