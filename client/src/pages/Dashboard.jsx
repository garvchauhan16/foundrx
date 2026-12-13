import { useState } from "react";
import { Link } from "react-router";
import { UserPlus, Send, FolderKanban, CheckCircle2, ArrowRight, CalendarClock, Inbox, Users } from "lucide-react";
import { api } from "../lib/api.js";
import { useFetch, useAction } from "../hooks/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { greeting, dueLabel, daysUntil } from "../lib/format.js";
import { ErrorState, Loader, PageHeader, StatCard, StatusBadge, ButtonLink, EmptyState } from "../components/ui.jsx";
import { BuilderCard, StartupCard } from "../components/cards.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useApp();
  const [run] = useAction(toast);
  const [connecting, setConnecting] = useState(null);

  const { data, error, loading, reload, setData } = useFetch(async () => {
    const [stats, builders, startups, teams] = await Promise.all([
      api.get("/analytics"),
      api.get("/builders", { limit: 3, sort: "match" }),
      api.get("/startups", { limit: 3 }),
      api.get("/teams"),
    ]);
    return { stats, builders: builders.builders, startups: startups.startups, invitations: teams.invitations };
  });

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { stats, builders, startups, invitations } = data;

  async function connect(b) {
    setConnecting(b.id);
    try {
      const res = await run(() => api.post("/connections", { userId: b.id }), `Request sent to ${b.name}`);
      setData((d) => ({ ...d, builders: d.builders.map((x) => (x.id === b.id ? { ...x, connection: res } : x)) }));
    } catch { /* toast shown */ }
    setConnecting(null);
  }

  const todo = [
    stats.connections.incoming > 0 && { to: "/connections?tab=incoming", icon: UserPlus, text: `${stats.connections.incoming} connection request${stats.connections.incoming > 1 ? "s" : ""} waiting` },
    stats.applications.received.pending > 0 && { to: "/applications?tab=received", icon: Inbox, text: `${stats.applications.received.pending} application${stats.applications.received.pending > 1 ? "s" : ""} to review` },
    invitations.length > 0 && { to: "/team", icon: Users, text: `${invitations.length} team invite${invitations.length > 1 ? "s" : ""} to answer` },
    stats.milestones.overdue > 0 && { to: "/milestones", icon: CalendarClock, text: `${stats.milestones.overdue} overdue milestone${stats.milestones.overdue > 1 ? "s" : ""}` },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name.split(" ")[0]}`}
        description="Here's what's happening across your network and projects."
        actions={<ButtonLink to="/builders" variant="primary" icon={Users}>Find builders</ButtonLink>}
      />

      <div className="grid grid-4">
        <StatCard label="Connections" value={stats.connections.accepted} icon={UserPlus} foot={`${stats.connections.incoming} pending requests`} />
        <StatCard label="Applications sent" value={stats.applications.sent.total} icon={Send} tone="info" foot={`${stats.applications.sent.accepted} accepted · ${stats.applications.sent.pending} pending`} />
        <StatCard label="Active projects" value={stats.projects.inProgress} icon={FolderKanban} tone="warning" foot={`${stats.projects.total} total`} />
        <StatCard label="Milestones done" value={`${stats.milestones.completionRate}%`} icon={CheckCircle2} tone="success" foot={`${stats.milestones.completed} of ${stats.milestones.total}`} />
      </div>

      <div className="split mt-6">
        <div className="stack">
          <section>
            <div className="between" style={{ marginBottom: 12 }}>
              <h2>Your top matches</h2>
              <Link to="/builders" className="small strong row" style={{ gap: 4 }}>See all <ArrowRight style={{ width: 14 }} /></Link>
            </div>
            {builders.length ? (
              <div className="grid grid-3">
                {builders.map((b) => <BuilderCard key={b.id} builder={b} busy={connecting === b.id} onConnect={() => connect(b)} />)}
              </div>
            ) : (
              <div className="card"><EmptyState icon={Users} title="No matches yet">Add more skills and interests to your profile to get better matches.</EmptyState></div>
            )}
          </section>

          <section>
            <div className="between" style={{ marginBottom: 12 }}>
              <h2>New startups</h2>
              <Link to="/startups" className="small strong row" style={{ gap: 4 }}>Browse all <ArrowRight style={{ width: 14 }} /></Link>
            </div>
            <div className="grid grid-3">
              {startups.map((s) => <StartupCard key={s.id} startup={s} />)}
            </div>
          </section>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-header"><h2>Needs your attention</h2></div>
            {todo.length ? (
              <div className="list">
                {todo.map(({ to, icon: Icon, text }) => (
                  <Link key={to} to={to} className="list-item clickable">
                    <span className="stat-icon"><Icon /></span>
                    <span className="grow strong small">{text}</span>
                    <ArrowRight style={{ width: 15, color: "var(--text-3)" }} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="card-body muted small">You're all caught up.</p>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2>Upcoming milestones</h2>
              <Link to="/milestones" className="small strong">View all</Link>
            </div>
            {stats.upcoming.length ? (
              <div className="list">
                {stats.upcoming.map((m) => (
                  <Link key={m.id} to={`/projects/${m.projectId}`} className="list-item clickable" style={{ alignItems: "flex-start" }}>
                    <div className="grow">
                      <div className="strong small truncate">{m.title}</div>
                      <div className="tiny muted truncate">{m.projectName}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <StatusBadge status={m.priority} />
                      <div className={`tiny mt-1 ${daysUntil(m.dueDate) < 0 ? "" : "muted"}`} style={daysUntil(m.dueDate) < 0 ? { color: "var(--danger)", fontWeight: 600 } : undefined}>{dueLabel(m.dueDate)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="card-body muted small">No upcoming deadlines. <Link to="/projects">Plan a project</Link></p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
