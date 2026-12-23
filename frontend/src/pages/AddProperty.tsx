import { ArrowLeft, ArrowUpRight, ImagePlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Property } from "../types";

const sampleImage = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85";

export default function AddProperty() {
  const { id } = useParams();
  const { user } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(Boolean(id));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    api.property(id).then(({ property: result }) => setProperty(result)).catch((reason: Error) => setError(reason.message)).finally(() => setLoadingInitial(false));
  }, [id]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const raw = Object.fromEntries(formData.entries());
    const image = String(raw.image || property?.image || sampleImage);
    const images = String(raw.images || "").split(",").map((value) => value.trim()).filter(Boolean);
    const data = {
      title: String(raw.title),
      address: String(raw.address),
      city: String(raw.city),
      locality: String(raw.locality || ""),
      price: Number(raw.price),
      bedrooms: Number(raw.bedrooms),
      bathrooms: Number(raw.bathrooms),
      area: Number(raw.area),
      propertyType: String(raw.propertyType),
      status: String(raw.status),
      description: String(raw.description),
      image,
      images: images.length ? images : [image],
      amenities: String(raw.amenities || "").split(",").map((value) => value.trim()).filter(Boolean)
    };
    try {
      const saved = id
        ? await api.updateProperty(id, data, user?.role === "admin")
        : await api.addProperty(data);
      navigate(`/properties/${saved.property._id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn't create your listing. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loadingInitial) return <main className="page-shell min-h-[75vh] px-5 py-12"><div className="skeleton mx-auto h-[550px] max-w-[900px] rounded-2xl" /></main>;
  if (id && !property) return <main className="page-shell min-h-[60vh] px-5 py-16"><div className="mx-auto max-w-xl"><div className="notice-error">{error || "That property could not be found."}</div><Link to="/dashboard" className="button-dark mt-5">Back to dashboard</Link></div></main>;
  const initialImages = property?.images?.length ? property.images.join(", ") : property?.image || "";

  return <main className="page-shell min-h-[75vh]">
    <div className="mx-auto max-w-[900px] px-5 py-9 lg:px-10">
      <Link to="/dashboard" className="back-link"><ArrowLeft size={15} /> Your dashboard</Link>
      <div className="mt-6"><p className="section-kicker">{id ? "Manage your listing" : "Share a place you love"}</p><h1 className="page-heading">{id ? <>Make a few <em>updates.</em></> : <>Let’s put your home <em>out there.</em></>}</h1><p className="mt-2 text-sm text-muted">The details help the right people find the right place.</p></div>
      <form className="property-form mt-8" onSubmit={submit}>
        {error && <div className="notice-error form-span">{error}</div>}
        <label className="form-span">Give your home a title<input name="title" required minLength={4} maxLength={120} defaultValue={property?.title || ""} placeholder="e.g. A light-filled home in Indiranagar" /></label>
        <label>City<input name="city" required defaultValue={property?.city || ""} placeholder="Bengaluru" /></label>
        <label>Neighbourhood<input name="locality" defaultValue={property?.locality || ""} placeholder="Indiranagar" /></label>
        <label className="form-span">Full address<input name="address" required defaultValue={property?.address || ""} placeholder="Street, neighbourhood, city" /></label>
        <label>Asking price (₹)<input type="number" name="price" required min="1" defaultValue={property?.price || ""} placeholder="28500000" /></label>
        <label>Property type<select name="propertyType" defaultValue={property?.propertyType || "Apartment"}><option>Apartment</option><option>Villa</option><option>Independent house</option><option>Plot</option></select></label>
        <label>Bedrooms<input type="number" name="bedrooms" required min="0" defaultValue={property?.bedrooms ?? 2} /></label>
        <label>Bathrooms<input type="number" name="bathrooms" required min="0" defaultValue={property?.bathrooms ?? 2} /></label>
        <label>Area (sq ft)<input type="number" name="area" required min="1" defaultValue={property?.area || ""} placeholder="1450" /></label>
        <label>Listing for<select name="status" defaultValue={property?.status || "For sale"}><option>For sale</option><option>For rent</option></select></label>
        <label className="form-span">Primary photo URL<div className="input-with-icon"><ImagePlus size={16} /><input type="url" name="image" defaultValue={property?.image || ""} placeholder="Paste an HTTPS image URL (or we’ll choose one)" /></div></label>
        <label className="form-span">Gallery photo URLs <span className="optional">(comma-separated HTTPS URLs, up to 12)</span><input name="images" defaultValue={initialImages} placeholder="https://…, https://…" /></label>
        <label className="form-span">Tell us about the home<textarea name="description" rows={4} defaultValue={property?.description || ""} placeholder="What makes this place special?" /></label>
        <label className="form-span">Amenities <span className="optional">(separate with commas)</span><input name="amenities" defaultValue={property?.amenities?.join(", ") || ""} placeholder="Balcony, covered parking, clubhouse" /></label>
        <div className="form-span form-foot"><p>{id ? "Saving changes sends this listing back for review." : "New listings appear after an admin approves them."}</p><button disabled={loading} className="button-dark">{loading ? "Saving…" : id ? "Save changes" : "Submit for review"} <ArrowUpRight size={16} /></button></div>
      </form>
    </div>
  </main>;
}
