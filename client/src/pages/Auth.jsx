import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Zap, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { Alert, Button, TextField, AvatarStack } from "../components/ui.jsx";
import { Logo } from "../components/Logo.jsx";

function AuthShell({ children }) {
  return (
    <div className="auth">
      <div className="auth-panel">
        <div style={{ marginBottom: 40 }}><Logo /></div>
        <div className="auth-form">{children}</div>
      </div>
      <aside className="auth-aside">
        <div />
        <div>
          <h2>Great companies start with the right people.</h2>
          <div className="stack-sm mt-6" style={{ color: "#c7d2fe" }}>
            {["Matches explained, not just scored", "Teams, milestones and messages in one place", "Free for students"].map((t) => (
              <div className="row" key={t}><Check style={{ width: 16, color: "#34d399" }} /> {t}</div>
            ))}
          </div>
        </div>
        <div className="row" style={{ color: "#a5b4fc", fontSize: 13 }}>
          <AvatarStack size={28} users={[
            { id: 1, name: "Priya Sharma", avatarColor: "#EC4899" },
            { id: 2, name: "Rohan Mehta", avatarColor: "#10B981" },
            { id: 3, name: "Kabir Singh", avatarColor: "#8B5CF6" },
          ]} />
          Builders from campuses across India
        </div>
      </aside>
    </div>
  );
}

export function Login() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);

  const goNext = (user) => navigate(user.onboardingCompleted ? location.state?.from || "/dashboard" : "/onboarding", { replace: true });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy("login");
    try {
      goNext(await login(form.email, form.password));
    } catch (err) {
      setError(err.message);
      setBusy(null);
    }
  }

  async function demo() {
    setError("");
    setBusy("demo");
    try {
      goNext(await demoLogin());
    } catch (err) {
      setError(err.message);
      setBusy(null);
    }
  }

  return (
    <AuthShell>
      <h1>Welcome back</h1>
      <p className="muted mt-2">Sign in to continue building.</p>
      <form className="stack mt-6" onSubmit={submit} noValidate>
        {error && <Alert>{error}</Alert>}
        <TextField label="Email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@college.edu" />
        <TextField label="Password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button variant="primary" size="lg" block type="submit" loading={busy === "login"} disabled={!!busy}>Sign in</Button>
      </form>
      <div className="or">or</div>
      <Button size="lg" block icon={Zap} onClick={demo} loading={busy === "demo"} disabled={!!busy}>Explore with the demo account</Button>
      <p className="small muted mt-6" style={{ textAlign: "center" }}>
        New to FOUNDRX? <Link to="/register" className="strong">Create an account</Link>
      </p>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", terms: false });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState("");

  // Ask the server whether the address looks real (format, fake/disposable domain, can receive mail).
  async function checkEmailRemote(value = form.email) {
    const email = value.trim();
    if (!email) return true;
    try {
      const r = await api.post("/auth/check-email", { email });
      setSuggestion(r.suggestion ?? "");
      setErrors((prev) => ({ ...prev, email: r.ok ? undefined : r.reason }));
      return r.ok;
    } catch {
      return true; // if the check itself fails, the server still validates on submit
    }
  }

  function check() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = "Enter a valid email address.";
    if (form.password.length < 8) e.password = "Use at least 8 characters.";
    if (!form.terms) e.terms = "Please accept the terms to continue.";
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!check()) return;
    setBusy(true);
    if (!(await checkEmailRemote())) return setBusy(false);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate("/onboarding", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <AuthShell>
      <h1>Create your account</h1>
      <p className="muted mt-2">It takes two minutes. Free for students.</p>
      <form className="stack mt-6" onSubmit={submit} noValidate>
        {error && <Alert>{error}</Alert>}
        <TextField label="Full name" autoComplete="name" value={form.name} onChange={set("name")} error={errors.name} placeholder="Ada Lovelace" />
        <div className="stack-sm">
          <TextField label="Email" type="email" autoComplete="email" value={form.email} error={errors.email} placeholder="you@college.edu"
            onChange={(e) => { set("email")(e); if (errors.email) setErrors({ ...errors, email: undefined }); setSuggestion(""); }}
            onBlur={() => checkEmailRemote()} />
          {suggestion && (
            <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }}
              onClick={() => { setForm({ ...form, email: suggestion }); setSuggestion(""); checkEmailRemote(suggestion); }}>
              Use {suggestion}
            </button>
          )}
        </div>
        <TextField label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 8 characters." />
        <div>
          <label className="checkbox">
            <input type="checkbox" checked={form.terms} onChange={set("terms")} />
            <span>I agree to the Terms of Service and Privacy Policy.</span>
          </label>
          {errors.terms && <div className="field-error mt-1">{errors.terms}</div>}
        </div>
        <Button variant="primary" size="lg" block type="submit" loading={busy}>Create account</Button>
      </form>
      <p className="small muted mt-6" style={{ textAlign: "center" }}>
        Already have an account? <Link to="/login" className="strong">Sign in</Link>
      </p>
    </AuthShell>
  );
}
