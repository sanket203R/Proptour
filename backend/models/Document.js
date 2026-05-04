// models/Document.js
// Legal / private documents stored in the PRIVATE S3 bucket.
// Access is granted only via dynamically generated Pre-signed URLs.
const mongoose = require("mongoose");

const AccessLogSchema = new mongoose.Schema({
  accessedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  accessedAt: { type: Date, default: Date.now },
  ipAddress: String,
  expiresAt: Date,
});

const DocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    docType: {
      type: String,
      enum: [
        "lease_agreement",
        "sale_deed",
        "noc",
        "property_tax",
        "insurance",
        "other",
      ],
      required: true,
    },

    // S3 reference — PRIVATE bucket only, NEVER exposed as a direct URL
    s3Key: { type: String, required: true },
    s3Bucket: { type: String, required: true },
    fileSize: Number,        // bytes
    mimeType: String,

    // Relations
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Access control: which clients may request a pre-signed URL
    authorisedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Audit trail: every time a pre-signed URL is generated we log it
    accessLog: [AccessLogSchema],

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Document", DocumentSchema);
