// src/pages/Login.js
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LogIn, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <LogIn size={32} />
          <h1>Sign In</h1>
          <p>Access your PropTour account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email" required
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="pw-wrap">
              <input
                type={showPw ? "text" : "password"} required
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Register</Link>
        </p>

        <div className="auth-demo">
          <p><strong>Demo credentials — click to fill:</strong></p>
          <div className="demo-btns">
            <button type="button" className="demo-btn" onClick={() => setForm({ email: "admin@proptour.in", password: "admin123" })}>
              👤 Admin
            </button>
            <button type="button" className="demo-btn" onClick={() => setForm({ email: "agent@proptour.in", password: "agent123" })}>
              🏠 Agent
            </button>
            <button type="button" className="demo-btn" onClick={() => setForm({ email: "client@proptour.in", password: "client123" })}>
              👥 Client
            </button>
          </div>
          <p style={{ fontSize: "0.78rem", marginTop: 8, opacity: 0.7 }}>
            Make sure you ran: <code>docker exec proptour_backend node seed.js</code>
          </p>
        </div>
      </div>
    </div>
  );
}
