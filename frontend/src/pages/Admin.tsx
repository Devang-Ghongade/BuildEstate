import { ArrowUpRight, Building2, CalendarDays, Check, Edit3, MapPin, Trash2, TrendingUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { formatPrice } from "../lib/format";
import type { Inquiry, Property } from "../types";

interface Summary {
  totalListings: number;
  forSale: number;
  cities: number;
  newThisMonth: number;
}

export default function Admin() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyTotal, setPropertyTotal] = useState(0);
  const [propertyPage, setPropertyPage] = useState(1);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = () => Promise.all([api.adminSummary(), api.adminProperties(propertyPage), api.inquiries()])
    .then(([stats, listings, inquiryResult]) => { setSummary(stats.summary); setProperties(listings.properties); setPropertyTotal(listings.total); setInquiries(inquiryResult.inquiries); })
    .catch((reason: Error) => setError(reason.message))
    .finally(() => setLoading(false));

  useEffect(() => {
    setLoading(true);
    void loadData();
  }, [propertyPage]);

  const removeProperty = async (property: Property) => {
    if (!window.confirm(`Remove "${property.title}" from the marketplace?`)) return;
    setError("");
    try {
      await api.deleteAdminProperty(property._id);
      if (properties.length === 1 && propertyPage > 1) setPropertyPage((page) => page - 1);
      else await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The property could not be removed.");
    }
  };

  const updateApproval = async (property: Property, status: NonNullable<Property["approvalStatus"]>) => {
    setError("");
    try {
      await api.setApproval(property._id, status);
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The approval status could not be updated.");
    }
  };

  const updateInquiry = async (inquiry: Inquiry, status: Inquiry["status"]) => {
    setError("");
    try {
      await api.updateInquiry(inquiry._id, status);
      await loadData();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The inquiry status could not be updated.");
    }
  };

  if (loading) return <main className="page-shell min-h-[70vh] px-5 py-12"><div className="skeleton mx-auto h-[450px] max-w-5xl rounded-3xl" /></main>;
  if (error) return <main className="page-shell min-h-[70vh] px-5 py-16"><div className="mx-auto max-w-xl"><div className="notice-error">{error}</div><p className="mt-3 text-sm text-muted">Sign in with an admin account to manage BuildEstate.</p><Link to="/login" className="button-dark mt-5">Sign in as admin <ArrowUpRight size={15} /></Link></div></main>;

  const stats = [
    [Building2, summary?.totalListings, "Total properties"],
    [TrendingUp, summary?.forSale, "Currently for sale"],
    [MapPin, summary?.cities, "Cities covered"],
    [CalendarDays, summary?.newThisMonth, "New this month"]
  ] as const;

  return <main className="page-shell min-h-[75vh]">
    <div className="admin-top"><div className="mx-auto max-w-[1320px] px-5 py-9 lg:px-10"><p className="section-kicker">BuildEstate operations</p><h1 className="page-heading">A clear view of <em>what’s growing.</em></h1><p className="mt-2 text-sm text-muted">Manage the homes and places shaping the BuildEstate community.</p></div></div>
    <section className="mx-auto max-w-[1320px] px-5 py-8 lg:px-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([Icon, value, label]) => {
        const StatIcon = Icon;
        return <div key={label} className="dashboard-stat"><span className="dashboard-stat-icon"><StatIcon size={18} /></span><div><strong>{value ?? 0}</strong><span>{label}</span></div></div>;
      })}</div>
      <div className="mt-10 flex items-end justify-between"><div><p className="section-kicker">The marketplace</p><h2 className="font-display text-2xl font-extrabold tracking-[-.05em]">All property listings</h2></div><Link to="/properties" className="text-link">View marketplace <ArrowUpRight size={14} /></Link></div>
      {error && <div className="notice-error mb-4" role="alert">{error}</div>}
      <div className="admin-table-wrap mt-5"><table className="admin-table"><thead><tr><th>Property</th><th>Location</th><th>Type</th><th>Asking price</th><th>Review</th><th>Manage</th></tr></thead><tbody>
        {!properties.length && <tr><td colSpan={6} className="py-8 text-center text-muted">No listings match this page.</td></tr>}
        {properties.map((property) => <tr key={property._id}>
          <td><Link to={`/properties/${property._id}`} className="admin-property-cell"><img src={property.image} alt="" /><span>{property.title}</span></Link></td>
          <td>{property.locality || property.city}, {property.city}</td><td>{property.propertyType}</td><td className="font-semibold">{formatPrice(property.price)}</td>
          <td><span className={`status-pill ${property.approvalStatus === "rejected" ? "status-rejected" : property.approvalStatus === "pending" ? "status-pending" : ""}`}>{property.approvalStatus || "existing"}</span></td>
          <td><div className="admin-actions">
            <Link to={`/properties/${property._id}/edit`} className="admin-icon-action" aria-label={`Edit ${property.title}`} title="Edit"><Edit3 size={14} /></Link>
            {property.approvalStatus !== "approved" && <button className="admin-icon-action admin-approve" aria-label={`Approve ${property.title}`} title="Approve" onClick={() => void updateApproval(property, "approved")}><Check size={14} /></button>}
            {property.approvalStatus !== "rejected" && <button className="admin-icon-action admin-reject" aria-label={`Reject ${property.title}`} title="Reject" onClick={() => void updateApproval(property, "rejected")}><X size={14} /></button>}
            <button className="admin-icon-action admin-delete" aria-label={`Remove ${property.title}`} title="Remove listing" onClick={() => void removeProperty(property)}><Trash2 size={14} /></button>
          </div></td>
        </tr>)}
      </tbody></table></div>
      {propertyTotal > 24 && <div className="admin-pagination"><span>Page {propertyPage} · {propertyTotal} listings</span><div><button disabled={propertyPage === 1} className="button-light" onClick={() => setPropertyPage((page) => page - 1)}>Previous</button><button disabled={propertyPage * 24 >= propertyTotal} className="button-light" onClick={() => setPropertyPage((page) => page + 1)}>Next</button></div></div>}

      <div className="mt-12 flex items-end justify-between"><div><p className="section-kicker">Home-seeker messages</p><h2 className="font-display text-2xl font-extrabold tracking-[-.05em]">Inquiries & viewing requests</h2></div><span className="status-pill">{inquiries.length} received</span></div>
      {inquiries.length ? <div className="admin-table-wrap mt-5"><table className="admin-table"><thead><tr><th>Contact</th><th>Property</th><th>Request</th><th>Message</th><th>Status</th></tr></thead><tbody>
        {inquiries.map((inquiry) => <tr key={inquiry._id}>
          <td><strong className="block text-ink">{inquiry.name}</strong><a href={`mailto:${encodeURIComponent(inquiry.email)}`} className="text-moss">{inquiry.email}</a><span className="mt-1 block">{inquiry.phone}</span></td>
          <td><Link to={`/properties/${inquiry.propertyId}`} className="text-moss">View home <ArrowUpRight size={12} className="inline" /></Link></td>
          <td className="capitalize">{inquiry.type}</td><td className="max-w-[260px] whitespace-normal">{inquiry.message || "—"}</td>
          <td><select aria-label={`Inquiry status for ${inquiry.name}`} className="admin-status-select" value={inquiry.status} onChange={(event) => void updateInquiry(inquiry, event.target.value as Inquiry["status"])}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></td>
        </tr>)}
      </tbody></table></div> : <div className="saved-empty mt-5"><p>No inquiries yet. New requests will appear here.</p></div>}
    </section>
  </main>;
}
