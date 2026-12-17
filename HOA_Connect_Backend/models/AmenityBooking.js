const mongoose = require("mongoose");

const amenityBookingSchema = new mongoose.Schema({
  bookingDate: { type: Date, required: true },
  startTime: { type: String, default: "09:00" },
  endTime: { type: String, default: "10:00" },
  purpose: { type: String, maxlength: 200, default: "" },
  adminRemarks: { type: String, maxlength: 200, default: "" },
  status: {
    type: String,
    enum: ["Pending", "Approved", "Rejected", "Cancelled"],
    default: "Pending",
  },
  amenity: { type: mongoose.Schema.Types.ObjectId, ref: "Amenity", required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: "Community" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("AmenityBooking", amenityBookingSchema);
