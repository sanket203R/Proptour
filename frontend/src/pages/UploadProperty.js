// src/pages/UploadProperty.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Building2, Plus } from "lucide-react";
import api from "../utils/api";
import "./UploadProperty.css";

const AMENITIES = ["Parking", "Swimming Pool", "Gym", "Lift", "Security", "Power Backup", "Garden", "Club House", "Play Area", "Fire Safety", "CCTV", "Internet"];

export default function UploadProperty() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [form, setForm] = useState({
    title: "", description: "", type: "apartment", status: "available",
    price: "", priceType: "sale",
    "address.street": "", "address.city": "", "address.state": "", "address.pincode": "",
    bedrooms: "", bathrooms: "", area: "", furnishing: "unfurnished", yearBuilt: "",
    isFeatured: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const toggleAmenity = (a) => {
    setSelectedAmenities((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Build nested address object
    const payload = {
      title: form.title, description: form.description,
      type: form.type, status: form.status,
      price: Number(form.price), priceType: form.priceType,
      address: {
        street: form["address.street"], city: form["address.city"],
        state: form["address.state"], pincode: form["address.pincode"],
      },
      bedrooms: Number(form.bedrooms) || 0,
      bathrooms: Number(form.bathrooms) || 0,
      area: Number(form.area),
      furnishing: form.furnishing,
      yearBuilt: form.yearBuilt ? Number(form.yearBuilt) : undefined,
      isFeatured: form.isFeatured,
      amenities: selectedAmenities,
    };

    try {
      const res = await api.post("/properties", payload);
      toast.success("Property listed! You can now upload images.");
      navigate(`/properties/${res.data.property._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create listing");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1><Building2 size={28} style={{ verticalAlign: "middle", marginRight: 10 }} />List a Property</h1>
          <p>Fill in the details below. You can upload media and documents after saving.</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
        <form onSubmit={handleSubmit} className="upload-form">

          {/* Basic Info */}
          <div className="form-section">
            <h2>Basic Information</h2>
            <div className="form-grid-2">
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Property Title *</label>
                <input name="title" required className="form-control" value={form.title} onChange={handleChange} placeholder="e.g. Spacious 3BHK Apartment in Bandra West" />
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select name="type" required className="form-control" value={form.type} onChange={handleChange}>
                  {["apartment","villa","office","plot","warehouse","penthouse"].map((t) => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select name="status" className="form-control" value={form.status} onChange={handleChange}>
                  {["available","rented","sold","under_review"].map((s) => (
                    <option key={s} value={s}>{s.replace("_"," ").replace(/\b\w/g,c=>c.toUpperCase())}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Description *</label>
                <textarea name="description" required rows={4} className="form-control" value={form.description} onChange={handleChange} placeholder="Describe the property in detail…" />
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="form-section">
            <h2>Pricing</h2>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Price (₹) *</label>
                <input name="price" type="number" required className="form-control" value={form.price} onChange={handleChange} placeholder="5000000" />
              </div>
              <div className="form-group">
                <label className="form-label">Price Type</label>
                <select name="priceType" className="form-control" value={form.priceType} onChange={handleChange}>
                  <option value="sale">For Sale</option>
                  <option value="rent/month">Rent / Month</option>
                  <option value="rent/year">Rent / Year</option>
                </select>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="form-section">
            <h2>Location</h2>
            <div className="form-grid-2">
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Street Address</label>
                <input name="address.street" className="form-control" value={form["address.street"]} onChange={handleChange} placeholder="123, MG Road" />
              </div>
              <div className="form-group">
                <label className="form-label">City *</label>
                <input name="address.city" required className="form-control" value={form["address.city"]} onChange={handleChange} placeholder="Mumbai" />
              </div>
              <div className="form-group">
                <label className="form-label">State *</label>
                <input name="address.state" required className="form-control" value={form["address.state"]} onChange={handleChange} placeholder="Maharashtra" />
              </div>
              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input name="address.pincode" className="form-control" value={form["address.pincode"]} onChange={handleChange} placeholder="400001" />
              </div>
            </div>
          </div>

          {/* Property Details */}
          <div className="form-section">
            <h2>Property Details</h2>
            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label">Bedrooms</label>
                <input name="bedrooms" type="number" min="0" className="form-control" value={form.bedrooms} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Bathrooms</label>
                <input name="bathrooms" type="number" min="0" className="form-control" value={form.bathrooms} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Area (sq.ft) *</label>
                <input name="area" type="number" required className="form-control" value={form.area} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Furnishing</label>
                <select name="furnishing" className="form-control" value={form.furnishing} onChange={handleChange}>
                  <option value="furnished">Furnished</option>
                  <option value="semi-furnished">Semi-Furnished</option>
                  <option value="unfurnished">Unfurnished</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Year Built</label>
                <input name="yearBuilt" type="number" className="form-control" value={form.yearBuilt} onChange={handleChange} placeholder="2020" />
              </div>
              <div className="form-group" style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 28 }}>
                <input name="isFeatured" type="checkbox" id="featured" checked={form.isFeatured} onChange={handleChange} style={{ width: 18, height: 18 }} />
                <label htmlFor="featured" style={{ cursor: "pointer", fontWeight: 500 }}>Mark as Featured</label>
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="form-section">
            <h2>Amenities</h2>
            <div className="amenities-picker">
              {AMENITIES.map((a) => (
                <button type="button" key={a}
                  className={`amenity-btn ${selectedAmenities.includes(a) ? "selected" : ""}`}
                  onClick={() => toggleAmenity(a)}>
                  {a}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: "14px 40px", fontSize: "1rem" }} disabled={loading}>
            {loading ? "Saving…" : <><Plus size={18} /> Save Listing</>}
          </button>
        </form>
      </div>
    </div>
  );
}
