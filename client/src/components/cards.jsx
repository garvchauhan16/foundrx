import { Link } from "react-router";
import { MapPin, GraduationCap, Clock, Users, UserCheck, UserPlus, Hourglass, Briefcase } from "lucide-react";
import { Avatar, Button, LogoTile, MatchRing, StatusBadge } from "./ui.jsx";

/** Connect button that reflects the current connection state. */
export function ConnectButton({ connection, onConnect, busy, size = "sm" }) {
  if (connection?.status === "accepted") return <span className="badge badge-success plain"><UserCheck style={{ width: 13 }} /> Connected</span>;
  if (connection?.direction === "outgoing") return <span className="badge plain"><Hourglass style={{ width: 13 }} /> Request sent</span>;
  if (connection?.direction === "incoming") return <Link to="/connections?tab=incoming" className={`btn btn-soft btn-${size}`}>Respond</Link>;
  return <Button size={size} variant="primary" icon={UserPlus} loading={busy} onClick={onConnect}>Connect</Button>;
}

export function BuilderCard({ builder, onConnect, busy }) {
  return (
    <div className="card person-card">
      <div className="person-head">
        <Link to={`/builders/${builder.id}`}><Avatar user={builder} size={48} /></Link>
        <div className="grow">
          <Link to={`/builders/${builder.id}`} className="strong truncate" style={{ color: "var(--text)", display: "block" }}>{builder.name}</Link>
          <div className="small muted truncate">{builder.headline}</div>
        </div>
        {builder.match && <MatchRing score={builder.match.score} size={42} />}
      </div>
      <div className="person-meta">
        {builder.college && <span><GraduationCap />{builder.college}</span>}
        {builder.location && <span><MapPin />{builder.location}</span>}
        <span><Clock />{builder.availability}</span>
      </div>
      {builder.match?.reasons?.[0] && <p className="small muted clamp-2">{builder.match.reasons[0]}.</p>}
      <div className="row-wrap">
        {builder.skills.slice(0, 4).map((s) => <span key={s} className="tag">{s}</span>)}
        {builder.skills.length > 4 && <span className="tag">+{builder.skills.length - 4}</span>}
      </div>
      <div className="card-foot">
        <Link to={`/builders/${builder.id}`} className="small strong">View profile</Link>
        <ConnectButton connection={builder.connection} onConnect={onConnect} busy={busy} />
      </div>
    </div>
  );
}

export function StartupCard({ startup }) {
  return (
    <Link to={`/startups/${startup.id}`} className="card card-link person-card">
      <div className="person-head">
        <LogoTile name={startup.name} color={startup.logoColor} size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="strong truncate">{startup.name}</div>
          <div className="row" style={{ gap: 6, marginTop: 2 }}>
            <StatusBadge status={startup.stage} />
            <span className="small muted truncate">{startup.industry}</span>
          </div>
        </div>
      </div>
      <p className="muted clamp-2" style={{ minHeight: 44 }}>{startup.tagline}</p>
      <div className="row-wrap">
        {startup.skills.slice(0, 3).map((s) => <span key={s} className="tag">{s}</span>)}
        {startup.skills.length > 3 && <span className="tag">+{startup.skills.length - 3}</span>}
      </div>
      <div className="card-foot">
        <div className="row small muted"><Avatar user={startup.founder} size={22} /> {startup.founder.name}</div>
        <div className="row small muted" style={{ gap: 12 }}>
          <span className="row" style={{ gap: 4 }}><Users style={{ width: 14 }} />{startup.teamSize}</span>
          {startup.positions.length > 0 && <span className="row" style={{ gap: 4 }}><Briefcase style={{ width: 14 }} />{startup.positions.length} open</span>}
        </div>
      </div>
    </Link>
  );
}
