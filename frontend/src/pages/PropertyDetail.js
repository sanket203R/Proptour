// src/pages/PropertyDetail.js
import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { MapPin, BedDouble, Bath, Maximize2, Calendar, Eye, ArrowLeft, Shield, Upload } from "lucide-react";
import { toast } from "react-toastify";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import BookingModal from "../components/properties/BookingModal";
import "./PropertyDetail.css";

const fmt = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);

  const fetchProperty = () => {
    api.get(`/properties/${id}`)
      .then((r) => { setProperty(r.data.property); setLoading(false); })
      .catch(() => { toast.error("Property not found"); navigate("/properties"); });
  };

  useEffect(() => { fetchProperty(); }, [id]);

  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append("media", f));
    setUploading(true);
    try {
      const res = await api.post(`/properties/${id}/media`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data.message);
      fetchProperty();
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed — check your AWS credentials in .env");
    } finally { setUploading(false); }
  };

  if (loading) return <div className="spinner" />;
  if (!property) return null;

  const images = property.media?.filter((m) => m.fileType === "image") || [];
  const canManage = user && (user.role === "admin" || (user.role === "agent" && property.listedBy?._id === user._id) || user.role === "admin");
  const canBook = user?.role === "client" && property.status === "available";
  const isAvailable = property.status === "available";

  return (
    <div className="prop-detail">
      <div className="container">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="prop-detail-grid">
          {/* Left */}
          <div>
            {/* Gallery */}
            <div className="gallery">
              {images.length > 0 ? (
                <>
                  <div className="gallery-main">
                    <img src={images[activeImg].cloudfrontUrl} alt={property.title} />
                  </div>
                  {images.length > 1 && (
                    <div className="gallery-thumbs">
                      {images.map((img, i) => (
                        <img key={img._id} src={img.cloudfrontUrl} alt=""
                          className={i === activeImg ? "active" : ""}
                          onClick={() => setActiveImg(i)} />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="gallery-empty">No images uploaded yet</div>
              )}
            </div>

            {/* Media upload (agent/admin) */}
            {canManage && (
              <div className="media-upload-bar">
                <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                  {uploading ? "Uploading to S3…" : <><Upload size={14} /> Upload Images</>}
                  <input type="file" multiple accept="image/*,video/mp4" hidden onChange={handleMediaUpload} disabled={uploading} />
                </label>
                <span className="upload-note">Images are stored in AWS S3</span>
              </div>
            )}

            <div className="prop-section">
              <h2>About this property</h2>
              <p>{property.description}</p>
            </div>

            {property.amenities?.length > 0 && (
              <div className="prop-section">
                <h2>Amenities</h2>
                <div className="amenities-grid">
                  {property.amenities.map((a) => <span key={a} className="amenity-tag">{a}</span>)}
                </div>
              </div>
            )}
          </div>

          {/* Right: Summary */}
          <div>
            <div className="prop-summary card">
              <div className="prop-summary-header">
                <span className={`badge badge-${property.status}`}>{property.status}</span>
                <span className="prop-type-tag">{property.type}</span>
              </div>

              <h1 className="prop-summary-title">{property.title}</h1>

              <p className="prop-summary-location">
                <MapPin size={16} />
                {property.address?.street && `${property.address.street}, `}
                {property.address?.city}, {property.address?.state}
                {property.address?.pincode && ` - ${property.address.pincode}`}
              </p>

              <div className="prop-price-block">
                <span className="prop-price-big">{fmt(property.price)}</span>
                {property.priceType !== "sale" && <span className="prop-price-type">/{property.priceType.split("/")[1]}</span>}
              </div>

              <div className="prop-meta-grid">
                {property.bedrooms > 0 && <div><BedDouble size={20} /><strong>{property.bedrooms}</strong><span>Beds</span></div>}
                {property.bathrooms > 0 && <div><Bath size={20} /><strong>{property.bathrooms}</strong><span>Baths</span></div>}
                <div><Maximize2 size={20} /><strong>{property.area}</strong><span>sq.ft</span></div>
                {property.yearBuilt && <div><Calendar size={20} /><strong>{property.yearBuilt}</strong><span>Built</span></div>}
                <div><Eye size={20} /><strong>{property.views}</strong><span>Views</span></div>
              </div>

              <div className="prop-furnishing">
                <strong>Furnishing:</strong> {property.furnishing}
              </div>

              {property.listedBy && (
                <div className="prop-agent">
                  <div className="agent-avatar">{property.listedBy.name[0]}</div>
                  <div>
                    <strong>{property.listedBy.name}</strong>
                    <span>{property.listedBy.email}</span>
                    {property.listedBy.phone && <span>{property.listedBy.phone}</span>}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="prop-actions">
                {/* Book button — only for logged-in clients on available properties */}
                {canBook && (
                  <button className="btn btn-primary prop-action-btn" onClick={() => setShowBooking(true)}>
                    🏠 Request to Book
                  </button>
                )}

                {/* Not available */}
                {!isAvailable && (
                  <div className="prop-not-available">
                    This property is <strong>{property.status}</strong> and not accepting requests.
                  </div>
                )}

                {/* Not logged in */}
                {!user && (
                  <Link to="/login" className="btn btn-primary prop-action-btn" style={{ justifyContent: "center" }}>
                    Login to Book this Property
                  </Link>
                )}

                {/* Agent / admin sees manage link */}
                {user && user.role !== "client" && (
                  <div className="prop-manage-note">You are viewing as <strong>{user.role}</strong></div>
                )}

                {/* Documents */}
                {user && (
                  <Link to={`/properties/${id}/documents`} className="btn btn-outline prop-action-btn" style={{ justifyContent: "center" }}>
                    <Shield size={16} /> View Documents
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBooking && (
        <BookingModal
          property={property}
          onClose={() => setShowBooking(false)}
          onSuccess={fetchProperty}
        />
      )}
    </div>
  );
}
