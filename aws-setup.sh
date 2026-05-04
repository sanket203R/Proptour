#!/bin/bash
# ============================================================
#  aws-setup.sh
#  One-time AWS infrastructure setup for PropTour
#  Run this ONCE after configuring your AWS CLI credentials.
#
#  Prerequisites:
#    aws cli v2 installed and configured (aws configure)
#    jq installed for JSON parsing (brew install jq / apt install jq)
#
#  Usage:
#    chmod +x aws-setup.sh
#    ./aws-setup.sh
# ============================================================

set -e

# ── Configuration ─────────────────────────────────────────────────────────
REGION="ap-south-1"          # Mumbai region — change if needed
PUBLIC_BUCKET="proptour-public-media-$(date +%s)"   # unique name
PRIVATE_BUCKET="proptour-private-docs-$(date +%s)"  # unique name

echo "======================================================"
echo "  PropTour — AWS Infrastructure Setup"
echo "  Region: $REGION"
echo "======================================================"

# ── 1. Create PUBLIC S3 bucket (images & virtual tours) ───────────────────
echo ""
echo "▶  Creating PUBLIC S3 bucket: $PUBLIC_BUCKET"
aws s3api create-bucket \
  --bucket "$PUBLIC_BUCKET" \
  --region "$REGION" \
  --create-bucket-configuration LocationConstraint="$REGION"

# Block public ACLs but allow bucket policy to permit CloudFront
aws s3api put-public-access-block \
  --bucket "$PUBLIC_BUCKET" \
  --public-access-block-configuration \
  "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false"

echo "✅  Public bucket created: $PUBLIC_BUCKET"

# ── 2. Create PRIVATE S3 bucket (legal documents) ─────────────────────────
echo ""
echo "▶  Creating PRIVATE S3 bucket: $PRIVATE_BUCKET"
aws s3api create-bucket \
  --bucket "$PRIVATE_BUCKET" \
  --region "$REGION" \
  --create-bucket-configuration LocationConstraint="$REGION"

# Block ALL public access — this is the private vault
aws s3api put-public-access-block \
  --bucket "$PRIVATE_BUCKET" \
  --public-access-block-configuration \
  "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

# Enable versioning for document history
aws s3api put-bucket-versioning \
  --bucket "$PRIVATE_BUCKET" \
  --versioning-configuration Status=Enabled

echo "✅  Private bucket created: $PRIVATE_BUCKET (versioning enabled, public access BLOCKED)"

# ── 3. Enable S3 Server-Side Encryption on private bucket ─────────────────
echo ""
echo "▶  Enabling AES-256 encryption on private bucket…"
aws s3api put-bucket-encryption \
  --bucket "$PRIVATE_BUCKET" \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }'
echo "✅  Encryption enabled"

# ── 4. Create CloudFront distribution for PUBLIC bucket ───────────────────
echo ""
echo "▶  Creating CloudFront distribution for public media…"

CF_RESPONSE=$(aws cloudfront create-distribution --distribution-config '{
  "CallerReference": "proptour-'$(date +%s)'",
  "Comment": "PropTour Public Media CDN",
  "DefaultCacheBehavior": {
    "TargetOriginId": "S3-'"$PUBLIC_BUCKET"'",
    "ViewerProtocolPolicy": "redirect-to-https",
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "Compress": true,
    "AllowedMethods": {
      "Quantity": 2,
      "Items": ["GET", "HEAD"]
    }
  },
  "Origins": {
    "Quantity": 1,
    "Items": [{
      "Id": "S3-'"$PUBLIC_BUCKET"'",
      "DomainName": "'"$PUBLIC_BUCKET"'.s3.'"$REGION"'.amazonaws.com",
      "S3OriginConfig": {
        "OriginAccessIdentity": ""
      }
    }]
  },
  "Enabled": true,
  "HttpVersion": "http2",
  "PriceClass": "PriceClass_All"
}')

CF_DOMAIN=$(echo "$CF_RESPONSE" | jq -r '.Distribution.DomainName')
CF_ID=$(echo "$CF_RESPONSE" | jq -r '.Distribution.Id')

echo "✅  CloudFront distribution created!"
echo "    Domain : $CF_DOMAIN"
echo "    ID     : $CF_ID"
echo "    ⚠️  CloudFront takes 10-15 minutes to deploy globally."

# ── 5. Create IAM Policy ──────────────────────────────────────────────────
echo ""
echo "▶  Creating IAM policy for PropTour…"

POLICY_DOC='{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicBucketReadWrite",
      "Effect": "Allow",
      "Action": ["s3:PutObject","s3:GetObject","s3:DeleteObject","s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::'"$PUBLIC_BUCKET"'",
        "arn:aws:s3:::'"$PUBLIC_BUCKET"'/*"
      ]
    },
    {
      "Sid": "PrivateBucketFull",
      "Effect": "Allow",
      "Action": ["s3:PutObject","s3:GetObject","s3:DeleteObject","s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::'"$PRIVATE_BUCKET"'",
        "arn:aws:s3:::'"$PRIVATE_BUCKET"'/*"
      ]
    }
  ]
}'

POLICY_ARN=$(aws iam create-policy \
  --policy-name PropTourS3Policy \
  --policy-document "$POLICY_DOC" \
  --query "Policy.Arn" --output text)

echo "✅  IAM Policy created: $POLICY_ARN"

# ── 6. Create IAM User and attach policy ──────────────────────────────────
echo ""
echo "▶  Creating IAM user: proptour-app…"
aws iam create-user --user-name proptour-app
aws iam attach-user-policy --user-name proptour-app --policy-arn "$POLICY_ARN"

KEYS=$(aws iam create-access-key --user-name proptour-app)
ACCESS_KEY=$(echo "$KEYS" | jq -r '.AccessKey.AccessKeyId')
SECRET_KEY=$(echo "$KEYS" | jq -r '.AccessKey.SecretAccessKey')

echo "✅  IAM user created with least-privilege S3 policy"

# ── 7. Summary ────────────────────────────────────────────────────────────
echo ""
echo "======================================================"
echo "  ✅  AWS SETUP COMPLETE — Copy these into backend/.env"
echo "======================================================"
echo ""
echo "  AWS_ACCESS_KEY_ID=$ACCESS_KEY"
echo "  AWS_SECRET_ACCESS_KEY=$SECRET_KEY"
echo "  AWS_REGION=$REGION"
echo "  S3_PUBLIC_BUCKET=$PUBLIC_BUCKET"
echo "  S3_PRIVATE_BUCKET=$PRIVATE_BUCKET"
echo "  CLOUDFRONT_DOMAIN=$CF_DOMAIN"
echo ""
echo "  ⚠️  IMPORTANT: Save these credentials now!"
echo "      The secret key cannot be retrieved again."
echo "======================================================"
