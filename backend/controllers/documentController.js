// controllers/documentController.js
// ─────────────────────────────────────────────────────────────────────────────
//  Private document management — stores files in S3 PRIVATE bucket
//  Access to files is granted ONLY via dynamically generated Pre-signed URLs
//  (time-expiring, per-user, audited access)
// ─────────────────────────────────────────────────────────────────────────────
const { GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const Document = require("../models/Document");
const { s3Client, awsConfig } = require("../config/aws");

// ── POST /api/properties/:propertyId/documents ────────────────────────────
//  Upload a legal doc to S3 PRIVATE bucket (admin / agent only)
exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: "No document uploaded" });

    const { title, docType, description, authorisedUsers } = req.body;

    const document = await Document.create({
      title,
      docType,
      description,
      property: req.params.propertyId,
      uploadedBy: req.user._id,
      s3Key: req.file.key,
      s3Bucket: awsConfig.privateBucket,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      authorisedUsers: authorisedUsers
        ? JSON.parse(authorisedUsers)
        : [],
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded to private S3 vault. Direct URL is NOT exposed.",
      document: {
        _id: document._id,
        title: document.title,
        docType: document.docType,
        fileSize: document.fileSize,
        createdAt: document.createdAt,
        // s3Key is intentionally NOT returned to the client
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/documents/property/:propertyId ───────────────────────────────
//  List documents for a property (metadata only — NO direct S3 URLs)
exports.getDocumentsByProperty = async (req, res) => {
  try {
    const filter = { property: req.params.propertyId, isActive: true };

    // Clients can only see documents they're authorised for
    if (req.user.role === "client") {
      filter.authorisedUsers = req.user._id;
    }

    const documents = await Document.find(filter)
      .populate("uploadedBy", "name")
      .select("-s3Key -s3Bucket -accessLog"); // hide sensitive fields

    res.json({ success: true, count: documents.length, documents });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/documents/:id/presigned-url ──────────────────────────────────
//  🔐  CORE CLOUD FEATURE: Generate a time-expiring Pre-signed URL
//
//  Flow:
//    1. Verify requester is authorised for this document
//    2. Call AWS S3 getSignedUrl() with the PRIVATE bucket key
//    3. Return a URL valid for PRESIGNED_URL_EXPIRY seconds (default 15 min)
//    4. Log the access event for audit trail
//
//  The actual S3 object NEVER needs a public ACL.
//  The private bucket blocks ALL public access.
//  Only this server (via IAM credentials) can generate signed URLs.
exports.getPresignedUrl = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document || !document.isActive)
      return res.status(404).json({ success: false, message: "Document not found" });

    // ── Authorisation check ──────────────────────────────────────────────
    const isAdmin = req.user.role === "admin";
    const isAgent = req.user.role === "agent";
    const isAuthorisedClient =
      req.user.role === "client" &&
      document.authorisedUsers.some((uid) => uid.toString() === req.user._id.toString());

    if (!isAdmin && !isAgent && !isAuthorisedClient) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not authorised to view this document.",
      });
    }

    // ── Generate Pre-signed URL ──────────────────────────────────────────
    //  This tells S3: "Let the bearer of this URL download s3Key for
    //  expiresIn seconds, on behalf of our IAM user."
    const command = new GetObjectCommand({
      Bucket: document.s3Bucket,         // PRIVATE bucket
      Key: document.s3Key,               // exact object path
      ResponseContentDisposition: `inline; filename="${document.title}"`,
    });

    const presignedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: awsConfig.presignedUrlExpiry,   // default 900s = 15 min
    });

    // ── Audit log ────────────────────────────────────────────────────────
    const expiresAt = new Date(Date.now() + awsConfig.presignedUrlExpiry * 1000);
    document.accessLog.push({
      accessedBy: req.user._id,
      ipAddress: req.ip,
      expiresAt,
    });
    await document.save();

    res.json({
      success: true,
      message: "Pre-signed URL generated. It will expire in " + awsConfig.presignedUrlExpiry + " seconds.",
      presignedUrl,           // temporary, time-expiring signed URL
      expiresAt,
      expiresInSeconds: awsConfig.presignedUrlExpiry,
      documentTitle: document.title,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── PUT /api/documents/:id/authorise ─────────────────────────────────────
//  Grant a client access to a private document
exports.authoriseUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const document = await Document.findById(req.params.id);

    if (!document)
      return res.status(404).json({ success: false, message: "Document not found" });

    if (!document.authorisedUsers.includes(userId)) {
      document.authorisedUsers.push(userId);
      await document.save();
    }

    res.json({ success: true, message: "User authorised to access document" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE /api/documents/:id ─────────────────────────────────────────────
exports.deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document)
      return res.status(404).json({ success: false, message: "Document not found" });

    // Delete from S3 PRIVATE bucket
    await s3Client.send(
      new DeleteObjectCommand({ Bucket: document.s3Bucket, Key: document.s3Key })
    );

    await document.deleteOne();
    res.json({ success: true, message: "Document deleted from private S3 vault" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/documents/:id/access-log ────────────────────────────────────
//  Audit trail — admin only
exports.getAccessLog = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate("accessLog.accessedBy", "name email role");

    if (!document)
      return res.status(404).json({ success: false, message: "Document not found" });

    res.json({ success: true, accessLog: document.accessLog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
