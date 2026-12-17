const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
  subject: { type: String, required: true, maxlength: 100 },
  description: { type: String, required: true, maxlength: 500 },
  category: {
    type: String,
    enum: ['Plumbing', 'Electrical', 'Security', 'Cleanliness', 'Parking', 'Other'],
    default: 'Other',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium',
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved'],
    default: 'Pending',
  },
  attachments: [
    {
      url: { type: String, required: true },
      filename: { type: String },
      uploadedByRole: { type: String, default: 'resident' },
      stage: {
        type: String,
        enum: ['before', 'after', 'update'],
        default: 'before',
      },
      uploadedAt: { type: Date, default: Date.now },
    },
  ],
  assignedTo: {
    name: { type: String, default: '' },
    contact: { type: String, default: '' },
    assignedAt: { type: Date },
  },
  comments: [
    {
      text: { type: String, required: true, maxlength: 500 },
      author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      authorName: { type: String, default: '' },
      authorRole: { type: String, default: 'resident' },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  feedback: {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, maxlength: 300, default: '' },
    submittedAt: { type: Date },
  },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Complaint', ComplaintSchema);
