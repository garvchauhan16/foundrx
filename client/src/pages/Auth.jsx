import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Zap, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { Alert, Button, TextField, AvatarStack } from "../components/ui.jsx";
import { Logo } from "../components/Logo.jsx";
import { motion } from "motion/react";
import { easeOut } from "../components/motion.jsx";

// Google/GitHub sign-in is switched off in the UI for now (the server routes are untouched). Flip to true to bring the buttons back.
const SOCIAL_LOGIN_ENABLED = false;

const OAUTH_ERRORS = {
  not_configured: (p) => `${p} sign-in isn't set up on this server yet. Add its keys to server/.env (see the README), or use email and password.`,
  denied: (p) => `You cancelled the ${p} sign-in. Nothing was changed.`,
  state: () => "That sign-in link expired or was opened in a different browser. Please try again.",
  no_email: (p) => `${p} didn't share a verified email address, so we can't create your account. Add or verify an email there, or sign up with email.`,
  email_in_use: (p) => `An account with this email already exists and was created with a password. Sign in with your password first. ${p} isn't linked to it automatically, to keep your account safe.`,
  failed: (p) => `Couldn't finish signing in with ${p || "that provider"}. Please try again.`,
};

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-3l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
  </svg>
);

const GitHubMark = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
    <path d="M12 1C5.923 1 1 5.923 1 12c0 4.867 3.149 8.979 7.521 10.436.55.096.756-.233.756-.522 0-.262-.013-1.128-.013-2.049-2.764.509-3.479-.674-3.699-1.292-.124-.317-.66-1.293-1.127-1.554-.385-.207-.936-.715-.014-.729.866-.014 1.485.797 1.691 1.128.99 1.663 2.571 1.196 3.204.907.096-.715.385-1.196.701-1.471-2.448-.275-5.005-1.224-5.005-5.432 0-1.196.426-2.186 1.128-2.956-.111-.275-.496-1.402.11-2.915 0 0 .921-.288 3.024 1.128a10.193 10.193 0 0 1 2.75-.371c.936 0 1.871.123 2.75.371 2.104-1.43 3.025-1.128 3.025-1.128.605 1.513.221 2.64.111 2.915.701.77 1.127 1.747 1.127 2.956 0 4.222-2.571 5.157-5.019 5.432.399.344.743 1.004.743 2.035 0 1.471-.014 2.654-.014 3.025 0 .289.206.632.756.522C19.851 20.979 23 16.854 23 12c0-6.077-4.922-11-11-11Z" />
  </svg>
);

// Plain links on purpose: the whole page navigates to the provider, which sends the browser back to the server.
function SocialButtons({ disabled }) {
  return (
    <div className="social-btns">
      <a className="btn btn-secondary btn-lg social-btn" href="/api/auth/oauth/google" aria-disabled={disabled || undefined}><GoogleMark /> Continue with Google</a>
      <a className="btn btn-secondary btn-lg social-btn" href="/api/auth/oauth/github" aria-disabled={disabled || undefined}><GitHubMark /> Continue with GitHub</a>
    </div>
  );
}

function AuthShell({ children }) {
  return (
    <div className="auth">
      <div className="auth-panel">
        <div style={{ marginBottom: 44 }}><Logo /></div>
        <motion.div className="auth-form" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: easeOut }}>
          {children}
        </motion.div>
      </div>
      <aside className="auth-aside">
        <div className="auth-grid-lines" />
        <motion.div className="auth-blob" style={{ width: 380, height: 380, background: "#ff5a1f", top: -120, right: -100, opacity: 0.55 }}
          animate={{ x: [0, -40, 0], y: [0, 50, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="auth-blob" style={{ width: 300, height: 300, background: "#7a5cff", bottom: -80, left: -60, opacity: 0.5 }}
          animate={{ x: [0, 60, 0], y: [0, -30, 0] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="auth-blob" style={{ width: 160, height: 160, background: "#d7f75b", bottom: "35%", right: "20%", opacity: 0.25 }}
          animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} />
        <span className="mono tiny" style={{ color: "rgb(251 246 236 / 0.5)", textTransform: "uppercase", letterSpacing: "0.12em" }}>
          ● Co-founder matching for students
        </span>
        <div>
          <motion.h2 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: easeOut, delay: 0.1 }}>
            Great companies start with the <span className="hl">right people.</span>
          </motion.h2>
          <div className="auth-points">
            {["Matches explained, not just scored", "Teams, milestones and messages in one place", "Free for students"].map((t, i) => (
              <motion.div className="row" key={t} style={{ gap: 12 }}
                initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: easeOut, delay: 0.35 + i * 0.1 }}>
                <span className="tick"><Check /></span> {t}
              </motion.div>
            ))}
          </div>
        </div>
        <div className="row" style={{ color: "rgb(251 246 236 / 0.65)", fontSize: 13, gap: 12 }}>
          <AvatarStack size={30} users={[
            { id: 1, name: "Priya Sharma", avatarColor: "#ff5a1f" },
            { id: 2, name: "Rohan Mehta", avatarColor: "#7a5cff" },
            { id: 3, name: "Kabir Singh", avatarColor: "#16794a" },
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
  const [params, setParams] = useSearchParams();
  const oauthCode = params.get("oauth_error");
  const [error, setError] = useState(() => (oauthCode ? (OAUTH_ERRORS[oauthCode] || OAUTH_ERRORS.failed)(params.get("provider") || "") : ""));
  const [busy, setBusy] = useState(null);

  // Show the message once, then clean the address bar so a refresh doesn't repeat it.
  useEffect(() => {
    if (oauthCode) setParams({}, { replace: true });
  }, [oauthCode, setParams]);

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
      <div className="or">{SOCIAL_LOGIN_ENABLED ? "or continue with" : "or"}</div>
      {SOCIAL_LOGIN_ENABLED && <SocialButtons disabled={!!busy} />}
      <Button className="mt-3" size="lg" variant="ghost" block icon={Zap} onClick={demo} loading={busy === "demo"} disabled={!!busy}>Explore with the demo account</Button>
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
      {SOCIAL_LOGIN_ENABLED && (
        <>
          <div className="or">or sign up with</div>
          <SocialButtons disabled={busy} />
        </>
      )}
      <p className="small muted mt-6" style={{ textAlign: "center" }}>
        Already have an account? <Link to="/login" className="strong">Sign in</Link>
      </p>
    </AuthShell>
  );
}
