// src/components/layout/Navbar.js
import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Building2, Menu, X, LogOut, LayoutDashboard, Upload, CalendarCheck } from "lucide-react";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/"); setOpen(false); };
  const isActive = (path) => location.pathname === path;
  const close = () => setOpen(false);

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-brand" onClick={close}>
          <Building2 size={28} />
          <span>Prop<strong>Tour</strong></span>
        </Link>

        <ul className={`navbar-links ${open ? "open" : ""}`}>
          <li><Link to="/" className={isActive("/") ? "active" : ""} onClick={close}>Home</Link></li>
          <li><Link to="/properties" className={isActive("/properties") ? "active" : ""} onClick={close}>Properties</Link></li>

          {user ? (
            <>
              <li>
                <Link to="/dashboard" className={isActive("/dashboard") ? "active" : ""} onClick={close}>
                  <LayoutDashboard size={15} style={{ marginRight: 4 }} />Dashboard
                </Link>
              </li>

              {/* Bookings — client sees "My Bookings", agent sees "Requests" */}
              <li>
                <Link to="/bookings" className={isActive("/bookings") ? "active" : ""} onClick={close}>
                  <CalendarCheck size={15} style={{ marginRight: 4 }} />
                  {user.role === "client" ? "My Bookings" : "Requests"}
                </Link>
              </li>

              {(user.role === "admin" || user.role === "agent") && (
                <li>
                  <Link to="/upload-property" className={isActive("/upload-property") ? "active" : ""} onClick={close}>
                    <Upload size={15} style={{ marginRight: 4 }} />List Property
                  </Link>
                </li>
              )}

              <li className="navbar-user">
                <span className="user-badge">{user.role}</span>
                <span className="user-name">{user.name.split(" ")[0]}</span>
                <button className="btn-icon" onClick={handleLogout} title="Logout">
                  <LogOut size={18} />
                </button>
              </li>
            </>
          ) : (
            <>
              <li><Link to="/login" className="btn btn-outline btn-sm" onClick={close}>Login</Link></li>
              <li><Link to="/register" className="btn btn-primary btn-sm" onClick={close}>Register</Link></li>
            </>
          )}
        </ul>

        <button className="hamburger" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </nav>
  );
}
