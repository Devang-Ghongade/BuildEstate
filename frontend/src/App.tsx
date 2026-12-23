import { lazy, Suspense } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Navigate, Route, Routes, Link } from "react-router-dom";
import Header from "./components/Header";
import RouteMeta from "./components/RouteMeta";
import { useAuth } from "./context/AuthContext";

const AddProperty = lazy(() => import("./pages/AddProperty"));
const Admin = lazy(() => import("./pages/Admin"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Home = lazy(() => import("./pages/Home"));
const Listings = lazy(() => import("./pages/Listings"));
const PropertyDetails = lazy(() => import("./pages/PropertyDetails"));

function Protected({ children, admin = false }: { children: JSX.Element; admin?: boolean }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

function Footer() {
  return <footer className="site-footer">
    <div className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
      <div className="grid gap-9 md:grid-cols-[1.4fr_.8fr_.8fr_1.2fr]">
        <div><Link to="/" className="brand flex w-fit items-center gap-2.5 text-white"><span className="brand-mark brand-mark-light"><span /></span><span className="font-display text-[19px] font-extrabold tracking-[-.065em]">buildestate</span></Link><p className="mt-4 max-w-[250px] text-xs leading-6 text-white/55">A better way to find the place where your next chapter begins.</p><Link to="/properties" className="footer-cta">Browse homes <ArrowUpRight size={14} /></Link></div>
        <div className="footer-col"><h3>Explore</h3><Link to="/properties">All homes</Link><Link to="/properties?type=Apartment">Apartments</Link><Link to="/properties?type=Villa">Villas</Link></div>
        <div className="footer-col"><h3>Your BuildEstate</h3><Link to="/dashboard">My dashboard</Link><Link to="/add-property">List a property</Link><Link to="/login">Sign in</Link></div>
        <div className="footer-contact"><span><MapPin size={15} /> Made for India, with care.</span><p>Thoughtful homes. Clear choices.<br />A little more heart.</p><Link to="/properties" className="footer-cta">Find your place <ArrowUpRight size={14} /></Link></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} BuildEstate. A place to belong.</span><span>Made with care in India <span className="india-dot">●</span></span></div>
    </div>
  </footer>;
}

export default function App() {
  return <><RouteMeta /><Header /><Suspense fallback={<main className="page-shell min-h-[65vh] p-8"><div className="skeleton mx-auto h-80 max-w-5xl rounded-2xl" /></main>}><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/properties" element={<Listings />} />
    <Route path="/properties/:id/edit" element={<Protected><AddProperty /></Protected>} />
    <Route path="/properties/:id" element={<PropertyDetails />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
    <Route path="/add-property" element={<Protected><AddProperty /></Protected>} />
    <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
    <Route path="*" element={<main className="page-shell min-h-[60vh] py-20 text-center"><h1 className="font-display text-4xl font-extrabold">This page wandered off.</h1><Link to="/" className="button-dark mt-6">Back home <ArrowUpRight size={15} /></Link></main>} />
  </Routes></Suspense><Footer /></>;
}
