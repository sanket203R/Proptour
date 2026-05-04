// src/components/properties/PropertyCard.js
import React from "react";
import { Link } from "react-router-dom";
import { MapPin, BedDouble, Bath, Maximize2, Eye } from "lucide-react";
import "./PropertyCard.css";

const formatPrice = (price, type) => {
  const fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  return `${fmt.format(price)}${type !== "sale" ? `/${type.split("/")[1]}` : ""}`;
};

export default function PropertyCard({ property }) {
  const primaryMedia = property.media?.find((m) => m.isPrimary) || property.media?.[0];

  return (
    <div className="prop-card card">
      <Link to={`/properties/${property._id}`} className="prop-card-img-wrap">
        {primaryMedia ? (
          <img src={primaryMedia.cloudfrontUrl} alt={property.title} loading="lazy" />
        ) : (
          <div className="prop-card-no-img">
            <span>No Image</span>
          </div>
        )}
        <span className={`badge badge-${property.status} prop-status`}>{property.status}</span>
        {property.isFeatured && <span className="prop-featured">★ Featured</span>}
      </Link>

      <div className="prop-card-body">
        <p className="prop-type">{property.type}</p>
        <h3 className="prop-title">
          <Link to={`/properties/${property._id}`}>{property.title}</Link>
        </h3>
        <p className="prop-location">
          <MapPin size={14} />{property.address?.city}, {property.address?.state}
        </p>

        <div className="prop-stats">
          {property.bedrooms > 0 && <span><BedDouble size={14} /> {property.bedrooms} Beds</span>}
          {property.bathrooms > 0 && <span><Bath size={14} /> {property.bathrooms} Baths</span>}
          <span><Maximize2 size={14} /> {property.area} sq.ft</span>
          <span><Eye size={14} /> {property.views}</span>
        </div>

        <div className="prop-footer">
          <span className="prop-price">{formatPrice(property.price, property.priceType)}</span>
          <Link to={`/properties/${property._id}`} className="btn btn-primary btn-sm">View</Link>
        </div>
      </div>
    </div>
  );
}
