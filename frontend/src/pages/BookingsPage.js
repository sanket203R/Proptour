// src/pages/BookingsPage.js
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CheckCircle, XCircle, Clock, MapPin, Calendar, MessageSquare } from "lucide-react";
import { toast } from "react-toastify";
import api from "../utils/api";
import "./BookingsPage.css";

const STATUS_CONFIG = {
  pending:   { label: "Pending",   color: "#d97706", bg: "#fffbeb", icon: <Clock size={14} /> },
  approved:  { label: "Approved",  color: "#059669", bg: "#f0fdf4", icon: <CheckCircle size={14} /> },
  rejected:  { label: "Rejected",  color: "#dc2626", bg: "#fef2f2", icon: <XCircle size={14} /> },
  cancelled: { label: "Cancelled", color: "#6b7280", bg: "#f9fafb", icon: <XCircle size={14} /> },
};

const fmt = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function BookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [agentNotes, setAgentNotes] = useState({});

  const isAgent = user?.role === "agent" || user?.role === "admin";

  const fetchBookings = async () => {
    try {
      const endpoint = isAgent ? "/bookings/agent" : "/bookings/my";
      const res = await api.get(endpoint);
      setBookings(res.data.bookings);
    } catch { toast.error("Failed to load bookings"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleApprove = async (id) => {
    setActionLoading(id + "_approve");
    try {
      const res = await api.put(`/bookings/${id}/approve`, { agentNote: agentNotes[id] || "" });
      toast.success(res.data.message);
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || "Failed"); }
    finally { setActionLoading(null); }
  };

  const handleReject = async (id) => {
    setActionLoading(id + "_reject");
    try {
      await api.put(`/bookings/${id}/reject`, { agentNote: agentNotes[id] || "" });
      toast.success("Booking rejected");
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || "Failed"); }
    finally { setActionLoading(null); }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this booking request?")) return;
    setActionLoading(id);
    try {
      await api.put(`/bookings/${id}/cancel`);
      toast.success("Booking cancelled");
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || "Failed"); }
    finally { setActionLoading(null); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>{isAgent ? "Booking Requests" : "My Bookings"}</h1>
          <p>{bookings.length} {bookings.length === 1 ? "request" : "requests"} total</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
        {bookings.length === 0 ? (
          <div className="bookings-empty">
            <Clock size={56} />
            <h3>{isAgent ? "No booking requests yet" : "No bookings yet"}</h3>
            <p>{isAgent ? "When clients request your properties, they'll appear here." : "Browse properties and click 'Request to Book' to get started."}</p>
            {!isAgent && <Link to="/properties" className="btn btn-primary">Browse Properties</Link>}
          </div>
        ) : (
          <div className="bookings-list">
            {bookings.map((booking) => {
              const sc = STATUS_CONFIG[booking.status];
              const primaryImg = booking.property?.media?.find(m => m.isPrimary) || booking.property?.media?.[0];

              return (
                <div key={booking._id} className="booking-card">
                  {/* Property image */}
                  <div className="booking-img">
                    {primaryImg ? (
                      <img src={primaryImg.cloudfrontUrl} alt={booking.property?.title} />
                    ) : (
                      <div className="booking-img-placeholder">🏠</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="booking-info">
                    <div className="booking-top">
                      <div>
                        <h3>
                          <Link to={`/properties/${booking.property?._id}`}>
                            {booking.property?.title}
                          </Link>
                        </h3>
                        <p className="booking-location">
                          <MapPin size={13} />
                          {booking.property?.address?.city}, {booking.property?.address?.state}
                        </p>
                      </div>
                      <div className="booking-status-badge" style={{ background: sc.bg, color: sc.color }}>
                        {sc.icon} {sc.label}
                      </div>
                    </div>

                    <div className="booking-meta">
                      <span className="booking-type-tag">{booking.bookingType === "rent" ? "🏠 Rent" : "🛒 Buy"}</span>
                      <span>{fmt(booking.property?.price)}{booking.property?.priceType !== "sale" ? "/mo" : ""}</span>
                      {booking.visitDate && (
                        <span><Calendar size={13} /> Visit: {new Date(booking.visitDate).toLocaleDateString("en-IN")}</span>
                      )}
                      <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                        Requested {new Date(booking.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>

                    {/* Show who made request (for agents) */}
                    {isAgent && booking.client && (
                      <div className="booking-client">
                        <strong>From:</strong> {booking.client.name} &nbsp;•&nbsp; {booking.client.email}
                        {booking.client.phone && <> &nbsp;•&nbsp; {booking.client.phone}</>}
                      </div>
                    )}

                    {/* Client message */}
                    {booking.message && (
                      <div className="booking-message">
                        <MessageSquare size={13} /> "{booking.message}"
                      </div>
                    )}

                    {/* Agent note (on approval/rejection) */}
                    {booking.agentNote && (
                      <div className="booking-agent-note">
                        <strong>Agent note:</strong> {booking.agentNote}
                      </div>
                    )}

                    {/* Agent actions */}
                    {isAgent && booking.status === "pending" && (
                      <div className="booking-actions">
                        <input
                          className="form-control"
                          style={{ flex: 1, fontSize: "0.85rem", padding: "8px 12px" }}
                          placeholder="Optional note to client…"
                          value={agentNotes[booking._id] || ""}
                          onChange={(e) => setAgentNotes(p => ({ ...p, [booking._id]: e.target.value }))}
                        />
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleApprove(booking._id)}
                          disabled={actionLoading === booking._id + "_approve"}
                        >
                          <CheckCircle size={15} /> {actionLoading === booking._id + "_approve" ? "…" : "Approve"}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleReject(booking._id)}
                          disabled={actionLoading === booking._id + "_reject"}
                        >
                          <XCircle size={15} /> {actionLoading === booking._id + "_reject" ? "…" : "Reject"}
                        </button>
                      </div>
                    )}

                    {/* Client cancel */}
                    {!isAgent && booking.status === "pending" && (
                      <div className="booking-actions">
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancel(booking._id)}
                          disabled={actionLoading === booking._id}
                        >
                          <XCircle size={15} /> Cancel Request
                        </button>
                      </div>
                    )}

                    {/* Approved message for client */}
                    {!isAgent && booking.status === "approved" && (
                      <div className="booking-approved-msg">
                        🎉 Your request was approved! The agent will contact you soon.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
