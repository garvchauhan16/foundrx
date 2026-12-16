import { UserPlus, Send, FolderKanban, CheckCircle2, AlertTriangle, UsersRound, Flame, User } from "lucide-react";
import { api } from "../lib/api.js";
import { useFetch } from "../hooks/index.js";
import { formatDate } from "../lib/format.js";
import { motion } from "motion/react";
import { ErrorState, Loader, PageHeader, StatCard } from "../components/ui.jsx";
import { CountUp, easeOut } from "../components/motion.jsx";

/** Donut chart drawn with SVG stroke segments. */
function Donut({ segments, size = 150, label, value }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = (size - 18) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }} role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
        {total > 0 && segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <motion.circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth="16"
              strokeDashoffset={-offset} initial={{ strokeDasharray: `0 ${c}` }}
              animate={{ strokeDasharray: `${Math.max(len - 2, 0)} ${c}` }}
              transition={{ duration: 0.9, ease: easeOut, delay: 0.15 + i * 0.12 }} />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, lineHeight: 1 }}><CountUp value={value} /></div>
          <div className="tiny muted mt-1">{label}</div>
        </div>
      </div>
    </div>
  );
}

function Legend({ segments }) {
  return (
    <div className="legend grow">
      {segments.map((s) => (
        <div key={s.label} className="legend-row">
          <span className="legend-dot" style={{ background: s.color }} />
          <span className="grow muted">{s.label}</span>
          <span className="strong">{s.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const { data, error, loading, reload } = useFetch(() => api.get("/analytics"));
  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { connections, applications, projects, milestones, weekly, teams } = data;

  const projectSegments = [
    { label: "In progress", value: projects.inProgress, color: "var(--brand)" },
    { label: "Planning", value: projects.planning, color: "var(--info)" },
    { label: "On hold", value: projects.onHold, color: "var(--warning)" },
    { label: "Completed", value: projects.completed, color: "var(--success)" },
  ];
  const milestoneSegments = [
    { label: "Completed", value: milestones.completed, color: "var(--success)" },
    { label: "In progress", value: milestones.inProgress, color: "var(--warning)" },
    { label: "Not started", value: milestones.notStarted, color: "var(--border-strong)" },
  ];
  const appSegments = [
    { label: "Accepted", value: applications.sent.accepted, color: "var(--success)" },
    { label: "Pending", value: applications.sent.pending, color: "var(--warning)" },
    { label: "Not accepted", value: applications.sent.rejected, color: "var(--danger)" },
  ];
  const maxWeek = Math.max(1, ...weekly.map((w) => w.completed));
  const weekTotal = weekly.reduce((a, w) => a + w.completed, 0);

  return (
    <>
      <PageHeader title="Analytics" description="How your network, applications and projects are doing." />

      <div className="grid grid-4">
        <StatCard label="Connections" value={connections.accepted} icon={UserPlus} foot={`${connections.incoming} incoming · ${connections.outgoing} sent`} />
        <StatCard label="Teams" value={teams} icon={UsersRound} tone="info" foot="Startups you're building" />
        <StatCard label="Completion rate" value={`${milestones.completionRate}%`} icon={CheckCircle2} tone="success" foot={`${milestones.completed} of ${milestones.total} milestones`} />
        <StatCard label="Overdue" value={milestones.overdue} icon={AlertTriangle} tone="warning" foot={`${milestones.highOpen} high-priority open`} />
      </div>

      <div className="grid grid-2 mt-4">
        <div className="card">
          <div className="card-header"><h2>Milestones completed per week</h2><span className="small muted">{weekTotal} in 8 weeks</span></div>
          <div className="card-body">
            <div className="bars">
              {weekly.map((w, i) => (
                <div key={w.weekStart} className="bar-col" title={`Week of ${formatDate(w.weekStart)}: ${w.completed}`}>
                  <span className="bar-value">{w.completed || ""}</span>
                  <motion.div className={`bar ${w.completed ? "" : "zero"}`} style={{ height: `${(w.completed / maxWeek) * 100}%` }}
                    initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }}
                    transition={{ duration: 0.7, ease: easeOut, delay: i * 0.06 }} />
                  <span className="bar-label">{formatDate(w.weekStart, { day: "numeric", month: "short" })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Your workload</h2></div>
          <div className="card-body stack">
            {[
              { icon: User, label: "Open milestones assigned to you", value: milestones.assignedToMe },
              { icon: Flame, label: "High-priority milestones still open", value: milestones.highOpen },
              { icon: AlertTriangle, label: "Overdue milestones", value: milestones.overdue },
              { icon: Send, label: "Applications waiting for your review", value: applications.received.pending },
              { icon: UserPlus, label: "Connection requests to answer", value: connections.incoming },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="row">
                <span className="stat-icon"><Icon /></span>
                <span className="grow small">{label}</span>
                <span className="strong" style={{ fontSize: 18 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-3 mt-4">
        {[
          ["Projects", projectSegments, projects.total, "projects", FolderKanban],
          ["Milestones", milestoneSegments, milestones.total, "milestones", CheckCircle2],
          ["Applications sent", appSegments, applications.sent.total, "sent", Send],
        ].map(([title, segs, total, unit]) => (
          <div key={title} className="card">
            <div className="card-header"><h2>{title}</h2></div>
            <div className="card-body row" style={{ gap: 20, flexWrap: "wrap" }}>
              <Donut segments={segs} value={total} label={unit} size={130} />
              <Legend segments={segs} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
