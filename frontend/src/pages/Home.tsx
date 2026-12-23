import { ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, Building2, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import PropertyCard from "../components/PropertyCard";
import { api } from "../lib/api";
import type { Property } from "../types";

const cities = ["Bengaluru", "Mumbai", "Hyderabad", "Pune"];

export default function Home() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.properties().then(({ properties: result }) => setProperties(result)).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false));
  }, []);

  const search = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/properties${city ? `?city=${encodeURIComponent(city)}` : ""}`);
  };
  const cityCount = (cityName: string) => properties.filter((property) => property.city === cityName).length;

  return (
    <>
      <section className="hero-section">
        <div className="hero-grain" />
        <div className="mx-auto grid max-w-[1320px] items-center gap-8 px-5 pb-12 pt-9 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-[76px] lg:pt-12">
          <div className="relative z-10 py-5 lg:py-12">
            <div className="eyebrow mb-6"><span className="eyebrow-dot" /> A better way to find home</div>
            <h1 className="hero-heading max-w-[690px]">Find a place<br />to <span>belong.</span></h1>
            <p className="mt-6 max-w-[470px] text-[15px] leading-7 text-white/68">
              Not just a property. A life that fits. Discover thoughtfully chosen homes across India, with the clarity you deserve.
            </p>
            <form onSubmit={search} className="hero-search mt-9">
              <MapPin size={19} className="shrink-0 text-moss" />
              <input aria-label="Search by city or neighbourhood" value={city} onChange={(event) => setCity(event.target.value)} placeholder="City, neighbourhood, or postcode" />
              <button className="search-submit" type="submit"><Search size={17} /><span>Find homes</span></button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-white/55">
              <span className="mr-1">Popular:</span>
              {cities.map((name) => <button key={name} onClick={() => navigate(`/properties?city=${name}`)} className="rounded-full border border-white/15 px-3 py-1.5 transition hover:border-lime hover:text-lime">{name}</button>)}
            </div>
            <div className="mt-11 flex items-center gap-4 border-t border-white/12 pt-6">
              <div className="flex -space-x-2">
                {["photo-1534528741775-53994a69daeb", "photo-1500648767791-00dcc994a43e", "photo-1531123897727-8f129e1688ce"].map((id) => <img key={id} src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=80&h=80&q=80`} alt="" className="h-8 w-8 rounded-full border-2 border-[#19382d] object-cover" />)}
              </div>
              <p className="text-[11px] leading-5 text-white/60"><strong className="text-white">A growing community</strong><br />looking for a place to belong</p>
              <div className="ml-auto hidden items-center gap-1 text-[11px] text-lime sm:flex"><BadgeCheck size={15} /> Thoughtful details, upfront</div>
            </div>
          </div>
          <div className="hero-visual relative">
            <img className="hero-main-image" src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=88" alt="Warm, light-filled modern Indian home" />
            <div className="hero-image-shade" />
            <div className="hero-sticker"><span className="sticker-star">✳</span><span>GOOD<br />HOMES,<br /><b>GOOD<br />LIVES.</b></span></div>
            <div className="hero-photo-caption"><span className="caption-line" /> A new perspective on home <ArrowDownRight size={17} /></div>
            <div className="floating-card">
              <span className="floating-icon"><Sparkles size={16} /></span>
              <div><p className="text-[10px] uppercase tracking-[.13em] text-muted">The right place</p><p className="mt-0.5 text-[13px] font-bold">Feels like you.</p></div>
              <span className="ml-auto text-[11px] text-moss">01 / 04</span>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-6 px-5 py-5 sm:grid-cols-4 lg:px-10">
          {[[loading ? "—" : `${properties.length}`, "Homes to explore"], [loading ? "—" : `${new Set(properties.map((property) => property.city)).size}`, "Indian cities"], ["₹0", "Cost to browse"], ["Always", "Your place, your pace"]].map(([value, label]) => <div key={label} className="trust-item"><strong>{value}</strong><span>{label}</span></div>)}
        </div>
      </section>

      <section className="section-wrap" id="featured-homes">
        <div className="section-heading">
          <div><p className="section-kicker">Handpicked for you</p><h2 className="section-title">Homes with a little <em>more heart.</em></h2></div>
          <Link to="/properties" className="text-link">Explore all homes <ArrowUpRight size={15} /></Link>
        </div>
        {error && <div className="notice-error mb-6">{error}</div>}
        {loading ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="skeleton h-[370px] rounded-2xl" />)}</div> : (
          <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {properties.slice(0, 3).map((property, index) => <PropertyCard key={property._id} property={property} index={index} />)}
            {!properties.length && <p className="col-span-full py-8 text-sm text-muted">We’re finding new homes. Check back soon.</p>}
          </div>
        )}
      </section>

      <section className="city-section">
        <div className="section-wrap !pb-20 !pt-16">
          <div className="section-heading">
            <div><p className="section-kicker">Find your neighbourhood</p><h2 className="section-title">A city that feels <em>like you.</em></h2></div>
            <p className="max-w-[300px] text-sm leading-6 text-muted">From first apartments to forever homes, find your next chapter in the city you love.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cities.map((name, index) => <button key={name} onClick={() => navigate(`/properties?city=${name}`)} className={`city-tile city-tile-${index + 1}`}>
              <span className="city-count">{cityCount(name)} {cityCount(name) === 1 ? "home" : "homes"}</span>
              <span className="city-name">{name}</span><span className="city-explore">Explore <ArrowRight size={14} /></span>
            </button>)}
          </div>
        </div>
      </section>

      <section className="section-wrap" id="our-way">
        <div className="approach-panel">
          <div className="approach-copy">
            <p className="section-kicker !text-lime">The BuildEstate difference</p>
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-.06em] text-white sm:text-[42px]">Home hunting,<br /><em className="font-medium text-lime">without the hard bits.</em></h2>
            <p className="mt-5 max-w-[390px] text-sm leading-6 text-white/60">Good decisions start with good information. We bring the details into the open so you can focus on what matters: finding your place.</p>
            <Link to="/properties" className="button-lime mt-7">See how it feels <ArrowUpRight size={16} /></Link>
          </div>
          <div className="approach-points">
            {[
              [ShieldCheck, "The details, upfront", "Clear home information. No guesswork, no surprises."],
              [Building2, "People-first guidance", "Real people to help you navigate every next step."],
              [Sparkles, "Made for real life", "Search around what matters to you, not just a price."],
            ].map(([Icon, title, copy]) => {
              const PointIcon = Icon as typeof ShieldCheck;
              return <div key={title as string} className="approach-point"><span className="approach-point-icon"><PointIcon size={20} /></span><div><h3>{title as string}</h3><p>{copy as string}</p></div></div>;
            })}
          </div>
        </div>
      </section>

      <section className="bottom-cta">
        <div><span className="section-kicker">Your next chapter</span><h2>There’s a place for you <em>here.</em></h2></div>
        <Link to="/properties" className="button-dark">Let’s find it <ArrowUpRight size={16} /></Link>
      </section>
    </>
  );
}
