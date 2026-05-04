// seed.js — Run once to populate DB with demo data
// Usage inside Docker: docker exec proptour_backend node seed.js
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Property = require("./models/Property");

const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/proptour";

const IMGS = {
  apartment: [
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
  ],
  villa: [
    "https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800",
    "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800",
  ],
  office: [
    "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800",
    "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800",
  ],
  penthouse: [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800",
  ],
  plot: [
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800",
  ],
};

const media = (type) =>
  (IMGS[type] || IMGS.apartment).map((url, i) => ({
    s3Key: `demo/${type}/${i}.jpg`,
    cloudfrontUrl: url,
    fileType: "image",
    isPrimary: i === 0,
  }));

const PROPERTIES = [
  {
    title: "Spacious 3BHK Apartment in Bandra West",
    description: "Beautifully designed 3-bedroom apartment in the heart of Bandra West. Features modern interiors, large balcony with sea view, premium fittings, and 24/7 security. Walking distance to Carter Road and Linking Road.",
    type: "apartment", status: "available", price: 28500000, priceType: "sale",
    address: { street: "14, Sea Breeze Society, Carter Road", city: "Mumbai", state: "Maharashtra", pincode: "400050" },
    bedrooms: 3, bathrooms: 2, area: 1450, furnishing: "furnished",
    amenities: ["Parking", "Swimming Pool", "Gym", "Lift", "Security", "Power Backup"],
    yearBuilt: 2019, isFeatured: true,
  },
  {
    title: "Luxury 4BHK Villa with Private Pool",
    description: "Stunning independent villa spread over 3500 sq ft in a gated community. Private swimming pool, landscaped garden, home theatre, modular kitchen and servant quarters. Perfect for families seeking luxury living.",
    type: "villa", status: "available", price: 75000000, priceType: "sale",
    address: { street: "Plot 7, Green Valley Estates", city: "Pune", state: "Maharashtra", pincode: "411021" },
    bedrooms: 4, bathrooms: 4, area: 3500, furnishing: "furnished",
    amenities: ["Parking", "Swimming Pool", "Garden", "Security", "CCTV", "Club House"],
    yearBuilt: 2021, isFeatured: true,
  },
  {
    title: "Modern 2BHK Flat for Rent in Koramangala",
    description: "Fully furnished 2BHK flat in premium Koramangala location. Just 5 mins from major tech parks. Includes high-speed internet, smart TV, fully equipped kitchen. Ideal for IT professionals and young couples.",
    type: "apartment", status: "available", price: 45000, priceType: "rent/month",
    address: { street: "12th Main, 5th Block", city: "Bangalore", state: "Karnataka", pincode: "560095" },
    bedrooms: 2, bathrooms: 2, area: 1100, furnishing: "furnished",
    amenities: ["Parking", "Gym", "Lift", "Security", "Power Backup", "Internet"],
    yearBuilt: 2018, isFeatured: true,
  },
  {
    title: "Premium Office Space in Cyber City",
    description: "Grade-A commercial office space available on lease in Cyber City, Gurgaon. Open floor plan accommodating 80-100 employees. Excellent connectivity, Metro within 500m, dedicated power backup and high-speed internet.",
    type: "office", status: "available", price: 180000, priceType: "rent/month",
    address: { street: "Tower B, DLF Cyber City", city: "Gurgaon", state: "Haryana", pincode: "122002" },
    bedrooms: 0, bathrooms: 4, area: 4200, furnishing: "semi-furnished",
    amenities: ["Parking", "Lift", "Security", "Power Backup", "Internet", "CCTV", "Fire Safety"],
    yearBuilt: 2020, isFeatured: false,
  },
  {
    title: "Sea-Facing Penthouse in Marine Lines",
    description: "Exclusive sea-facing penthouse with panoramic views of the Arabian Sea. Double-height ceilings, private terrace, jacuzzi, home automation system and premium imported fittings. A truly rare Mumbai property.",
    type: "penthouse", status: "available", price: 120000000, priceType: "sale",
    address: { street: "Marine Drive, Nariman Point", city: "Mumbai", state: "Maharashtra", pincode: "400020" },
    bedrooms: 5, bathrooms: 5, area: 5200, furnishing: "furnished",
    amenities: ["Parking", "Swimming Pool", "Gym", "Security", "CCTV", "Club House", "Garden"],
    yearBuilt: 2022, isFeatured: true,
  },
  {
    title: "Affordable 1BHK in Hinjewadi IT Park Area",
    description: "Compact and well-maintained 1BHK apartment just 2km from Hinjewadi IT Park Phase 1. Ideal for working professionals. Bus stop at doorstep, nearby supermarket and restaurants.",
    type: "apartment", status: "available", price: 18000, priceType: "rent/month",
    address: { street: "Wakad Road, Phase 1", city: "Pune", state: "Maharashtra", pincode: "411057" },
    bedrooms: 1, bathrooms: 1, area: 620, furnishing: "semi-furnished",
    amenities: ["Parking", "Security", "Power Backup"],
    yearBuilt: 2016, isFeatured: false,
  },
  {
    title: "Residential Plot in Electronic City",
    description: "Prime residential plot in fast-developing Electronic City Phase 2. BMRDA approved layout, clear title, all utilities available at site. Great investment opportunity with high appreciation potential.",
    type: "plot", status: "available", price: 9500000, priceType: "sale",
    address: { street: "Electronic City Phase 2", city: "Bangalore", state: "Karnataka", pincode: "560100" },
    bedrooms: 0, bathrooms: 0, area: 2400, furnishing: "unfurnished",
    amenities: [],
    isFeatured: false,
  },
  {
    title: "3BHK Builder Floor in Vasant Kunj",
    description: "Bright and airy 3BHK builder floor on the 2nd floor with dedicated parking. Modular kitchen, wooden flooring in bedrooms, premium bathrooms. Close to DLF Promenade mall and good schools.",
    type: "apartment", status: "rented", price: 55000, priceType: "rent/month",
    address: { street: "Sector C, Pocket 5", city: "Delhi", state: "Delhi", pincode: "110070" },
    bedrooms: 3, bathrooms: 3, area: 1800, furnishing: "semi-furnished",
    amenities: ["Parking", "Security", "Power Backup", "CCTV"],
    yearBuilt: 2015, isFeatured: false,
  },
  {
    title: "Luxury Villa in Jubilee Hills",
    description: "Magnificent independent villa in the most prestigious address in Hyderabad. Italian marble flooring, imported wooden panelling, professional landscaping, infinity pool and home theatre.",
    type: "villa", status: "available", price: 95000000, priceType: "sale",
    address: { street: "Road No. 36, Jubilee Hills", city: "Hyderabad", state: "Telangana", pincode: "500033" },
    bedrooms: 5, bathrooms: 5, area: 6000, furnishing: "furnished",
    amenities: ["Parking", "Swimming Pool", "Gym", "Security", "CCTV", "Garden", "Club House", "Play Area"],
    yearBuilt: 2023, isFeatured: true,
  },
  {
    title: "Studio Apartment near Whitefield",
    description: "Compact studio apartment perfect for single working professionals. Just 1km from ITPL, Whitefield. Fully furnished with washing machine, microwave and WiFi included. Zero brokerage.",
    type: "apartment", status: "available", price: 14000, priceType: "rent/month",
    address: { street: "ITPL Main Road", city: "Bangalore", state: "Karnataka", pincode: "560066" },
    bedrooms: 1, bathrooms: 1, area: 420, furnishing: "furnished",
    amenities: ["Security", "Power Backup", "Internet", "Lift"],
    yearBuilt: 2017, isFeatured: false,
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅  Connected to MongoDB");

    await User.deleteMany({});
    await Property.deleteMany({});
    console.log("🗑   Cleared existing data");

    // ── Create users using .save() so the pre-save hook hashes the password ──
    const admin = new User({ name: "Rajesh Sharma", email: "admin@proptour.in", password: "admin123", role: "admin", phone: "+91 98765 43210" });
    await admin.save();

    const agent = new User({ name: "Priya Patel", email: "agent@proptour.in", password: "agent123", role: "agent", phone: "+91 87654 32109" });
    await agent.save();

    const client = new User({ name: "Amit Verma", email: "client@proptour.in", password: "client123", role: "client", phone: "+91 76543 21098" });
    await client.save();

    console.log("👥  Created 3 demo users");

    for (const prop of PROPERTIES) {
      await Property.create({
        ...prop,
        listedBy: agent._id,
        media: media(prop.type),
        views: Math.floor(Math.random() * 500) + 50,
      });
    }

    console.log(`🏠  Created ${PROPERTIES.length} demo properties`);
    console.log("\n==============================================");
    console.log("  DEMO LOGIN CREDENTIALS");
    console.log("==============================================");
    console.log("  Admin  : admin@proptour.in  / admin123");
    console.log("  Agent  : agent@proptour.in  / agent123");
    console.log("  Client : client@proptour.in / client123");
    console.log("==============================================\n");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  }
}

seed();