// controllers/propertyController.js
const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const Property = require("../models/Property");
const { s3Client, awsConfig } = require("../config/aws");

// Build URL: use CloudFront if configured, otherwise direct S3 URL
const buildUrl = (key) => {
  if (awsConfig.cloudfrontDomain && awsConfig.cloudfrontDomain !== "YOUR_CLOUDFRONT_DOMAIN") {
    return `https://${awsConfig.cloudfrontDomain}/${key}`;
  }
  // Fallback to direct S3 URL when CloudFront is not set up yet
  return `https://${awsConfig.publicBucket}.s3.${awsConfig.region}.amazonaws.com/${key}`;
};

// GET /api/properties
exports.getProperties = async (req, res) => {
  try {
    const { city, type, status, minPrice, maxPrice, bedrooms, search, page = 1, limit = 12, featured } = req.query;
    const filter = {};
    if (city) filter["address.city"] = new RegExp(city, "i");
    if (type) filter.type = type;
    if (status) filter.status = status;
    else filter.status = { $ne: "under_review" };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
    if (featured === "true") filter.isFeatured = true;
    if (search) filter.$text = { $search: search };

    const skip = (Number(page) - 1) * Number(limit);
    const [properties, total] = await Promise.all([
      Property.find(filter).populate("listedBy", "name email phone").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Property.countDocuments(filter),
    ]);

    res.json({ success: true, count: properties.length, total, pages: Math.ceil(total / Number(limit)), currentPage: Number(page), properties });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/properties/:id
exports.getProperty = async (req, res) => {
  try {
    const property = await Property.findByIdAndUpdate(
      req.params.id, { $inc: { views: 1 } }, { new: true }
    ).populate("listedBy", "name email phone avatar");
    if (!property) return res.status(404).json({ success: false, message: "Property not found" });
    res.json({ success: true, property });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/properties
exports.createProperty = async (req, res) => {
  try {
    const property = await Property.create({ ...req.body, listedBy: req.user._id });
    res.status(201).json({ success: true, property });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// PUT /api/properties/:id
exports.updateProperty = async (req, res) => {
  try {
    let property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: "Property not found" });
    if (property.listedBy.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "Not authorised" });
    property = await Property.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, property });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// DELETE /api/properties/:id
exports.deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: "Property not found" });
    await Promise.all(property.media.map((m) =>
      s3Client.send(new DeleteObjectCommand({ Bucket: awsConfig.publicBucket, Key: m.s3Key })).catch(() => {})
    ));
    await property.deleteOne();
    res.json({ success: true, message: "Property deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/properties/:id/media — Upload to S3
exports.uploadMedia = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: "Property not found" });
    if (!req.files || req.files.length === 0) return res.status(400).json({ success: false, message: "No files uploaded" });

    const newMedia = req.files.map((file, idx) => ({
      s3Key: file.key,
      cloudfrontUrl: buildUrl(file.key),   // S3 direct URL or CloudFront if configured
      fileType: file.mimetype.startsWith("video") ? "video" : "image",
      caption: req.body[`caption_${idx}`] || "",
      isPrimary: idx === 0 && property.media.length === 0,
    }));

    property.media.push(...newMedia);
    await property.save();

    res.status(201).json({ success: true, message: `${newMedia.length} file(s) uploaded to S3.`, media: newMedia });
  } catch (err) {
    console.error("S3 Upload Error:", err);
    // Helpful error messages for common S3 issues
    if (err.Code === "InvalidAccessKeyId")
      return res.status(500).json({ success: false, message: "Invalid AWS Access Key. Check AWS_ACCESS_KEY_ID in your .env file." });
    if (err.Code === "NoSuchBucket")
      return res.status(500).json({ success: false, message: "S3 bucket not found. Check S3_PUBLIC_BUCKET in your .env file." });
    if (err.Code === "AccessDenied")
      return res.status(500).json({ success: false, message: "Access denied to S3. Make sure your IAM user has PutObject permission." });
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/properties/:id/media/:mediaId
exports.deleteMedia = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: "Property not found" });
    const mediaItem = property.media.id(req.params.mediaId);
    if (!mediaItem) return res.status(404).json({ success: false, message: "Media item not found" });
    await s3Client.send(new DeleteObjectCommand({ Bucket: awsConfig.publicBucket, Key: mediaItem.s3Key })).catch(() => {});
    mediaItem.deleteOne();
    await property.save();
    res.json({ success: true, message: "Media deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
