// src/components/documents/DocumentVault.js
// ─────────────────────────────────────────────────────────────────────────────
//  Secure Document Vault — shows private docs and generates Pre-signed URLs
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from "react";
import { Shield, FileText, Clock, Download, Upload, Lock, AlertTriangle, CheckCircle } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import "./DocumentVault.css";

const DOC_TYPE_LABELS = {
  lease_agreement: "Lease Agreement",
  sale_deed: "Sale Deed",
  noc: "NOC",
  property_tax: "Property Tax",
  insurance: "Insurance",
  other: "Other",
};

export default function DocumentVault({ propertyId }) {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [presignedData, setPresignedData] = useState({}); // { docId: { url, expiresAt } }
  const [uploading, setUploading] = useState(false);
  const [activeTimers, setActiveTimers] = useState({});   // countdown display

  const isAgentOrAdmin = user?.role === "admin" || user?.role === "agent";

  const fetchDocs = useCallback(async () => {
    try {
      const res = await api.get(`/properties/${propertyId}/documents`);
      setDocuments(res.data.documents);
    } catch {
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [propertyId]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  // Live countdown for pre-signed URL expiry
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTimers((prev) => {
        const updated = { ...prev };
        Object.keys(presignedData).forEach((id) => {
          const secondsLeft = Math.max(
            0,
            Math.floor((new Date(presignedData[id].expiresAt) - Date.now()) / 1000)
          );
          updated[id] = secondsLeft;
          if (secondsLeft === 0) {
            // URL expired — remove it
            setPresignedData((p) => { const n = { ...p }; delete n[id]; return n; });
          }
        });
        return updated;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [presignedData]);

  // ── Generate Pre-signed URL ────────────────────────────────────────────────
  const handleGetPresignedUrl = async (docId) => {
    try {
      const res = await api.get(`/properties/${propertyId}/documents/${docId}/presigned-url`);
      setPresignedData((prev) => ({
        ...prev,
        [docId]: { url: res.data.presignedUrl, expiresAt: res.data.expiresAt },
      }));
      toast.success(`🔐 Secure link generated! Expires in ${res.data.expiresInSeconds}s`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Access denied");
    }
  };

  // ── Upload document ────────────────────────────────────────────────────────
  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    setUploading(true);
    try {
      await api.post(`/properties/${propertyId}/documents`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Document uploaded to private S3 vault ✓");
      e.target.reset();
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div className="doc-vault">
      {/* Header */}
      <div className="vault-header">
        <div className="vault-title">
          <Shield size={28} />
          <div>
            <h2>Secure Document Vault</h2>
            <p>Private documents stored in AWS S3 (private bucket). Access granted via time-expiring Pre-signed URLs only.</p>
          </div>
        </div>
        <div className="vault-badges">
          <span className="vault-badge"><Lock size={12} /> S3 Private Bucket</span>
          <span className="vault-badge"><Clock size={12} /> 15-min URLs</span>
          <span className="vault-badge"><Shield size={12} /> IAM Secured</span>
        </div>
      </div>

      {/* Upload form (agent/admin only) */}
      {isAgentOrAdmin && (
        <div className="vault-upload">
          <h3><Upload size={18} /> Upload Legal Document</h3>
          <form onSubmit={handleUpload} encType="multipart/form-data">
            <div className="upload-grid">
              <div className="form-group">
                <label className="form-label">Document Title *</label>
                <input name="title" required className="form-control" placeholder="e.g. Lease Agreement - Unit 4B" />
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select name="docType" required className="form-control">
                  {Object.entries(DOC_TYPE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File (PDF / DOC) *</label>
                <input name="document" type="file" required accept=".pdf,.doc,.docx" className="form-control" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input name="description" className="form-control" placeholder="Optional notes" />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? "Uploading to S3…" : <><Upload size={16} /> Upload to Private Vault</>}
            </button>
          </form>
        </div>
      )}

      {/* Documents list */}
      {documents.length === 0 ? (
        <div className="vault-empty">
          <Lock size={48} />
          <p>No documents in vault</p>
        </div>
      ) : (
        <div className="doc-list">
          {documents.map((doc) => {
            const urlData = presignedData[doc._id];
            const timeLeft = activeTimers[doc._id];

            return (
              <div key={doc._id} className={`doc-item ${urlData ? "unlocked" : ""}`}>
                <div className="doc-info">
                  <FileText size={22} className="doc-icon" />
                  <div>
                    <h4>{doc.title}</h4>
                    <p className="doc-meta">
                      {DOC_TYPE_LABELS[doc.docType]} &nbsp;•&nbsp;
                      {doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : "—"} &nbsp;•&nbsp;
                      Uploaded by {doc.uploadedBy?.name}
                    </p>
                    {doc.description && <p className="doc-desc">{doc.description}</p>}
                  </div>
                </div>

                <div className="doc-actions">
                  {!urlData ? (
                    <button className="btn btn-primary btn-sm" onClick={() => handleGetPresignedUrl(doc._id)}>
                      <Shield size={14} /> Request Secure Access
                    </button>
                  ) : (
                    <div className="presigned-info">
                      <div className="presigned-status">
                        <CheckCircle size={16} className="icon-success" />
                        <span>Secure link active</span>
                      </div>
                      <div className="presigned-timer">
                        <Clock size={14} />
                        <span className={timeLeft < 60 ? "expiring" : ""}>
                          Expires in {Math.floor(timeLeft / 60)}m {timeLeft % 60}s
                        </span>
                      </div>
                      <a
                        href={urlData.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-accent btn-sm"
                      >
                        <Download size={14} /> Open Document
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cloud concept explainer */}
      <div className="cloud-explainer">
        <AlertTriangle size={16} />
        <p>
          <strong>Cloud Security Note:</strong> Documents are stored in an AWS S3 private bucket with all public access blocked.
          When you click "Request Secure Access", the server uses your <strong>IAM credentials</strong> to generate a
          cryptographically signed, time-expiring URL (valid for 15 minutes). This URL grants temporary read access
          without exposing your AWS credentials or making the file permanently public.
        </p>
      </div>
    </div>
  );
}
