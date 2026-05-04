// models/Booking.js
const mongoose = require("mongoose");

const BookingSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    bookingType: {
      type: String,
      enum: ["buy", "rent"],
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },

    // Client message / note when requesting
    message: { type: String, default: "" },

    // Agent response when approving/rejecting
    agentNote: { type: String, default: "" },

    // Dates
    visitDate: { type: Date },           // requested visit date
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", BookingSchema);
