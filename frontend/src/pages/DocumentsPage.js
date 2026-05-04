// src/pages/DocumentsPage.js
import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "../utils/api";
import DocumentVault from "../components/documents/DocumentVault";

export default function DocumentsPage() {
  const { id } = useParams();
  const [property, setProperty] = useState(null);

  useEffect(() => {
    api.get(`/properties/${id}`).then((r) => setProperty(r.data.property)).catch(() => {});
  }, [id]);

  return (
    <div style={{ padding: "32px 0 64px" }}>
      <div className="container">
        <Link to={`/properties/${id}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--primary)", fontWeight: 600, marginBottom: 20, fontSize: "0.92rem" }}>
          <ArrowLeft size={16} /> Back to Property
        </Link>

        {property && (
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", marginBottom: 4 }}>
              {property.title}
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {property.address?.city}, {property.address?.state}
            </p>
          </div>
        )}

        <DocumentVault propertyId={id} />
      </div>
    </div>
  );
}
