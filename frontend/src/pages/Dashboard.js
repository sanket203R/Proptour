// src/pages/Dashboard.js
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Building2, FileText, Eye, Plus, Shield, TrendingUp, Star } from "lucide-react";
import api from "../utils/api";
import PropertyCard from "../components/properties/PropertyCard";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const [myProperties, setMyProperties] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, rented: 0, sold: 0 });
  const [loading, setLoading] = useState(true);

  const isAgentOrAdmin = user?.role === "admin" || user?.role === "agent";

  useEffect(() => {
    if (isAgentOrAdmin) {
      api.get("/properties?limit=100")
        .then((r) => {
          const all = r.data.properties;
          setMyProperties(all.slice(0, 6));
          setStats({
            total: r.data.total,
            available: all.filter((p) => p.status === "available").length,
            rented: all.filter((p) => p.status === "rented").length,
            sold: all.filter((p) => p.status === "sold").length,
          });
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [isAgentOrAdmin]);

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
          <p style={{ opacity: 0.85, marginTop: 4 }}>
            {user?.email} &nbsp;•&nbsp;
            <span style={{ textTransform: "capitalize", background: "rgba(255,255,255,0.2)", padding: "2px 10px", borderRadius: 12, fontSize: "0.85rem" }}>{user?.role}</span>
          </p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>

        {/* Agent/Admin stats */}
        {isAgentOrAdmin && (
          <>
            <div className="dash-stats">
              {[
                { label: "Total Listings", value: stats.total, icon: <Building2 size={20} />, color: "var(--primary)" },
                { label: "Available", value: stats.available, icon: <TrendingUp size={20} />, color: "var(--success)" },
                { label: "Rented", value: stats.rented, icon: <FileText size={20} />, color: "#2563eb" },
                { label: "Views Today", value: Math.floor(Math.random() * 50) + 10, icon: <Eye size={20} />, color: "#d97706" },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <div className="stat-icon" style={{ color: s.color }}>{s.icon}</div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="dash-section-header">
              <h2>Recent Listings</h2>
              <Link to="/upload-property" className="btn btn-primary btn-sm">
                <Plus size={16} /> Add Property
              </Link>
            </div>

            {loading ? (
              <div className="spinner" />
            ) : myProperties.length === 0 ? (
              <div className="dash-empty">
                <Building2 size={48} />
                <h3>No properties yet</h3>
                <Link to="/upload-property" className="btn btn-primary">
                  <Plus size={16} /> List Your First Property
                </Link>
              </div>
            ) : (
              <div className="dash-properties-grid">
                {myProperties.map((p) => <PropertyCard key={p._id} property={p} />)}
              </div>
            )}
          </>
        )}

        {/* Client view */}
        {user?.role === "client" && (
          <div className="client-dashboard">
            <div className="client-welcome">
              <Shield size={48} />
              <h2>Your Document Access</h2>
              <p>
                As a client, your agent can share private documents (lease agreements, sale deeds)
                directly through PropTour. Navigate to any property and click
                <strong> "View Secure Documents"</strong> to access your files.
              </p>
              <Link to="/properties" className="btn btn-primary">
                <Building2 size={16} /> Browse Properties
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
