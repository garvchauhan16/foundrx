import { motion } from "motion/react";
import { easeOut } from "../components/motion.jsx";
import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { Alert, Button, ChipPicker, Field, SelectField, TextField, Loader } from "../components/ui.jsx";
import { Logo } from "../components/Logo.jsx";

const GOALS = [
  "Find a technical co-founder", "Find a business co-founder", "Join an early-stage startup",
  "Launch an MVP this semester", "Build a side project", "Learn by building with others",
];

const STEPS = [
  { title: "About you", text: "The basics people see first." },
  { title: "Your skills", text: "Pick up to 10. These drive your matches." },
  { title: "What you care about", text: "Interests and goals help us find people who want the same things." },
];

export default function Onboarding() {
  const { user, updateProfile } = useAuth();
  const { meta } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    headline: user.headline === "Builder" ? "" : user.headline,
    college: user.college || "",
    location: user.location || "",
    graduationYear: user.graduationYear || "",
    experience: user.experience || "Student",
    availability: user.availability || "Flexible",
    bio: user.bio || "",
    skills: user.skills || [],
    interests: user.interests || [],
    goals: user.goals || [],
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!meta) return <Loader />;

  function validStep() {
    if (step === 0 && !form.headline.trim()) return "Add a headline, for example “Full-stack developer”.";
    if (step === 1 && form.skills.length < 1) return "Pick at least one skill.";
    if (step === 2 && form.interests.length < 1) return "Pick at least one interest.";
    return "";
  }

  async function next() {
    const problem = validStep();
    setError(problem);
    if (problem) return;
    if (step < STEPS.length - 1) return setStep(step + 1);

    setBusy(true);
    try {
      await updateProfile({
        ...form,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
        onboardingCompleted: true,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="onboarding">
      <Logo />
      <div className="onboarding-card mt-6">
        <div className="steps">
          {STEPS.map((_, i) => (
            <span key={i}>
              <motion.i initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={{ duration: 0.5, ease: easeOut }} />
            </span>
          ))}
        </div>
        <div className="card card-pad" style={{ padding: 28 }}>
          <motion.div key={step} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: easeOut }}>
          <p className="small strong mono" style={{ color: "var(--brand-text)", textTransform: "uppercase", letterSpacing: "0.08em", fontSize: 11 }}>Step {step + 1} of {STEPS.length}</p>
          <h1 className="mt-1">{step === 0 ? `Welcome, ${user.name.split(" ")[0]}!` : STEPS[step].title}</h1>
          <p className="muted mt-1">{STEPS[step].text}</p>

          <div className="stack mt-6">
            {error && <Alert>{error}</Alert>}

            {step === 0 && (
              <div className="form-grid">
                <TextField className="span-2" label="Headline" placeholder="e.g. Full-stack developer, Product designer" value={form.headline} onChange={set("headline")} maxLength={120} />
                <TextField label="College" optional placeholder="Your college or university" value={form.college} onChange={set("college")} />
                <TextField label="Location" optional placeholder="City" value={form.location} onChange={set("location")} />
                <SelectField label="Experience" options={meta.experience} value={form.experience} onChange={set("experience")} />
                <TextField label="Graduation year" optional type="number" min="1990" max="2040" value={form.graduationYear} onChange={set("graduationYear")} />
                <SelectField className="span-2" label="Availability" options={meta.availability} value={form.availability} onChange={set("availability")} hint="How much time can you give a startup right now?" />
                <TextField className="span-2" multiline label="Short bio" optional placeholder="What are you building, and what are you looking for?" value={form.bio} onChange={set("bio")} maxLength={1000} />
              </div>
            )}

            {step === 1 && (
              <Field label={`Skills (${form.skills.length}/10)`}>
                <ChipPicker grouped options={meta.skills} value={form.skills} onChange={(skills) => setForm({ ...form, skills })} max={10} />
              </Field>
            )}

            {step === 2 && (
              <>
                <Field label={`Interests (${form.interests.length}/6)`}>
                  <ChipPicker options={meta.interests} value={form.interests} onChange={(interests) => setForm({ ...form, interests })} max={6} />
                </Field>
                <Field label="Goals" optional>
                  <ChipPicker options={GOALS} value={form.goals} onChange={(goals) => setForm({ ...form, goals })} max={4} />
                </Field>
              </>
            )}
          </div>
          </motion.div>

          <div className="between mt-6">
            <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(step - 1)} disabled={step === 0}>Back</Button>
            <Button variant="primary" onClick={next} loading={busy}>
              {step < STEPS.length - 1 ? <>Continue <ArrowRight /></> : <><Check /> Finish setup</>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
