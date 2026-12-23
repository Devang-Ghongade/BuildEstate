import { ArrowRight, ArrowUpRight, Building2, CirclePlus, Heart, Home as HomeIcon, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PropertyCard from "../components/PropertyCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type { Property } from "../types";

export default function Dashboard() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [favorites, setFavorites] = useState<Property[]>([]);
  const [cityCount, setCityCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.mine(), api.properties(), api.favorites()])
      .then(([mine, all, saved]) => {
        setProperties(mine.properties);
        setFavorites(saved.properties);
        setCityCount(new Set(all.properties.map((property) => property.city)).size);
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, []);

  return <main className="page-shell min-h-[72vh]">
    <section className="dashboard-welcome"><div className="mx-auto flex max-w-[1320px] flex-wrap items-end justify-between gap-6 px-5 py-10 lg:px-10 lg:py-14">
      <div><p className="section-kicker">Your BuildEstate</p><h1 className="page-heading">Good things start <em>at home.</em></h1><p className="mt-2 text-sm text-muted">Welcome back, {user?.name.split(" ")[0]}. Here’s your home base.</p></div>
      <Link to="/add-property" className="button-dark"><CirclePlus size={16} /> List a property <ArrowUpRight size={15} /></Link>
    </div></section>
    <section className="mx-auto max-w-[1320px] px-5 py-9 lg:px-10">
      <div className="grid gap-4 sm:grid-cols-3">
        {[[HomeIcon, `${properties.length}`, "Your listings"], [Building2, `${cityCount}`, "Cities to explore"], [MapPin, "Find yours", "Your next neighbourhood"]].map(([Icon, value, label], index) => {
          const TileIcon = Icon as typeof HomeIcon;
          return <div key={label as string} className="dashboard-stat"><span className="dashboard-stat-icon"><TileIcon size={18} /></span><div><strong>{index === 0 ? value as string : value as string}</strong><span>{label as string}</span></div></div>;
        })}
      </div>
      <div className="mt-12 flex items-end justify-between"><div><p className="section-kicker">Your corner of BuildEstate</p><h2 className="font-display text-2xl font-extrabold tracking-[-.05em]">Your listings</h2></div><Link to="/add-property" className="text-link">Add a home <ArrowRight size={15} /></Link></div>
      {error && <div className="notice-error mt-5">{error}</div>}
      {loading ? <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3"><div className="skeleton h-80 rounded-2xl" /></div> : properties.length ? <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{properties.map((property, index) => <PropertyCard key={property._id} property={property} index={index} ownerTools onRemoved={(id) => setProperties((current) => current.filter((item) => item._id !== id))} />)}</div> : <div className="dashboard-empty"><span><HomeIcon size={24} /></span><h3>Your next chapter starts here.</h3><p>You haven’t listed a home yet. Share a place you love with people looking for theirs.</p><Link to="/add-property" className="button-dark mt-5">List your first home <ArrowUpRight size={15} /></Link></div>}
      <div className="mt-12 flex items-end justify-between"><div><p className="section-kicker">Keep the good ones close</p><h2 className="font-display text-2xl font-extrabold tracking-[-.05em]"><Heart size={20} className="mr-2 inline text-moss" />Saved homes</h2></div><Link to="/properties" className="text-link">Explore homes <ArrowRight size={15} /></Link></div>
      {loading ? <div className="mt-6 skeleton h-72 rounded-2xl" /> : favorites.length ? <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{favorites.map((property, index) => <PropertyCard key={property._id} property={property} index={index} />)}</div> : <div className="saved-empty mt-5"><p>Your saved homes will be waiting here.</p><Link to="/properties" className="text-link">Find a home <ArrowRight size={14} /></Link></div>}
    </section>
  </main>;
}
