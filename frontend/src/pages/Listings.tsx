import { ArrowUpDown, Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PropertyCard from "../components/PropertyCard";
import { api } from "../lib/api";
import type { Property } from "../types";

export default function Listings() {
  const [params, setParams] = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [mobileFilters, setMobileFilters] = useState(false);
  const city = params.get("city") || "";
  const search = params.get("search") || "";
  const [query, setQuery] = useState(search);

  useEffect(() => {
    setQuery(search);
    const page = Number(params.get("page")) || 1;
    if (page === 1) setLoading(true);
    else setLoadingMore(true);
    setError("");
    api.properties(params)
      .then(({ properties: result, total: count }) => {
        setTotal(count);
        setProperties((current) => page === 1 ? result : [...current, ...result]);
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => { setLoading(false); setLoadingMore(false); });
  }, [params, search]);

  const changeFilter = (key: string, value: string) => {
    const updated = new URLSearchParams(params);
    if (value) updated.set(key, value);
    else updated.delete(key);
    if (key !== "page") updated.set("page", "1");
    setParams(updated);
  };

  const filters = <div className="filter-stack">
    <label className="filter-label">City or neighbourhood
      <div className="filter-input"><Search size={15} /><input value={city} onChange={(event) => changeFilter("city", event.target.value)} placeholder="Try Bengaluru" /></div>
    </label>
    <label className="filter-label">Property type
      <select value={params.get("type") || ""} onChange={(event) => changeFilter("type", event.target.value)}><option value="">All property types</option><option>Apartment</option><option>Villa</option><option>Independent house</option><option>Plot</option></select>
    </label>
    <label className="filter-label">Bedrooms
      <select value={params.get("bedrooms") || ""} onChange={(event) => changeFilter("bedrooms", event.target.value)}><option value="">Any number</option><option value="1">1+ bedroom</option><option value="2">2+ bedrooms</option><option value="3">3+ bedrooms</option><option value="4">4+ bedrooms</option></select>
    </label>
    <label className="filter-label">Minimum budget
      <select value={params.get("minPrice") || ""} onChange={(event) => changeFilter("minPrice", event.target.value)}><option value="">No minimum</option><option value="5000000">₹50 L and above</option><option value="10000000">₹1 Cr and above</option><option value="20000000">₹2 Cr and above</option></select>
    </label>
    <label className="filter-label">Maximum budget
      <select value={params.get("maxPrice") || ""} onChange={(event) => changeFilter("maxPrice", event.target.value)}><option value="">No maximum</option><option value="10000000">Up to ₹1 Cr</option><option value="20000000">Up to ₹2 Cr</option><option value="30000000">Up to ₹3 Cr</option><option value="50000000">Up to ₹5 Cr</option></select>
    </label>
    <button className="clear-filters" onClick={() => setParams({})}>Clear all filters <X size={14} /></button>
  </div>;

  return <main className="page-shell">
    <div className="listings-banner"><div className="mx-auto max-w-[1320px] px-5 py-9 lg:px-10">
      <p className="section-kicker">A good place to start</p><h1 className="page-heading">Homes to feel <em>at home in.</em></h1>
      <form className="listings-search mt-5" onSubmit={(event) => { event.preventDefault(); changeFilter("search", query); }}>
        <Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a city, neighbourhood or home" /><button className="button-dark !py-2.5">Search</button>
      </form>
    </div></div>
    <div className="mx-auto max-w-[1320px] px-5 py-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e8e2] pb-5">
        <div><p className="text-xs text-muted">Explore / <span className="text-ink">{city || "All homes"}</span></p><h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-.05em]">{loading ? "Finding your place…" : `${total} ${total === 1 ? "home" : "homes"} to explore`}</h2></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMobileFilters(!mobileFilters)} className="filter-toggle md:hidden"><Filter size={15} /> Filters</button>
          <label className="sort-select"><ArrowUpDown size={15} /><span>Sort by</span><select value={params.get("sort") || ""} onChange={(event) => changeFilter("sort", event.target.value)}><option value="">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
        </div>
      </div>
      <div className="mt-7 grid gap-8 md:grid-cols-[220px_1fr]">
        <aside className={`${mobileFilters ? "block" : "hidden"} filter-sidebar md:block`}><div className="flex items-center justify-between"><h3><SlidersHorizontal size={15} /> Refine your search</h3><button className="md:hidden" aria-label="Close filters" onClick={() => setMobileFilters(false)}><X size={18} /></button></div>{filters}</aside>
        <div>
          {error && <div className="notice-error mb-6">{error}</div>}
          {loading ? <div className="grid gap-7 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="skeleton h-[350px] rounded-2xl" />)}</div> :
            properties.length ? <><div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{properties.map((property, index) => <PropertyCard key={property._id} property={property} index={index} />)}</div>
              {properties.length < total && <div className="mt-9 text-center"><button disabled={loadingMore} className="button-light" onClick={() => changeFilter("page", String((Number(params.get("page")) || 1) + 1))}>{loadingMore ? "Finding more homes…" : "Load more homes"}</button></div>}
            </> :
              <div className="empty-state"><span><Search size={22} /></span><h3>No homes found just yet.</h3><p>Try a different city or clear a filter. Your place might be one search away.</p><button className="button-dark mt-5" onClick={() => { setParams({}); setQuery(""); }}>Clear all filters</button></div>}
        </div>
      </div>
    </div>
  </main>;
}
