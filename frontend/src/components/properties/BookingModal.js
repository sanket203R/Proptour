// src/components/properties/BookingModal.js
import React, { useState } from "react";
import { X, Home, ShoppingBag, Calendar, MessageSquare } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../utils/api";
import "./BookingModal.css";

export default function BookingModal({ property, onClose, onSuccess }) {
  const [form, setForm] = useState({ bookingType: "rent", message: "", visitDate: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/bookings", {
        propertyId: property._id,
        bookingType: form.bookingType,
        message: form.message,
        visitDate: form.visitDate || undefined,
      });
      toast.success("Booking request sent! The agent will review it shortly.");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  const fmt = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2>Request Property</h2>
            <p>{property.title}</p>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Booking type */}
          <div className="form-group">
            <label className="form-label">I want to</label>
            <div className="booking-type-selector">
              <label className={`booking-type-option ${form.bookingType === "rent" ? "selected" : ""}`}>
                <input type="radio" name="bookingType" value="rent"
                  checked={form.bookingType === "rent"}
                  onChange={(e) => setForm({ ...form, bookingType: e.target.value })} hidden />
                <Home size={20} />
                <strong>Rent</strong>
                <span>{fmt(property.price)}/mo</span>
              </label>
              <label className={`booking-type-option ${form.bookingType === "buy" ? "selected" : ""}`}>
                <input type="radio" name="bookingType" value="buy"
                  checked={form.bookingType === "buy"}
                  onChange={(e) => setForm({ ...form, bookingType: e.target.value })} hidden />
                <ShoppingBag size={20} />
                <strong>Buy</strong>
                <span>{fmt(property.price)}</span>
              </label>
            </div>
          </div>

          {/* Visit date */}
          <div className="form-group">
            <label className="form-label"><Calendar size={14} style={{ verticalAlign: "middle", marginRight: 5 }} />Preferred Visit Date (optional)</label>
            <input
              type="date"
              className="form-control"
              value={form.visitDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setForm({ ...form, visitDate: e.target.value })}
            />
          </div>

          {/* Message */}
          <div className="form-group">
            <label className="form-label"><MessageSquare size={14} style={{ verticalAlign: "middle", marginRight: 5 }} />Message to Agent (optional)</label>
            <textarea
              className="form-control"
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="e.g. I'm interested in this property and would like to schedule a visit..."
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Sending…" : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
