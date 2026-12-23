import { ArrowLeft, ArrowUpRight, BedDouble, Check, ChevronLeft, ChevronRight, FileText, Heart, MapPin, Maximize2, ShowerHead } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { formatPrice, formatPriceFull } from "../lib/format";
import type { Property } from "../types";

export default function PropertyDetails() {
  const { id = "" } = useParams();
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState(0);
  const [inquiryType, setInquiryType] = useState<"viewing" | "contact" | null>(null);
  const [inquiryName, setInquiryName] = useState("");
  const [inquiryEmail, setInquiryEmail] = useState("");
  const [inquiryPhone, setInquiryPhone] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquiryError, setInquiryError] = useState("");
  const [inquiryLoading, setInquiryLoading] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");
  const saved = favoriteIds.includes(id);

  useEffect(() => {
    setLoading(true);
    setProperty(null);
    setError("");
    setPhoto(0);
    api.property(id).then(({ property: result }) => setProperty(result)).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user) return;
    setInquiryName((current) => current || user.name);
    setInquiryEmail((current) => current || user.email);
  }, [user]);

  useEffect(() => {
    if (!property) return;
    document.title = `${property.title} — ${property.locality || property.city} | BuildEstate`;
    const description = property.description.slice(0, 155) || `Explore this ${property.propertyType.toLowerCase()} in ${property.city} on BuildEstate.`;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = description;
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (ogTitle) ogTitle.content = document.title;
    const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (ogDescription) ogDescription.content = description;
  }, [property]);

  if (loading) return <main className="page-shell mx-auto min-h-[65vh] max-w-[1320px] px-5 py-12 lg:px-10"><div className="skeleton h-[500px] rounded-3xl" /></main>;
  if (!property) return <main className="page-shell min-h-[60vh] px-5 py-20 text-center"><div className="empty-state"><h2>We couldn’t find this home.</h2><p>{error || "It may have been moved or is no longer available."}</p><Link to="/properties" className="button-dark mt-5">Back to homes</Link></div></main>;
  const photos = property.images?.length ? property.images : [property.image];
  const previous = () => setPhoto((photo + photos.length - 1) % photos.length);
  const next = () => setPhoto((photo + 1) % photos.length);
  const sendInquiry = async (event: FormEvent) => {
    event.preventDefault();
    if (!inquiryType) return;
    setInquiryLoading(true);
    setInquiryError("");
    try {
      await api.createInquiry({
        propertyId: property._id,
        type: inquiryType,
        name: inquiryName,
        email: inquiryEmail,
        phone: inquiryPhone,
        message: inquiryMessage
      });
      setInquirySent(true);
    } catch (reason) {
      setInquiryError(reason instanceof Error ? reason.message : "Your request could not be sent. Please try again.");
    } finally {
      setInquiryLoading(false);
    }
  };
  const toggleSaved = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setFavoriteError("");
    try {
      await toggleFavorite(property._id);
    } catch (reason) {
      setFavoriteError(reason instanceof Error ? reason.message : "Could not update saved homes.");
    }
  };

  return <main className="page-shell">
    <div className="mx-auto max-w-[1320px] px-5 pt-5 lg:px-10">
      <Link to="/properties" className="back-link"><ArrowLeft size={15} /> All homes</Link>
      <div className="detail-gallery mt-5" role="region" aria-label="Property photo gallery" tabIndex={0} onKeyDown={(event) => {
        if (event.key === "ArrowLeft") previous();
        if (event.key === "ArrowRight") next();
      }}>
        <img src={photos[photo]} alt={property.title} className="detail-main-photo" decoding="async" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.src = "/images/home-fallback.svg"; }} />
        {photos.length > 1 && <><button className="gallery-arrow gallery-previous" onClick={previous} aria-label="Previous photo"><ChevronLeft size={21} /></button><button className="gallery-arrow gallery-next" onClick={next} aria-label="Next photo"><ChevronRight size={21} /></button><span className="gallery-count">{photo + 1} / {photos.length}</span></>}
        <div className="gallery-label"><span className="eyebrow-dot" /> {property.status}</div>
        <button className={`gallery-save ${saved ? "saved" : ""}`} onClick={() => void toggleSaved()} aria-label={saved ? "Remove saved property" : "Save property"} aria-pressed={saved}><Heart size={17} fill={saved ? "currentColor" : "none"} /></button>
      </div>
      <div className="grid gap-10 py-8 lg:grid-cols-[1fr_340px] lg:gap-16">
        <article>
          <p className="section-kicker">{property.locality} · {property.city}</p>
          <h1 className="detail-title">{property.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin size={15} />{property.address}</p>
          <div className="detail-specs mt-6">
            <span><BedDouble size={17} />{property.bedrooms} bedrooms</span><span><ShowerHead size={18} />{property.bathrooms} bathrooms</span><span><Maximize2 size={15} />{property.area.toLocaleString("en-IN")} sq ft</span>
          </div>
          <div className="detail-section"><h2>Space to make your own</h2><p>{property.description}</p></div>
          <div className="detail-section"><h2>A few thoughtful extras</h2><div className="amenity-grid">{property.amenities?.map((amenity) => <span key={amenity}><Check size={16} />{amenity}</span>)}</div></div>
          <div className="verified-note"><FileText size={20} /><div><strong>Everything in one place</strong><p>Price, area, amenities and location—so you can make a more informed first look.</p></div></div>
          {property.approvalStatus && property.approvalStatus !== "approved" && <div className="notice-info mt-5">This listing is {property.approvalStatus}. It is only visible to the listing owner and admin team while under review.</div>}
        </article>
        <aside className="contact-card">
          <p className="section-kicker">A place worth seeing</p><p className="detail-price">{formatPrice(property.price)}</p><p className="text-xs text-muted">{formatPriceFull(property.price)} · {property.status.toLowerCase()}</p>
          <div className="contact-divider" />
          {property.approvalStatus && property.approvalStatus !== "approved" ? <div className="notice-info">This listing is {property.approvalStatus}. Contact and viewing requests open after approval.</div> : inquirySent ? <div className="request-success"><span><Check size={19} /></span><h3>Message received.</h3><p>Your request is saved. The BuildEstate team will follow up using the contact details you provided.</p></div> : <>
            <h3 className="font-display text-[15px] font-bold">Make this home a little more real.</h3>
            <p className="mt-1 text-xs leading-5 text-muted">Send a question or ask to arrange a visit.</p>
            {!inquiryType ? <div className="mt-5 grid gap-2">
              <button onClick={() => setInquiryType("viewing")} className="button-dark w-full justify-center">Request a viewing <ArrowUpRight size={15} /></button>
              <button onClick={() => setInquiryType("contact")} className="button-light w-full justify-center">Ask about this home</button>
            </div> : <form className="inquiry-form mt-4" onSubmit={sendInquiry}>
              <label>Your name<input autoComplete="name" required minLength={2} maxLength={100} value={inquiryName} onChange={(event) => setInquiryName(event.target.value)} /></label>
              <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={inquiryEmail} onChange={(event) => setInquiryEmail(event.target.value)} /></label>
              <label>Indian mobile number<input type="tel" autoComplete="tel" required pattern="(\+91[\s-]?)?[6-9][0-9]{9}" placeholder="9876543210" value={inquiryPhone} onChange={(event) => setInquiryPhone(event.target.value)} /></label>
              <label>Message <span className="optional">(optional)</span><textarea rows={3} maxLength={2000} value={inquiryMessage} onChange={(event) => setInquiryMessage(event.target.value)} placeholder="Anything you’d like us to know?" /></label>
              {inquiryError && <p className="notice-error" role="alert">{inquiryError}</p>}
              <button disabled={inquiryLoading} className="button-dark w-full justify-center">{inquiryLoading ? "Sending…" : inquiryType === "viewing" ? "Send viewing request" : "Send question"} <ArrowUpRight size={15} /></button>
              <button type="button" onClick={() => { setInquiryType(null); setInquiryError(""); }} className="text-center text-[10px] font-semibold text-muted">Choose another option</button>
            </form>}
          </>}
          {favoriteError && <p role="alert" className="mt-3 text-center text-[10px] text-[#a64b40]">{favoriteError}</p>}
          <p className="mt-4 text-center text-[10px] text-muted">Your details are used only to follow up on this request.</p>
        </aside>
      </div>
    </div>
  </main>;
}
