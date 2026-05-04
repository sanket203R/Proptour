// routes/documents.js
const router = require("express").Router({ mergeParams: true }); // inherit :propertyId
const {
  uploadDocument,
  getDocumentsByProperty,
  getPresignedUrl,
  authoriseUser,
  deleteDocument,
  getAccessLog,
} = require("../controllers/documentController");
const { protect, authorize } = require("../middleware/auth");
const { uploadPrivateDoc } = require("../middleware/upload");

// List documents for a property (metadata only, no URLs)
router.get("/", protect, getDocumentsByProperty);

// Upload to S3 PRIVATE bucket (admin / agent)
router.post(
  "/",
  protect,
  authorize("admin", "agent"),
  uploadPrivateDoc.single("document"),
  uploadDocument
);

// ★ Generate time-expiring Pre-signed URL for secure document access
router.get("/:id/presigned-url", protect, getPresignedUrl);

// Grant client access
router.put("/:id/authorise", protect, authorize("admin", "agent"), authoriseUser);

// Audit trail (admin only)
router.get("/:id/access-log", protect, authorize("admin"), getAccessLog);

// Delete from S3 and DB
router.delete("/:id", protect, authorize("admin"), deleteDocument);

module.exports = router;
