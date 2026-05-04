// src/components/layout/Footer.js
import React from "react";
import { Link } from "react-router-dom";
import { Building2, Phone, Mail, MapPin } from "lucide-react";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="brand-row">
              <Building2 size={24} />
              <span>Prop<strong>Tour</strong></span>
            </div>
            <p>India's trusted real estate platform. Find your perfect home, office or investment property across all major cities.</p>
            <div className="footer-contact">
              <span><Phone size={14} /> +91 98765 43210</span>
              <span><Mail size={14} /> hello@proptour.in</span>
              <span><MapPin size={14} /> Mumbai, Maharashtra</span>
            </div>
          </div>

          <div className="footer-col">
            <h4>Browse</h4>
            <ul>
              <li><Link to="/properties">All Properties</Link></li>
              <li><Link to="/properties?type=apartment">Apartments</Link></li>
              <li><Link to="/properties?type=villa">Villas</Link></li>
              <li><Link to="/properties?type=office">Commercial</Link></li>
              <li><Link to="/properties?type=plot">Plots</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Cities</h4>
            <ul>
              <li><Link to="/properties?city=Mumbai">Mumbai</Link></li>
              <li><Link to="/properties?city=Pune">Pune</Link></li>
              <li><Link to="/properties?city=Bangalore">Bangalore</Link></li>
              <li><Link to="/properties?city=Delhi">Delhi</Link></li>
              <li><Link to="/properties?city=Hyderabad">Hyderabad</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} PropTour. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
