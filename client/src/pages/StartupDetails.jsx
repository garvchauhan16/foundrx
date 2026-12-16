import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Send, Globe, Users, Lightbulb, Target, Briefcase, CheckCircle2, Trash2, Sparkles } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { formatDate } from "../lib/format.js";
import { SaveButton } from "../context/SavedContext.jsx";
import Radar, { RadarLegend } from "../components/Radar.jsx";
import { CATEGORIES, categoryCounts } from "../lib/skills.js";
import { MatchRing } from "../components/ui.jsx";
import {
  Avatar, Button, ButtonLink, ConfirmModal, ErrorState, Loader, LogoTile, Modal, SelectField, StatusBadge, TextField,
} from "../components/ui.jsx";

function ApplyModal({ startup, open, onClose, onApplied }) {
  const { meta, toast } = useApp();
  const { user } = useAuth();
  const [run, busy] = useAction(toast);
  const [form, setForm] = useState({ position: startup.positions[0] ?? "", message: "", availability: user.availability });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (form.message.trim().length < 20) return setError("Tell the founder a bit more (at least 20 characters).");
    setError("");
    try {
      await run(() => api.post("/applications", { startupId: startup.id, ...form }), "Application sent");
      onApplied();
    } catch { /* toast shown */ }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Apply to ${startup.name}`} description="The founder will see your profile along with this note."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} loading={busy} onClick={submit}>Send application</Button></>}>
      <form className="stack" onSubmit={submit}>
        {startup.positions.length > 0 && (
          <SelectField label="Role" options={[...startup.positions, { value: "", label: "Other / open to anything" }]} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
        )}
        <TextField multiline label="Why do you want to join?" value={form.message} error={error} maxLength={2000}
          placeholder="What would you work on first, and what have you built before?" onChange={(e) => setForm({ ...form, message: e.target.value })} hint={`${form.message.length}/2000`} />
        <SelectField label="Your availability" options={meta?.availability ?? []} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} />
      </form>
    </Modal>
  );
}

export default function StartupDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast, meta } = useApp();
  const { user } = useAuth();
  const [run, busy] = useAction(toast);
  const [applyOpen, setApplyOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { data, error, loading, reload } = useFetch(() => api.get(`/startups/${id}`), [id]);

  // What the startup needs vs. what its team already has, by skill area.
  const coverage = useMemo(() => {
    if (!data || !meta) return null;
    const s = data.startup;
    const needed = categoryCounts(s.skills, meta.skills);
    const teamSkills = new Set(s.team.flatMap((m) => m.skills ?? []));
    const have = categoryCounts(s.skills.filter((k) => teamSkills.has(k)), meta.skills);
    const max = Math.max(1, ...CATEGORIES.map((c) => needed[c]));
    const gaps = s.skills.filter((k) => !teamSkills.has(k));
    return {
      gaps,
      covered: s.skills.length - gaps.length,
      series: [
        { label: "Needed", values: CATEGORIES.map((c) => needed[c] / max), color: "#8d8270", fill: false, dashed: true },
        { label: "Team has", values: CATEGORIES.map((c) => have[c] / max), color: "#7a5cff" },
      ],
    };
  }, [data, meta]);

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data.startup;
  const onTeam = s.myMembership?.status === "active";

  async function withdraw() {
    await run(() => api.del(`/applications/${s.myApplication.id}`), "Application withdrawn").catch(() => {});
    setConfirm(null);
    reload({ silent: true });
  }
  async function remove() {
    await run(() => api.del(`/startups/${s.id}`), `${s.name} was deleted`).then(() => navigate("/startups")).catch(() => {});
  }

  let cta;
  if (s.isFounder) {
    cta = (
      <>
        <ButtonLink to={`/startups/${s.id}/edit`} icon={Pencil}>Edit</ButtonLink>
        <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirm("delete")}>Delete</Button>
      </>
    );
  } else if (onTeam) {
    cta = <span className="badge badge-success">You're on this team</span>;
  } else if (s.myApplication && s.myApplication.status !== "withdrawn") {
    cta = (
      <div className="row">
        <StatusBadge status={s.myApplication.status} label={`Application ${s.myApplication.status}`} />
        {s.myApplication.status === "pending" && <Button size="sm" variant="ghost" onClick={() => setConfirm("withdraw")}>Withdraw</Button>}
      </div>
    );
  } else {
    cta = <Button variant="primary" icon={Send} onClick={() => setApplyOpen(true)}>Apply to join</Button>;
  }

  return (
    <>
      <Link to="/startups" className="back-link">← Startups</Link>
      <div className="card card-body" style={{ padding: 24 }}>
        <div className="row" style={{ gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
          <LogoTile name={s.name} color={s.logoColor} size={72} />
          <div className="grow" style={{ minWidth: 240 }}>
            <div className="row" style={{ flexWrap: "wrap" }}>
              <h1>{s.name}</h1>
              <StatusBadge status={s.stage} />
            </div>
            <p className="muted mt-1" style={{ fontSize: 16 }}>{s.tagline}</p>
            <div className="person-meta mt-2">
              <span>{s.industry}</span>
              <span><Users />{s.teamSize} on the team</span>
              <span>Listed {formatDate(s.createdAt)}</span>
              {s.website && <a href={s.website} target="_blank" rel="noreferrer noopener" className="row" style={{ gap: 4 }}><Globe style={{ width: 13 }} />Website</a>}
            </div>
          </div>
          <div className="page-actions"><SaveButton kind="startup" id={s.id} label={s.name} className="save-lg" />{cta}</div>
        </div>
      </div>

      <div className="split mt-4">
        <div className="stack">
          <div className="card card-body">
            <div className="section-title">Overview</div>
            <p style={{ whiteSpace: "pre-wrap" }}>{s.description}</p>
          </div>
          {(s.problem || s.solution) && (
            <div className="grid grid-2">
              {s.problem && (
                <div className="card card-body">
                  <div className="row strong" style={{ marginBottom: 8 }}><Target style={{ width: 17, color: "var(--danger)" }} /> Problem</div>
                  <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{s.problem}</p>
                </div>
              )}
              {s.solution && (
                <div className="card card-body">
                  <div className="row strong" style={{ marginBottom: 8 }}><Lightbulb style={{ width: 17, color: "var(--warning)" }} /> Solution</div>
                  <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{s.solution}</p>
                </div>
              )}
            </div>
          )}
          <div className="card">
            <div className="card-header"><h2>Open roles</h2><span className="small muted">{s.positions.length} open</span></div>
            {s.positions.length ? (
              <div className="list">
                {s.positions.map((p) => (
                  <div key={p} className="list-item">
                    <span className="stat-icon"><Briefcase /></span>
                    <span className="grow strong small">{p}</span>
                    {!s.isFounder && !onTeam && (!s.myApplication || s.myApplication.status === "withdrawn") && <Button size="sm" onClick={() => setApplyOpen(true)}>Apply</Button>}
                  </div>
                ))}
              </div>
            ) : <p className="card-body muted small">No specific roles listed. Founders are open to great people.</p>}
          </div>
        </div>

        <div className="stack">
          {s.fit && !onTeam && (
            <div className="card card-body">
              <div className="row" style={{ gap: 14 }}>
                <MatchRing score={s.fit.score} size={60} />
                <div><div className="strong">Your fit</div><div className="small muted">Based on your skills and interests</div></div>
              </div>
              <div className="stack-sm mt-3">
                {s.fit.reasons.map((r) => <div key={r} className="row small" style={{ alignItems: "flex-start" }}><Sparkles style={{ width: 15, color: "var(--brand)", flexShrink: 0, marginTop: 2 }} /><span>{r}</span></div>)}
                {!s.fit.reasons.length && <p className="small muted">Add more skills to your profile to see how you fit.</p>}
              </div>
            </div>
          )}
          <div className="card card-body">
            <div className="section-title">Skills needed</div>
            <div className="row-wrap">{s.skills.length ? s.skills.map((k) => <span key={k} className={`tag ${user.skills.includes(k) ? "shared" : ""} ${coverage?.gaps.includes(k) ? "gap" : ""}`}>{k}</span>) : <span className="muted small">Not specified</span>}</div>
            {s.skills.length > 0 && <p className="tiny subtle mt-2"><span className="legend-chip shared" /> you have it · <span className="legend-chip gap" /> the team still needs it</p>}
          </div>
          {coverage && s.skills.length > 0 && (
            <div className="card card-body">
              <div className="strong">Team skill coverage</div>
              <div className="small muted">{coverage.covered} of {s.skills.length} needed skills are covered{coverage.gaps.length ? `. Missing: ${coverage.gaps.join(", ")}.` : "."}</div>
              <div className="center mt-2"><Radar size={240} series={coverage.series} /></div>
              <RadarLegend series={coverage.series} />
            </div>
          )}
          <div className="card">
            <div className="card-header"><h2>Team</h2></div>
            <div className="list">
              {s.team.map((m) => (
                <Link key={m.id} to={`/builders/${m.id}`} className="list-item clickable">
                  <Avatar user={m} size={34} />
                  <div className="grow">
                    <div className="strong small">{m.name}</div>
                    <div className="tiny muted">{m.role}</div>
                  </div>
                  {m.role === "Founder" && <CheckCircle2 style={{ width: 16, color: "var(--brand)" }} />}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {applyOpen && <ApplyModal startup={s} open onClose={() => setApplyOpen(false)} onApplied={() => { setApplyOpen(false); reload({ silent: true }); }} />}
      <ConfirmModal open={confirm === "withdraw"} onClose={() => setConfirm(null)} onConfirm={withdraw} loading={busy} title="Withdraw application?" confirmLabel="Withdraw" danger>
        The founder will no longer see your application. You can apply again later.
      </ConfirmModal>
      <ConfirmModal open={confirm === "delete"} onClose={() => setConfirm(null)} onConfirm={remove} loading={busy} title={`Delete ${s.name}?`} confirmLabel="Delete startup" danger>
        This removes the listing, its team and all applications. Linked projects are kept but unlinked. This can't be undone.
      </ConfirmModal>
    </>
  );
}
