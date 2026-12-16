import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Check, Rocket } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, Button, ChipPicker, Field, ListInput, Loader, PageHeader, SelectField, TextField, ErrorState } from "../components/ui.jsx";
import { StartupCard } from "../components/cards.jsx";

const COLORS = ["#FF5A1F", "#7A5CFF", "#16794A", "#C98A00", "#CF2A1B", "#E0478A", "#2459C9", "#0E8C8C", "#17140F"];

const EMPTY = {
  name: "", tagline: "", description: "", problem: "", solution: "", industry: "",
  stage: "Idea", logoColor: COLORS[0], website: "", skills: [], positions: [],
};

export default function StartupForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { meta, toast } = useApp();
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loadError, setLoadError] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api.get(`/startups/${id}`)
      .then(({ startup: s }) => {
        if (!s.isFounder) throw new Error("Only the founder can edit this startup.");
        setForm({
          name: s.name, tagline: s.tagline, description: s.description, problem: s.problem ?? "", solution: s.solution ?? "",
          industry: s.industry, stage: s.stage, logoColor: s.logoColor, website: s.website ?? "", skills: s.skills, positions: s.positions,
        });
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [editing, id]);

  if (loading || !meta) return <Loader />;
  if (loadError) return <ErrorState error={loadError} />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = "Give your startup a name.";
    if (form.tagline.trim().length < 5) e.tagline = "Add a one-line pitch (at least 5 characters).";
    if (form.description.trim().length < 20) e.description = "Describe what you're building (at least 20 characters).";
    if (!form.industry) e.industry = "Pick an industry.";
    if (form.website && !/^https?:\/\/\S+$/i.test(form.website)) e.website = "Must start with http:// or https://";
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return window.scrollTo({ top: 0, behavior: "smooth" });
    setSaving(true);
    try {
      const body = { ...form, website: form.website || null, problem: form.problem || null, solution: form.solution || null };
      const res = editing ? await api.put(`/startups/${id}`, body) : await api.post("/startups", body);
      toast(editing ? "Startup updated" : "Startup listed");
      navigate(`/startups/${res.id}`);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  const preview = {
    id: 0, name: form.name || "Your startup", tagline: form.tagline || "Your one-line pitch shows here.",
    industry: form.industry || "Industry", stage: form.stage, logoColor: form.logoColor, skills: form.skills,
    positions: form.positions, teamSize: 1, founder: user,
  };

  return (
    <>
      <PageHeader
        title={editing ? "Edit startup" : "List a startup"}
        description={editing ? "Keep your listing up to date so the right people apply." : "Tell builders what you're working on and who you need."}
        back={{ to: editing ? `/startups/${id}` : "/startups", label: editing ? "Back to startup" : "Startups" }}
      />
      <form className="split" onSubmit={submit} noValidate>
        <div className="stack">
          {serverError && <Alert>{serverError}</Alert>}
          <div className="card card-body stack">
            <h2>Basics</h2>
            <div className="form-grid">
              <TextField label="Name" value={form.name} onChange={set("name")} error={errors.name} maxLength={120} placeholder="e.g. StudySync" />
              <SelectField label="Industry" placeholder="Choose an industry" options={meta.industries} value={form.industry} onChange={set("industry")} error={errors.industry} />
              <TextField className="span-2" label="Tagline" value={form.tagline} onChange={set("tagline")} error={errors.tagline} maxLength={200} placeholder="One sentence that explains what you do" />
              <SelectField label="Stage" options={meta.stages} value={form.stage} onChange={set("stage")} />
              <TextField label="Website" optional value={form.website} onChange={set("website")} error={errors.website} placeholder="https://" />
              <Field className="span-2" label="Logo colour">
                <div className="row-wrap">
                  {COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => setForm({ ...form, logoColor: c })} aria-label={`Colour ${c}`} aria-pressed={form.logoColor === c}
                      style={{ width: 30, height: 30, borderRadius: 8, background: c, border: 0, cursor: "pointer", display: "grid", placeItems: "center", outline: form.logoColor === c ? "2px solid var(--text)" : "none", outlineOffset: 2 }}>
                      {form.logoColor === c && <Check style={{ width: 15, color: "#fff" }} />}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </div>

          <div className="card card-body stack">
            <h2>The idea</h2>
            <TextField multiline label="Description" value={form.description} onChange={set("description")} error={errors.description} maxLength={4000} placeholder="What are you building and for whom?" style={{ minHeight: 120 }} />
            <TextField multiline optional label="Problem" value={form.problem} onChange={set("problem")} maxLength={2000} placeholder="What pain are you solving?" />
            <TextField multiline optional label="Solution" value={form.solution} onChange={set("solution")} maxLength={2000} placeholder="How does your product solve it?" />
          </div>

          <div className="card card-body stack">
            <h2>Team needs</h2>
            <Field label="Open roles" optional hint="Press Enter to add each role.">
              <ListInput value={form.positions} onChange={(positions) => setForm({ ...form, positions })} placeholder="e.g. Technical Co-founder (CTO)" />
            </Field>
            <Field label={`Skills you need (${form.skills.length}/12)`}>
              <ChipPicker grouped options={meta.skills} value={form.skills} onChange={(skills) => setForm({ ...form, skills })} max={12} />
            </Field>
          </div>

          <div className="row" style={{ justifyContent: "flex-end" }}>
            <Button type="button" onClick={() => navigate(-1)}>Cancel</Button>
            <Button type="submit" variant="primary" icon={Rocket} loading={saving}>{editing ? "Save changes" : "Publish startup"}</Button>
          </div>
        </div>

        <div className="stack" style={{ position: "sticky", top: 84 }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Live preview</div>
          <div style={{ pointerEvents: "none" }}><StartupCard startup={preview} /></div>
          <p className="small muted">This is how your startup appears to other builders.</p>
        </div>
      </form>
    </>
  );
}
