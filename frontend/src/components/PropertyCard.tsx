import { ArrowUpRight, BedDouble, Heart, Maximize2, Pencil, ShowerHead, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../lib/format";
import { api } from "../lib/api";
import type { Property } from "../types";

export default function PropertyCard({ property, index = 0, ownerTools = false, onRemoved }: { property: Property; index?: number; ownerTools?: boolean; onRemoved?: (id: string) => void }) {
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saved = favoriteIds.includes(property._id);

  const toggleSaved = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await toggleFavorite(property._id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update saved homes.");
    } finally {
      setBusy(false);
    }
  };

  const removeListing = async () => {
    if (!window.confirm(`Remove "${property.title}" from your listings?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteProperty(property._id);
      onRemoved?.(property._id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove this listing.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="property-card group">
      <Link to={`/properties/${property._id}`} className="relative block overflow-hidden rounded-[18px]">
        <img
          src={property.image}
          alt={`${property.bedrooms} bedroom home in ${property.locality || property.city}`}
          className="property-image"
          loading={index > 2 ? "lazy" : "eager"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(event) => { event.currentTarget.src = "/images/home-fallback.svg"; }}
        />
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-ink">
          {ownerTools && property.approvalStatus && property.approvalStatus !== "approved" ? property.approvalStatus : property.status}
        </span>
        <span className="absolute bottom-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-white text-ink transition group-hover:bg-lime">
          <ArrowUpRight size={17} />
        </span>
      </Link>
      <div className="flex items-start justify-between gap-3 pt-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-moss">{property.locality || property.city}</p>
          <Link to={`/properties/${property._id}`} className="mt-1 block font-display text-[17px] font-bold tracking-[-.04em] hover:text-moss">
            {property.title}
          </Link>
          <p className="mt-1 text-[12px] text-muted">{property.address}</p>
        </div>
        <button type="button" aria-label={saved ? "Remove saved property" : "Save property"} aria-pressed={saved} disabled={busy} onClick={() => void toggleSaved()} className={`save-button rounded-full p-2 text-muted hover:bg-[#eff3e8] hover:text-moss ${saved ? "saved" : ""}`}>
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      {ownerTools && <div className="mt-3 flex items-center justify-between border-t border-[#e9ebe5] pt-3">
        <Link to={`/properties/${property._id}/edit`} className="inline-flex items-center gap-1.5 text-[10px] font-bold text-moss"><Pencil size={13} /> Edit listing</Link>
        <button disabled={busy} onClick={() => void removeListing()} className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#a64b40]"><Trash2 size={13} /> Remove</button>
      </div>}
      {error && <p role="alert" className="mt-2 text-[10px] text-[#a64b40]">{error}</p>}
      <div className="mt-4 flex items-center justify-between border-t border-[#e9ebe5] pt-3">
        <p className="font-display text-lg font-extrabold tracking-[-.05em]">{formatPrice(property.price)}</p>
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1"><BedDouble size={14} />{property.bedrooms}</span>
          <span className="inline-flex items-center gap-1"><ShowerHead size={14} />{property.bathrooms}</span>
          <span className="inline-flex items-center gap-1"><Maximize2 size={12} />{property.area} sqft</span>
        </div>
      </div>
    </article>
  );
}
