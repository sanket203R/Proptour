// models/Property.js
const mongoose = require("mongoose");

const MediaSchema = new mongoose.Schema({
  s3Key: { type: String, required: true },      // S3 object key in PUBLIC bucket
  cloudfrontUrl: { type: String, required: true }, // CDN URL via CloudFront
  fileType: { type: String, enum: ["image", "video", "tour"], default: "image" },
  caption: { type: String, default: "" },
  isPrimary: { type: Boolean, default: false },
  uploadedAt: { type: Date, default: Date.now },
});

const PropertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: {
      type: String,
      enum: ["apartment", "villa", "office", "plot", "warehouse", "penthouse"],
      required: true,
    },
    status: {
      type: String,
      enum: ["available", "rented", "sold", "under_review"],
      default: "available",
    },
    price: { type: Number, required: true },
    priceType: { type: String, enum: ["sale", "rent/month", "rent/year"], default: "sale" },

    // Location
    address: {
      street: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: "India" },
      pincode: String,
      coordinates: {
        lat: Number,
        lng: Number,
      },
    },

    // Property details
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    area: { type: Number, required: true },        // sq ft
    furnishing: {
      type: String,
      enum: ["furnished", "semi-furnished", "unfurnished"],
      default: "unfurnished",
    },
    amenities: [{ type: String }],
    yearBuilt: Number,

    // Media stored in S3 PUBLIC bucket → served via CloudFront CDN
    media: [MediaSchema],

    // References
    listedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // clients

    isFeatured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Text search index
PropertySchema.index({ title: "text", description: "text", "address.city": "text" });

module.exports = mongoose.model("Property", PropertySchema);
