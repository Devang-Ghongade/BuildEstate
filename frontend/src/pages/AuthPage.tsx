import { ArrowLeft, ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) await signUp(name, email, password);
      else await signIn(email, password);
      const savedUser = JSON.parse(localStorage.getItem("buildestate_user") || "{}");
      navigate(savedUser.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn't sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-page">
    <div className="auth-art">
      <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=88" alt="Sunlit living room in a calm, modern home" />
      <div className="auth-art-overlay" />
      <Link to="/" className="auth-brand"><span className="brand-mark brand-mark-light"><span /></span><span className="font-display font-extrabold tracking-[-.06em]">buildestate</span></Link>
      <div className="auth-art-copy"><p className="eyebrow"><span className="eyebrow-dot" /> A place to belong</p><h1>Home is more<br />than an <em>address.</em></h1><p>We’re here to help you find the place where your next chapter begins.</p></div>
      <span className="auth-art-index">01 — 04&nbsp;&nbsp; YOUR NEXT CHAPTER</span>
    </div>
    <div className="auth-form-side">
      <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back to home</Link>
      <div className="auth-form-wrap">
        <span className="auth-mobile-brand"><span className="brand-mark"><span /></span> buildestate</span>
        <p className="section-kicker">{isRegister ? "A new beginning" : "Welcome back"}</p>
        <h2>{isRegister ? "Make yourself at home." : "Good to have you back."}</h2>
        <p className="auth-intro">{isRegister ? "Create your account and start finding a place that feels like you." : "Sign in to pick up right where you left off."}</p>
        {error && <div className="notice-error mt-5" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label>Your name<input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Ananya Sharma" /></label>}
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          <label>Password<div className="password-wrap"><input type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          <button disabled={loading} className="button-dark auth-submit">{loading ? "One moment…" : isRegister ? "Create my account" : "Sign in"} <ArrowUpRight size={16} /></button>
        </form>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to BuildEstate?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
        <p className="auth-terms">By continuing, you agree to our Terms and Privacy Policy.</p>
      </div>
    </div>
  </main>;
}
