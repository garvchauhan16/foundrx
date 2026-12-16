import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { MessageSquare, Pencil, Check, MapPin, GraduationCap, Link2, Code2, Mail, Sparkles, Rocket } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch } from "../hooks/index.js";
import { formatDate } from "../lib/format.js";
import { Avatar, Button, ButtonLink, ErrorState, Loader, LogoTile, MatchRing, StatusBadge } from "../components/ui.jsx";
import { ConnectButton } from "../components/cards.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { SaveButton } from "../context/SavedContext.jsx";
import ConnectModal from "../components/ConnectModal.jsx";
import Radar, { RadarLegend } from "../components/Radar.jsx";
import { CATEGORIES, categoryCounts, complementaryCategories, mergeSkills, radarValues } from "../lib/skills.js";

export function ProfileView({ builder, actions, aside }) {
  return (
    <div className="split">
      <div className="stack">
        <div className="card profile-hero">
          <div className="profile-cover" />
          <div className="profile-main">
            <Avatar user={builder} size={104} />
            <div className="profile-info">
              <h1>{builder.name}</h1>
              <p className="muted" style={{ fontSize: 15 }}>{builder.headline}</p>
              <div className="person-meta mt-2">
                {builder.college && <span><GraduationCap />{builder.college}{builder.graduationYear ? ` · ${builder.graduationYear}` : ""}</span>}
                {builder.location && <span><MapPin />{builder.location}</span>}
              </div>
            </div>
            <div className="page-actions">{actions}</div>
          </div>
        </div>

        <div className="card card-body">
          <div className="section-title">About</div>
          <p style={{ whiteSpace: "pre-wrap" }} className={builder.bio ? "" : "muted"}>{builder.bio || "No bio yet."}</p>

          <div className="section-title mt-6">Skills</div>
          <div className="row-wrap">{builder.skills.length ? builder.skills.map((s) => <span key={s} className="tag">{s}</span>) : <span className="muted small">None added</span>}</div>

          <div className="section-title mt-6">Interests</div>
          <div className="row-wrap">{builder.interests.length ? builder.interests.map((s) => <span key={s} className="badge badge-brand plain">{s}</span>) : <span className="muted small">None added</span>}</div>

          {builder.goals.length > 0 && (
            <>
              <div className="section-title mt-6">Goals</div>
              <div className="stack-sm">{builder.goals.map((g) => <div key={g} className="row small"><Check style={{ width: 15, color: "var(--success)" }} />{g}</div>)}</div>
            </>
          )}
        </div>

        {builder.startups?.length > 0 && (
          <div className="card">
            <div className="card-header"><h2>Startups</h2></div>
            <div className="list">
              {builder.startups.map((s) => (
                <Link key={s.id} to={`/startups/${s.id}`} className="list-item clickable">
                  <LogoTile name={s.name} color={s.logoColor} size={36} />
                  <div className="grow">
                    <div className="strong small">{s.name}</div>
                    <div className="tiny muted truncate">{s.role} · {s.tagline}</div>
                  </div>
                  <StatusBadge status={s.stage} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="stack">
        {aside}
        <div className="card card-body">
          <div className="section-title">Details</div>
          <dl className="kv" style={{ margin: 0 }}>
            <dt>Experience</dt><dd>{builder.experience}</dd>
            <dt>Availability</dt><dd>{builder.availability}</dd>
            <dt>Member since</dt><dd>{formatDate(builder.joinedAt, { month: "long", year: "numeric" })}</dd>
          </dl>
          {(builder.email || builder.linkedinUrl || builder.githubUrl) && (
            <>
              <div className="divider" />
              <div className="stack-sm small">
                {builder.email && <a href={`mailto:${builder.email}`} className="row"><Mail style={{ width: 15 }} />{builder.email}</a>}
                {builder.linkedinUrl && <a href={builder.linkedinUrl} target="_blank" rel="noreferrer noopener" className="row"><Link2 style={{ width: 15 }} />LinkedIn</a>}
                {builder.githubUrl && <a href={builder.githubUrl} target="_blank" rel="noreferrer noopener" className="row"><Code2 style={{ width: 15 }} />GitHub</a>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BuilderProfile() {
  const { id } = useParams();
  const { meta } = useApp();
  const { user } = useAuth();
  const [connecting, setConnecting] = useState(false);
  const { data, error, loading, reload, setData } = useFetch(() => api.get(`/builders/${id}`), [id]);

  // How your skills and theirs add up across the five areas.
  const fit = useMemo(() => {
    if (!data || data.builder.isSelf || !meta) return null;
    const mine = categoryCounts(user.skills, meta.skills);
    const theirs = categoryCounts(data.builder.skills, meta.skills);
    const both = categoryCounts(mergeSkills(user.skills, data.builder.skills), meta.skills);
    const fills = complementaryCategories(mine, theirs);
    return {
      fills,
      uncovered: CATEGORIES.filter((c) => !both[c]),
      series: [
        { label: "You", values: radarValues(mine), color: "#8d8270", fill: false, dashed: true },
        { label: data.builder.name.split(" ")[0], values: radarValues(theirs), color: "#ff5a1f" },
        { label: "Together", values: radarValues(both), color: "#7a5cff" },
      ],
    };
  }, [data, meta, user.skills]);

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const b = data.builder;

  const connect = () => setConnecting(true);

  const actions = b.isSelf ? (
    <ButtonLink to="/profile" icon={Pencil}>Edit profile</ButtonLink>
  ) : (
    <>
      {b.connection?.status === "accepted" && <ButtonLink to={`/messages/${b.id}`} icon={MessageSquare}>Message</ButtonLink>}
      <SaveButton kind="builder" id={b.id} label={b.name} className="save-lg" />
      <ConnectButton connection={b.connection} onConnect={connect} size="" />
    </>
  );

  const aside = b.match && (
    <div className="card card-body">
      <div className="row" style={{ gap: 14 }}>
        <MatchRing score={b.match.score} size={64} />
        <div>
          <div className="strong">Compatibility</div>
          <div className="small muted">How well your profiles fit</div>
        </div>
      </div>
      <div className="stack-sm mt-4">
        {b.match.reasons.length ? b.match.reasons.map((r) => (
          <div key={r} className="row small" style={{ alignItems: "flex-start" }}><Sparkles style={{ width: 15, color: "var(--brand)", flexShrink: 0, marginTop: 2 }} /><span>{r}</span></div>
        )) : <p className="small muted">Add more skills and interests to your profile to see why you match.</p>}
      </div>
    </div>
  );

  const fitCard = fit && (
    <div className="card card-body">
      <div className="strong">How your skills fit together</div>
      <div className="small muted">{fit.fills.length ? <>{b.name.split(" ")[0]} adds <b>{fit.fills.join(", ")}</b>, which you don't have yet.</> : "You cover similar ground. Look for what's missing together."}</div>
      <div className="center mt-2"><Radar size={250} series={fit.series} /></div>
      <RadarLegend series={fit.series} />
      {fit.uncovered.length > 0 && <p className="tiny muted mt-2">Still missing as a pair: {fit.uncovered.join(", ")}.</p>}
    </div>
  );

  return (
    <>
      <Link to="/builders" className="back-link">← Builders</Link>
      <ProfileView builder={b} actions={actions} aside={<>{aside}{fitCard}</>} />
      {connecting && <ConnectModal builder={b} onClose={() => setConnecting(false)} onSent={(res) => { setData((d) => ({ builder: { ...d.builder, connection: res } })); setConnecting(false); }} />}
      {!b.isSelf && b.startups.length === 0 && (
        <p className="small muted mt-4 row"><Rocket style={{ width: 14 }} /> {b.name.split(" ")[0]} isn't on a startup team yet. Invite them from My Teams once you're connected.</p>
      )}
    </>
  );
}
