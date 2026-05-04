// middleware/upload.js
const multer = require("multer");
const multerS3 = require("multer-s3");
const { v4: uuidv4 } = require("uuid");
const { s3Client, awsConfig } = require("../config/aws");

const ALLOWED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "image/jpg"];
const ALLOWED_DOC_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const mediaFilter = (req, file, cb) => {
  ALLOWED_MEDIA_TYPES.includes(file.mimetype)
    ? cb(null, true)
    : cb(new Error("Only JPEG, PNG, WEBP images and MP4 videos are allowed"), false);
};

const docFilter = (req, file, cb) => {
  ALLOWED_DOC_TYPES.includes(file.mimetype)
    ? cb(null, true)
    : cb(new Error("Only PDF and Word documents are allowed"), false);
};

// PUBLIC media → S3 public bucket
const uploadPublicMedia = multer({
  fileFilter: mediaFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
  storage: multerS3({
    s3: s3Client,
    bucket: awsConfig.publicBucket,
    contentType: multerS3.AUTO_CONTENT_TYPE,
    key: (req, file, cb) => {
      const ext = file.originalname.split(".").pop().toLowerCase();
      cb(null, `properties/${req.params.id || "new"}/${uuidv4()}.${ext}`);
    },
  }),
});

// PRIVATE docs → S3 private bucket
const uploadPrivateDoc = multer({
  fileFilter: docFilter,
  limits: { fileSize: 20 * 1024 * 1024 },
  storage: multerS3({
    s3: s3Client,
    bucket: awsConfig.privateBucket,
    contentType: multerS3.AUTO_CONTENT_TYPE,
    key: (req, file, cb) => {
      const ext = file.originalname.split(".").pop().toLowerCase();
      cb(null, `documents/${req.params.propertyId || "general"}/${uuidv4()}.${ext}`);
    },
  }),
});

module.exports = { uploadPublicMedia, uploadPrivateDoc };
