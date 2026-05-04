// config/aws.js
// ─────────────────────────────────────────────────────────────────────────────
//  AWS SDK v3 client setup for S3 (public + private buckets) and CloudFront
// ─────────────────────────────────────────────────────────────────────────────
const { S3Client } = require("@aws-sdk/client-s3");

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const awsConfig = {
  region: process.env.AWS_REGION,
  publicBucket: process.env.S3_PUBLIC_BUCKET,
  privateBucket: process.env.S3_PRIVATE_BUCKET,
  cloudfrontDomain: process.env.CLOUDFRONT_DOMAIN,
  presignedUrlExpiry: parseInt(process.env.PRESIGNED_URL_EXPIRY, 10) || 900,
};

module.exports = { s3Client, awsConfig };
