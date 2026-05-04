// src/pages/Home.js
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Shield, Star, MapPin, TrendingUp, HeartHandshake, ArrowRight } from "lucide-react";
import PropertyCard from "../components/properties/PropertyCard";
import api from "../utils/api";
import "./Home.css";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [stats, setStats] = useState({ total: 0, cities: 0 });
  const [searchCity, setSearchCity] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/properties?featured=true&limit=6")
      .then((r) => {
        setFeatured(r.data.properties);
        const cities = new Set(r.data.properties.map(p => p.address?.city)).size;
        setStats({ total: r.data.total || r.data.properties.length, cities });
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/properties${searchCity ? `?city=${searchCity}` : ""}`);
  };

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content">
          <p className="hero-eyebrow"><MapPin size={16} /> India's Trusted Property Platform</p>
          <h1 className="hero-title">Find Your Perfect<br /><span>Dream Home</span></h1>
          <p className="hero-sub">
            Browse thousands of verified properties across India.<br />
            Buy, rent or invest — all in one place.
          </p>
          <form className="hero-search" onSubmit={handleSearch}>
            <input
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              placeholder="Search by city (e.g. Mumbai, Pune, Bangalore)…"
            />
            <button type="submit" className="btn btn-accent">
              <Search size={18} /> Search
            </button>
          </form>
          <div className="hero-stats">
            <div><strong>500+</strong><span>Properties</span></div>
            <div><strong>15+</strong><span>Cities</span></div>
            <div><strong>1000+</strong><span>Happy Clients</span></div>
            <div><strong>100%</strong><span>Verified</span></div>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="section features-section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Why Choose PropTour?</h2>
              <p style={{ color: "var(--text-muted)", marginTop: 6 }}>Everything you need to find your next property</p>
            </div>
          </div>
          <div className="features-grid">
            {[
              { icon: <Shield size={32} />, title: "Verified Listings", desc: "Every property is personally verified by our agents before being listed. No fake listings, no surprises." },
              { icon: <HeartHandshake size={32} />, title: "Trusted Agents", desc: "Our network of certified real estate agents are available 7 days a week to help you find your perfect match." },
              { icon: <TrendingUp size={32} />, title: "Best Prices", desc: "We negotiate the best deals on your behalf. Our market data ensures you never overpay for a property." },
              { icon: <Star size={32} />, title: "Secure Documents", desc: "All legal documents including lease agreements and sale deeds are managed securely through our platform." },
            ].map((f) => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured listings */}
      {featured.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <h2>Featured Properties</h2>
                <p style={{ color: "var(--text-muted)", marginTop: 6 }}>Handpicked premium listings across India</p>
              </div>
              <Link to="/properties" className="see-all">View all <ArrowRight size={16} /></Link>
            </div>
            <div className="properties-grid">
              {featured.map((p) => <PropertyCard key={p._id} property={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="cta-banner section">
        <div className="container">
          <div className="cta-inner">
            <div className="cta-text">
              <h2>Ready to Find Your Dream Home?</h2>
              <p>Join thousands of happy clients who found their perfect property through PropTour. Browse verified listings across Mumbai, Pune, Bangalore, Delhi and more.</p>
              <div className="cta-btns">
                <Link to="/properties" className="btn btn-accent">Browse Properties</Link>
                <Link to="/register" className="btn btn-outline-white">Create Free Account</Link>
              </div>
            </div>
            <div className="cta-cities">
              {["Mumbai", "Pune", "Bangalore", "Delhi", "Hyderabad", "Chennai", "Gurgaon", "Noida"].map(c => (
                <button key={c} className="city-chip" onClick={() => navigate(`/properties?city=${c}`)}>{c}</button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
