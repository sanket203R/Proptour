// src/pages/Properties.js
import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import PropertyCard from "../components/properties/PropertyCard";
import api from "../utils/api";
import "./Properties.css";

const TYPES = ["apartment", "villa", "office", "plot", "warehouse", "penthouse"];
const STATUSES = ["available", "rented", "sold"];

export default function Properties() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, currentPage: 1 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    city: searchParams.get("city") || "",
    type: "", status: "available",
    minPrice: "", maxPrice: "", bedrooms: "",
    search: "",
  });

  const fetchProperties = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await api.get("/properties", { params });
      setProperties(res.data.properties);
      setPagination({ total: res.data.total, pages: res.data.pages, currentPage: res.data.currentPage });
    } catch { setProperties([]); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchProperties(1); }, [fetchProperties]);

  const clearFilters = () => setFilters({ city: "", type: "", status: "available", minPrice: "", maxPrice: "", bedrooms: "", search: "" });

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Browse Properties</h1>
          <p>{pagination.total} properties found</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {/* Search + filter toggle */}
        <div className="prop-toolbar">
          <div className="prop-search">
            <Search size={18} />
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search properties…"
              className="form-control"
            />
          </div>
          <button className="btn btn-outline" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal size={16} /> Filters
            {showFilters && <X size={14} />}
          </button>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="filter-panel">
            <div className="filter-grid">
              <div className="form-group">
                <label className="form-label">City</label>
                <input value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} className="form-control" placeholder="e.g. Mumbai" />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="form-control">
                  <option value="">All Types</option>
                  {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="form-control">
                  <option value="">All</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Min Price (₹)</label>
                <input type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} className="form-control" placeholder="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Max Price (₹)</label>
                <input type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} className="form-control" placeholder="No limit" />
              </div>
              <div className="form-group">
                <label className="form-label">Min Bedrooms</label>
                <select value={filters.bedrooms} onChange={(e) => setFilters({ ...filters, bedrooms: e.target.value })} className="form-control">
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={clearFilters}><X size={14} /> Clear Filters</button>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="spinner" />
        ) : properties.length === 0 ? (
          <div className="empty-state">
            <Search size={56} />
            <h3>No properties found</h3>
            <p>Try adjusting your filters</p>
            <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
          </div>
        ) : (
          <>
            <div className="properties-grid">
              {properties.map((p) => <PropertyCard key={p._id} property={p} />)}
            </div>
            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`page-btn ${p === pagination.currentPage ? "active" : ""}`}
                    onClick={() => fetchProperties(p)}
                  >{p}</button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
