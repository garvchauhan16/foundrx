import { useRef, useState } from "react";
import { Link } from "react-router";
import { Camera, Trash2, Eye, Save } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { resizeImage } from "../lib/format.js";
import { Alert, Avatar, Button, ChipPicker, Field, Loader, PageHeader, SelectField, TextField } from "../components/ui.jsx";

const GOALS = [
  "Find a technical co-founder", "Find a business co-founder", "Join an early-stage startup",
  "Launch an MVP this semester", "Build a side project", "Learn by building with others",
];

function AvatarUpload() {
  const { user, setUser } = useAuth();
  const { toast } = useApp();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function choose(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const image = await resizeImage(file);
      const d = await api.post("/auth/avatar", { image });
      setUser(d.user);
      toast("Profile photo updated");
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    try {
      const d = await api.del("/auth/avatar");
      setUser(d.user);
      toast("Profile photo removed");
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }

  return (
    <div className="row" style={{ gap: 18, flexWrap: "wrap" }}>
      <div style={{ position: "relative" }}>
        <Avatar user={user} size={88} />
        {busy && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgb(0 0 0 / 0.35)", borderRadius: "50%" }}><div className="spinner" /></div>}
      </div>
      <div className="stack-sm">
        <div className="row">
          <Button icon={Camera} onClick={() => input.current.click()} disabled={busy}>{user.avatarUrl ? "Change photo" : "Upload photo"}</Button>
          {user.avatarUrl && <Button variant="ghost" icon={Trash2} onClick={remove} disabled={busy}>Remove</Button>}
        </div>
        <span className="field-hint">JPG, PNG or WebP. It's cropped to a square and resized automatically.</span>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
    </div>
  );
}

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { meta, toast } = useApp();
  const [form, setForm] = useState({
    name: user.name, headline: user.headline, college: user.college, location: user.location,
    graduationYear: user.graduationYear ?? "", experience: user.experience, availability: user.availability,
    bio: user.bio ?? "", linkedinUrl: user.linkedinUrl ?? "", githubUrl: user.githubUrl ?? "",
    skills: user.skills, interests: user.interests, goals: user.goals,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!meta) return <Loader />;

  async function save(e) {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2) return setError("Name must be at least 2 characters.");
    if (!form.headline.trim()) return setError("Add a headline.");
    for (const k of ["linkedinUrl", "githubUrl"]) {
      if (form[k] && !/^https?:\/\/\S+$/i.test(form[k])) return setError("Links must start with http:// or https://");
    }
    setSaving(true);
    try {
      await updateProfile({ ...form, graduationYear: form.graduationYear ? Number(form.graduationYear) : null });
      toast("Profile saved");
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  }

  return (
    <>
      <PageHeader title="My profile" description="This is what other builders see when they find you."
        actions={<Link to={`/builders/${user.id}`} className="btn btn-secondary"><Eye /> View public profile</Link>} />
      <form className="stack" onSubmit={save} style={{ maxWidth: 820 }}>
        {error && <Alert>{error}</Alert>}
        <div className="card card-body stack">
          <h2>Photo</h2>
          <AvatarUpload />
        </div>

        <div className="card card-body stack">
          <h2>Basics</h2>
          <div className="form-grid">
            <TextField label="Full name" value={form.name} onChange={set("name")} maxLength={120} />
            <TextField label="Headline" value={form.headline} onChange={set("headline")} maxLength={120} placeholder="e.g. Full-stack developer" />
            <TextField label="College" optional value={form.college} onChange={set("college")} maxLength={150} />
            <TextField label="Location" optional value={form.location} onChange={set("location")} maxLength={120} />
            <SelectField label="Experience" options={meta.experience} value={form.experience} onChange={set("experience")} />
            <TextField label="Graduation year" optional type="number" min="1990" max="2040" value={form.graduationYear} onChange={set("graduationYear")} />
            <SelectField label="Availability" options={meta.availability} value={form.availability} onChange={set("availability")} />
            <div />
            <TextField className="span-2" multiline optional label="Bio" value={form.bio} onChange={set("bio")} maxLength={1000} hint={`${form.bio.length}/1000`} />
            <TextField label="LinkedIn" optional value={form.linkedinUrl} onChange={set("linkedinUrl")} placeholder="https://linkedin.com/in/…" />
            <TextField label="GitHub" optional value={form.githubUrl} onChange={set("githubUrl")} placeholder="https://github.com/…" />
          </div>
        </div>

        <div className="card card-body stack">
          <h2>Skills & interests</h2>
          <Field label={`Skills (${form.skills.length}/15)`}>
            <ChipPicker grouped options={meta.skills} value={form.skills} onChange={(skills) => setForm({ ...form, skills })} max={15} />
          </Field>
          <Field label={`Interests (${form.interests.length}/10)`}>
            <ChipPicker options={meta.interests} value={form.interests} onChange={(interests) => setForm({ ...form, interests })} max={10} />
          </Field>
          <Field label="Goals" optional>
            <ChipPicker options={[...new Set([...GOALS, ...form.goals])]} value={form.goals} onChange={(goals) => setForm({ ...form, goals })} max={6} />
          </Field>
        </div>

        <div className="row" style={{ justifyContent: "flex-end", position: "sticky", bottom: 16 }}>
          <Button type="submit" variant="primary" size="lg" icon={Save} loading={saving} style={{ boxShadow: "var(--shadow-md)" }}>Save profile</Button>
        </div>
      </form>
    </>
  );
}
