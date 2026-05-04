require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");

const app = express();
connectDB();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000", credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200,
  message: { success: false, message: "Too many requests, try again later." } }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "PropTour API", environment: process.env.NODE_ENV, timestamp: new Date().toISOString() })
);

app.use("/api/auth", require("./routes/auth"));
app.use("/api/properties", require("./routes/properties"));
app.use("/api/bookings", require("./routes/bookings"));

// Stand-alone document routes
const docRouter = require("express").Router({ mergeParams: true });
const docCtrl = require("./controllers/documentController");
const { protect, authorize } = require("./middleware/auth");
docRouter.get("/:id/presigned-url", protect, docCtrl.getPresignedUrl);
docRouter.put("/:id/authorise", protect, authorize("admin", "agent"), docCtrl.authoriseUser);
docRouter.get("/:id/access-log", protect, authorize("admin"), docCtrl.getAccessLog);
docRouter.delete("/:id", protect, authorize("admin"), docCtrl.deleteDocument);
app.use("/api/documents", docRouter);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use((err, req, res, next) => {
  console.error("Global error:", err.message);
  // Better S3 error messages
  if (err.Code === "AccessControlListNotSupported" || err.message?.includes("AccessControlList")) {
    return res.status(500).json({ success: false, message: "S3 ACL error: Your bucket does not support ACLs. Please check bucket settings." });
  }
  if (err.Code === "InvalidAccessKeyId" || err.Code === "SignatureDoesNotMatch") {
    return res.status(500).json({ success: false, message: "AWS credentials are invalid. Please check your .env file." });
  }
  if (err.Code === "NoSuchBucket") {
    return res.status(500).json({ success: false, message: "S3 bucket not found. Please check S3_PUBLIC_BUCKET in your .env file." });
  }
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀  PropTour API running on port ${PORT} [${process.env.NODE_ENV}]`));
