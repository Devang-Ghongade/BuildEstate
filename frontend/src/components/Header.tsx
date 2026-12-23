import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const logout = () => {
    signOut();
    navigate("/");
    setMenuOpen(false);
  };
  const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? "nav-active" : ""}`;

  return (
    <header className="site-header">
      <div className="mx-auto flex h-[78px] max-w-[1320px] items-center justify-between px-5 lg:px-10">
        <Link to="/" className="brand flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><span /></span>
          <span className="font-display text-[19px] font-extrabold tracking-[-.065em]">build<span className="text-moss">estate</span></span>
        </Link>
        <nav id="primary-navigation" className={`${menuOpen ? "mobile-nav-open" : ""} main-nav`} aria-label="Primary navigation">
          <NavLink to="/properties" className={linkClass} onClick={() => setMenuOpen(false)}>Explore homes</NavLink>
          <a className="nav-link" href="/#our-way" onClick={() => setMenuOpen(false)}>Our approach</a>
          {user && <NavLink to="/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>My dashboard</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>Admin</NavLink>}
          {user ? (
            <button type="button" className="nav-link text-left md:hidden" onClick={logout}>Sign out</button>
          ) : (
            <Link to="/login" className="nav-link md:hidden" onClick={() => setMenuOpen(false)}>Sign in</Link>
          )}
        </nav>
        <div className="hidden items-center gap-5 md:flex">
          {user ? (
            <>
              <span className="max-w-32 truncate text-xs text-muted">Hi, {user.name.split(" ")[0]}</span>
              <button onClick={logout} className="text-xs font-semibold text-ink hover:text-moss">Sign out</button>
              <Link to="/add-property" className="button-dark !px-4 !py-2.5">List a home <ArrowUpRight size={14} /></Link>
            </>
          ) : (
            <>
              <Link to="/login" className="text-xs font-semibold text-ink hover:text-moss">Sign in</Link>
              <Link to="/register" className="button-dark !px-4 !py-2.5">Get started <ArrowUpRight size={14} /></Link>
            </>
          )}
        </div>
        <button className="grid h-10 w-10 place-items-center rounded-full md:hidden" aria-label="Toggle navigation" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}
