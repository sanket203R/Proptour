# 🏠 PropTour — Cloud-Native Real Estate Management Platform

> **Academic Cloud Computing Project** — MERN Stack + AWS (S3, CloudFront, IAM, EC2) + Docker

---

## 📌 Table of Contents
1. [Project Overview](#project-overview)
2. [Cloud Architecture](#cloud-architecture)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [What You Need (Prerequisites)](#what-you-need)
6. [Step-by-Step Setup](#step-by-step-setup)
   - A. AWS Account Setup
   - B. Create S3 Buckets
   - C. Create CloudFront Distribution
   - D. Create IAM User
   - E. Configure .env
   - F. Run with Docker
7. [How to Run Locally](#how-to-run-locally)
8. [How to Deploy on EC2](#how-to-deploy-on-ec2)
9. [API Reference](#api-reference)
10. [Cloud Concepts Explained](#cloud-concepts-explained)

---

## Project Overview

PropTour is a full-stack real estate management platform that solves a real industry challenge:

| Challenge | Solution |
|---|---|
| Serving heavy media (property photos, virtual tours) fast to users globally | **Amazon S3 + CloudFront CDN** |
| Protecting confidential legal documents (lease agreements, sale deeds) | **S3 Private Bucket + IAM Pre-signed URLs** |
| Portable, scalable deployment | **Docker containers on Amazon EC2** |

---

## Cloud Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         AWS CLOUD                                    │
│                                                                      │
│  ┌──────────────┐    ┌──────────────────┐    ┌──────────────────┐  │
│  │  S3 PUBLIC   │───▶│   CloudFront CDN │───▶│   End Users      │  │
│  │  (images,    │    │   (Edge cached,  │    │   (fast media    │  │
│  │   tours)     │    │    HTTPS)        │    │    delivery)     │  │
│  └──────────────┘    └──────────────────┘    └──────────────────┘  │
│                                                                      │
│  ┌──────────────┐    ┌──────────────────┐    ┌──────────────────┐  │
│  │  S3 PRIVATE  │◀──▶│  IAM Policies   │    │   Pre-signed     │  │
│  │  (lease docs,│    │  (access control │───▶│   URLs (15-min   │  │
│  │   legal PDFs)│    │   for our server)│    │   expiring)      │  │
│  └──────────────┘    └──────────────────┘    └──────────────────┘  │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                     Amazon EC2 Instance                         │ │
│  │  ┌──────────────┐  ┌──────────────────┐  ┌─────────────────┐  │ │
│  │  │   Frontend   │  │  Backend (Node)  │  │    MongoDB      │  │ │
│  │  │ React+Nginx  │  │  Express API     │  │   Container     │  │ │
│  │  │ (port 80)    │  │  (port 5000)     │  │   (port 27017)  │  │ │
│  │  └──────────────┘  └──────────────────┘  └─────────────────┘  │ │
│  │              Docker Compose Network                             │ │
│  └────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### How CloudFront CDN Works in PropTour
1. Agent uploads property image → stored in **S3 PUBLIC bucket** (e.g., `properties/abc123/photo.jpg`)
2. Backend returns the **CloudFront URL**: `https://d1234abcd.cloudfront.net/properties/abc123/photo.jpg`
3. When a user requests the image, CloudFront checks its **edge cache**
4. If cached → serves instantly from nearest edge location (Mumbai, Singapore, etc.)
5. If not cached → fetches from S3, caches at edge for future requests

### How Pre-signed URLs Work in PropTour
1. Agent uploads lease agreement → stored in **S3 PRIVATE bucket** (NO public URL)
2. Client clicks "Request Secure Access" on the document vault
3. Backend verifies the client is **authorised** for that document
4. Backend calls AWS SDK: `getSignedUrl(s3Client, GetObjectCommand, { expiresIn: 900 })`
5. AWS generates a **cryptographically signed URL** containing:
   - The S3 object path
   - Your IAM credentials signature
   - Expiry timestamp (15 minutes)
6. Client gets a temporary URL → opens the document
7. After 15 minutes → URL is invalid. No new URL without backend authorisation.
8. Every access is **logged** with user, IP, and expiry timestamp

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Cloud Storage | AWS S3 (two buckets) |
| CDN | Amazon CloudFront |
| Identity | AWS IAM |
| Hosting | Amazon EC2 |
| Containerisation | Docker + Docker Compose |
| Reverse Proxy | Nginx |

---

## Project Structure

```
proptour/
├── backend/
│   ├── config/
│   │   ├── aws.js          ← AWS SDK v3 client setup
│   │   └── db.js           ← MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── propertyController.js   ← S3 + CloudFront media upload
│   │   └── documentController.js  ← Pre-signed URL generation ⭐
│   ├── middleware/
│   │   ├── auth.js         ← JWT + RBAC
│   │   └── upload.js       ← Multer-S3 (public + private)
│   ├── models/
│   │   ├── User.js
│   │   ├── Property.js     ← stores CloudFront URLs
│   │   └── Document.js     ← stores S3 keys (NOT URLs), access log
│   ├── routes/
│   │   ├── auth.js
│   │   ├── properties.js
│   │   └── documents.js    ← /presigned-url endpoint ⭐
│   ├── server.js
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/     ← Navbar, Footer
│   │   │   ├── properties/ ← PropertyCard
│   │   │   └── documents/  ← DocumentVault ⭐ (pre-signed UI)
│   │   ├── pages/
│   │   │   ├── Home.js, Properties.js, PropertyDetail.js
│   │   │   ├── Login.js, Register.js
│   │   │   ├── Dashboard.js, UploadProperty.js
│   │   │   └── DocumentsPage.js
│   │   ├── context/AuthContext.js
│   │   └── utils/api.js
│   ├── public/index.html
│   └── Dockerfile
│
├── nginx/
│   └── nginx.conf          ← SPA routing + API proxy
│
├── docker-compose.yml      ← Production
├── docker-compose.dev.yml  ← Development
├── aws-setup.sh            ← One-time AWS infra setup
└── ec2-deploy.sh           ← EC2 deployment script
```

---

## What You Need

### Accounts & Access Required

| Requirement | Where to get it | Cost |
|---|---|---|
| **AWS Account** | [aws.amazon.com](https://aws.amazon.com) | Free tier available |
| **AWS IAM User** with S3 + CloudFront permissions | AWS Console → IAM | Free |
| **Two S3 Buckets** | AWS Console → S3 (or run `aws-setup.sh`) | ~$0.02/GB/month |
| **CloudFront Distribution** | AWS Console → CloudFront (or `aws-setup.sh`) | ~$0.01/10K requests |
| **MongoDB** | Local Docker (included) or [MongoDB Atlas](https://mongodb.com/atlas) Free tier | Free |
| **EC2 Instance** (for deployment) | AWS Console → EC2 | t2.micro free tier |
| **Docker Desktop** | [docker.com](https://docker.com) | Free |
| **Node.js 20+** | [nodejs.org](https://nodejs.org) | Free |

### AWS Services Used (all in ap-south-1 Mumbai region by default)
- **Amazon S3** — 2 buckets (public media + private documents)
- **Amazon CloudFront** — CDN distribution for public media
- **AWS IAM** — User with least-privilege S3 policy
- **Amazon EC2** — t2.micro instance for hosting (free tier eligible)

---

## Step-by-Step Setup

### A. Create an AWS Account
1. Go to [aws.amazon.com](https://aws.amazon.com) and sign up
2. Add a payment method (required even for free tier)
3. Verify your phone number

### B. Create Two S3 Buckets

**Option 1: Automated (recommended)**
```bash
# Install AWS CLI first: https://aws.amazon.com/cli/
aws configure      # Enter your Access Key, Secret Key, Region: ap-south-1
chmod +x aws-setup.sh
./aws-setup.sh     # Creates both buckets, CloudFront, IAM user — copies keys
```

**Option 2: Manual via AWS Console**

**Public Bucket (for images):**
1. AWS Console → S3 → Create bucket
2. Name: `proptour-public-media-yourname` (must be globally unique)
3. Region: `ap-south-1`
4. Uncheck "Block all public access" (we'll use bucket policy)
5. Create bucket
6. Go to Permissions → Bucket Policy → paste:
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "CloudFrontRead",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::YOUR-PUBLIC-BUCKET-NAME/*"
  }]
}
```

**Private Bucket (for legal docs):**
1. Create another bucket: `proptour-private-docs-yourname`
2. Keep "Block all public access" **ON** (default)
3. Enable Versioning (recommended)
4. Enable Server-side encryption (AES-256)

### C. Create CloudFront Distribution
1. AWS Console → CloudFront → Create Distribution
2. Origin domain: select your **public** S3 bucket
3. Viewer protocol policy: **Redirect HTTP to HTTPS**
4. Price class: **Use all edge locations**
5. Click Create
6. Copy the **Distribution domain name** (e.g., `d1234abcde.cloudfront.net`)
7. Wait 10-15 minutes for deployment

### D. Create IAM User
1. AWS Console → IAM → Users → Create User
2. Name: `proptour-app`
3. Permissions: Attach policies directly → Create inline policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject","s3:GetObject","s3:DeleteObject","s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::YOUR-PUBLIC-BUCKET",
        "arn:aws:s3:::YOUR-PUBLIC-BUCKET/*",
        "arn:aws:s3:::YOUR-PRIVATE-BUCKET",
        "arn:aws:s3:::YOUR-PRIVATE-BUCKET/*"
      ]
    }
  ]
}
```
4. Create user → Security credentials → **Create access key**
5. Choose "Application running outside AWS"
6. **Copy Access Key ID and Secret Access Key** — you won't see the secret again!

### E. Configure .env File
```bash
cd proptour/backend
cp .env.example .env
```

Edit `backend/.env` and fill in **all** the values:
```env
PORT=5000
NODE_ENV=production
MONGO_URI=mongodb://mongo:27017/proptour
JWT_SECRET=your_long_random_secret_here_at_least_64_characters
JWT_EXPIRE=7d

AWS_ACCESS_KEY_ID=AKIA...          ← from Step D
AWS_SECRET_ACCESS_KEY=...          ← from Step D
AWS_REGION=ap-south-1

S3_PUBLIC_BUCKET=proptour-public-media-yourname    ← from Step B
S3_PRIVATE_BUCKET=proptour-private-docs-yourname   ← from Step B
CLOUDFRONT_DOMAIN=d1234abcde.cloudfront.net        ← from Step C

PRESIGNED_URL_EXPIRY=900
FRONTEND_URL=http://localhost:3000
```

---

## How to Run Locally

### Prerequisites
- Docker Desktop installed and running
- `backend/.env` file configured (Step E above)

### Commands

```bash
# Clone / navigate to project
cd proptour

# Start ALL services (MongoDB + Backend + Frontend)
docker compose up --build

# Or run in background
docker compose up --build -d

# View logs
docker compose logs -f

# Stop
docker compose down
```

**Access the app:**
- 🌐 Frontend: [http://localhost](http://localhost)
- 🔧 Backend API: [http://localhost/api/health](http://localhost/api/health)

### Development Mode (with hot reload)
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```
- Frontend dev server: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:5000/api](http://localhost:5000/api)

---

## How to Deploy on EC2

### 1. Launch EC2 Instance
1. AWS Console → EC2 → Launch Instance
2. **AMI**: Ubuntu 22.04 LTS (or Amazon Linux 2023)
3. **Instance type**: t2.micro (free tier)
4. **Key pair**: Create new → download `.pem` file
5. **Security group** — Add inbound rules:
   - SSH: Port 22 (your IP only)
   - HTTP: Port 80 (Anywhere 0.0.0.0/0)
   - HTTPS: Port 443 (optional)
6. Launch instance

### 2. SSH into EC2
```bash
chmod 400 your-key.pem
ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

### 3. Copy .env to EC2
```bash
# From your LOCAL machine:
scp -i your-key.pem backend/.env ubuntu@YOUR_EC2_IP:/home/ubuntu/
```

### 4. Run deploy script on EC2
```bash
# On EC2:
curl -O https://raw.githubusercontent.com/YOUR_USERNAME/proptour/main/ec2-deploy.sh
chmod +x ec2-deploy.sh
./ec2-deploy.sh
```

### 5. Access the app
Open `http://YOUR_EC2_PUBLIC_IP` in your browser.

---

## API Reference

### Auth
| Method | URL | Access | Description |
|--------|-----|--------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, get JWT |
| GET | `/api/auth/me` | Private | Get current user |

### Properties
| Method | URL | Access | Description |
|--------|-----|--------|-------------|
| GET | `/api/properties` | Public | List properties (filter, paginate) |
| GET | `/api/properties/:id` | Public | Get single property |
| POST | `/api/properties` | Agent/Admin | Create listing |
| PUT | `/api/properties/:id` | Agent/Admin | Update listing |
| POST | `/api/properties/:id/media` | Agent/Admin | Upload to **S3 PUBLIC** → CloudFront |
| DELETE | `/api/properties/:id` | Admin | Delete listing + S3 files |

### Documents (Secure Vault)
| Method | URL | Access | Description |
|--------|-----|--------|-------------|
| GET | `/api/properties/:id/documents` | Private | List documents (metadata only) |
| POST | `/api/properties/:id/documents` | Agent/Admin | Upload to **S3 PRIVATE** |
| **GET** | **`/api/properties/:id/documents/:docId/presigned-url`** | **Private** | **⭐ Generate Pre-signed URL** |
| PUT | `/api/documents/:id/authorise` | Agent/Admin | Grant client access |
| GET | `/api/documents/:id/access-log` | Admin | View audit trail |

---

## Cloud Concepts Explained

### 1. Amazon S3 (Simple Storage Service)
S3 is AWS's object storage service. In PropTour we use **two separate buckets** with different access policies, which is a real-world pattern:

- **Public bucket** — stores property photos and virtual tours. Has a bucket policy allowing public read, so CloudFront can cache and serve the files.
- **Private bucket** — stores legal documents. Has **all public access blocked** at the bucket level. No one can access files without our server generating a signed URL.

### 2. Amazon CloudFront (CDN)
CloudFront is a Content Delivery Network with **400+ edge locations** globally. When a user in Chennai requests a property image:
1. CloudFront checks its nearest edge cache
2. If hit → serves in milliseconds (file never leaves India)
3. If miss → fetches from S3 in Mumbai, caches it for next time

This is why `cloudfrontUrl` is stored in the database instead of the S3 URL — the CDN URL is always faster.

### 3. AWS IAM (Identity and Access Management)
IAM controls **who can do what** in AWS. PropTour creates a dedicated IAM user (`proptour-app`) with a **least-privilege policy** — it can only access the two PropTour S3 buckets and nothing else. If these credentials were ever leaked, the blast radius is limited.

### 4. S3 Pre-signed URLs
A pre-signed URL is a **temporary, time-limited URL** that grants access to a private S3 object. The magic:
- Generated by our server using `@aws-sdk/s3-request-presigner`
- Contains a cryptographic signature proving it was authorized by our IAM user
- Has an embedded expiry (900 seconds = 15 minutes)
- After expiry → the URL returns `403 Access Denied`
- The private S3 bucket remains **permanently closed to the public**

### 5. Amazon EC2 (Elastic Compute Cloud)
EC2 is AWS's virtual server (VM) service. PropTour runs its entire Docker Compose stack on a single t2.micro EC2 instance. In production, you'd scale this to multiple instances behind a Load Balancer.

### 6. Docker & Docker Compose
Docker packages our three services (MongoDB, Node.js API, React+Nginx) into containers that run identically on any machine. Docker Compose defines how these containers talk to each other via a private internal network, so `backend` can reach `mongo` simply by hostname.
