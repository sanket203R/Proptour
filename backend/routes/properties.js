// routes/properties.js
const router = require("express").Router();
const {
  getProperties, getProperty, createProperty,
  updateProperty, deleteProperty, uploadMedia, deleteMedia,
} = require("../controllers/propertyController");
const { protect, authorize } = require("../middleware/auth");
const { uploadPublicMedia } = require("../middleware/upload");

// Public
router.get("/", getProperties);
router.get("/:id", getProperty);

// Protected
router.post("/", protect, authorize("admin", "agent"), createProperty);
router.put("/:id", protect, authorize("admin", "agent"), updateProperty);
router.delete("/:id", protect, authorize("admin"), deleteProperty);

// Media — upload to S3 PUBLIC bucket → served via CloudFront
router.post(
  "/:id/media",
  protect,
  authorize("admin", "agent"),
  uploadPublicMedia.array("media", 10),
  uploadMedia
);
router.delete("/:id/media/:mediaId", protect, authorize("admin", "agent"), deleteMedia);

// Documents sub-resource (see document routes)
const documentRoutes = require("./documents");
router.use("/:propertyId/documents", documentRoutes);

module.exports = router;
