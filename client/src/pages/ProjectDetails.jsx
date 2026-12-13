import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Plus, Trash2, CalendarDays, ListChecks } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { formatDate, dueLabel, daysUntil } from "../lib/format.js";
import { Avatar, Button, ConfirmModal, EmptyState, ErrorState, Loader, LogoTile, ProgressBar, StatusBadge } from "../components/ui.jsx";
import { MilestoneModal, MilestoneRow, ProjectModal } from "../components/work.jsx";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [modal, setModal] = useState(null);

  const { data, error, loading, reload, setData } = useFetch(async () => {
    const [p, m] = await Promise.all([api.get(`/projects/${id}`), api.get("/milestones", { projectId: id })]);
    return { project: p.project, milestones: m.milestones };
  }, [id]);

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { project: p, milestones } = data;

  async function toggle(m) {
    try {
      const { status } = await api.patch(`/milestones/${m.id}/status`);
      // Update in place so the list doesn't jump, then refresh progress.
      setData((d) => ({ ...d, milestones: d.milestones.map((x) => (x.id === m.id ? { ...x, status } : x)) }));
      if (status === "Completed") toast(`"${m.title}" completed`);
      reload({ silent: true });
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const done = () => { setModal(null); reload({ silent: true }); };
  const overdue = p.status !== "Completed" && p.dueDate && daysUntil(p.dueDate) < 0;
  const groups = [
    ["In Progress", milestones.filter((m) => m.status === "In Progress")],
    ["Not Started", milestones.filter((m) => m.status === "Not Started")],
    ["Completed", milestones.filter((m) => m.status === "Completed")],
  ].filter(([, list]) => list.length);

  return (
    <>
      <Link to="/projects" className="back-link">← Projects</Link>
      <div className="card card-body" style={{ padding: 24 }}>
        <div className="between" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
          <div className="grow" style={{ minWidth: 260 }}>
            <div className="row" style={{ flexWrap: "wrap" }}>
              <h1>{p.name}</h1>
              <StatusBadge status={p.status} />
            </div>
            {p.description && <p className="muted mt-2" style={{ maxWidth: 680, whiteSpace: "pre-wrap" }}>{p.description}</p>}
            <div className="person-meta mt-4">
              {p.startup ? (
                <Link to={`/startups/${p.startup.id}`} className="row" style={{ gap: 6 }}><LogoTile name={p.startup.name} color={p.startup.logoColor} size={18} />{p.startup.name}</Link>
              ) : <span>Personal project</span>}
              {(p.startDate || p.dueDate) && <span><CalendarDays />{p.startDate ? formatDate(p.startDate) : "…"} → {p.dueDate ? formatDate(p.dueDate) : "no due date"}</span>}
              {overdue && <span className="due overdue">{dueLabel(p.dueDate)}</span>}
            </div>
          </div>
          <div className="page-actions">
            <Button icon={Pencil} onClick={() => setModal({ type: "project" })}>Edit</Button>
            {p.isOwner && <Button variant="danger-ghost" icon={Trash2} onClick={() => setModal({ type: "deleteProject" })}>Delete</Button>}
          </div>
        </div>
        <div className="mt-6">
          <div className="between small" style={{ marginBottom: 8 }}>
            <span className="muted">{p.milestones.completed} of {p.milestones.total} milestones complete</span>
            <span className="strong">{p.progress}%</span>
          </div>
          <ProgressBar value={p.progress} tone={p.progress === 100 ? "success" : undefined} />
        </div>
      </div>

      <div className="split-wide mt-4">
        <div className="card">
          <div className="card-header">
            <h2>Milestones</h2>
            <Button size="sm" variant="primary" icon={Plus} onClick={() => setModal({ type: "milestone" })}>Add milestone</Button>
          </div>
          {milestones.length === 0 ? (
            <EmptyState icon={ListChecks} title="No milestones yet" action={<Button icon={Plus} onClick={() => setModal({ type: "milestone" })}>Add the first one</Button>}>
              Break the project into milestones. Progress updates as you complete them.
            </EmptyState>
          ) : groups.map(([label, list]) => (
            <div key={label}>
              <div className="section-title" style={{ padding: "14px 16px 4px", margin: 0 }}>{label} · {list.length}</div>
              {list.map((m) => (
                <MilestoneRow key={m.id} milestone={m} onToggle={toggle}
                  onEdit={(ms) => setModal({ type: "milestone", milestone: ms })}
                  onDelete={(ms) => setModal({ type: "deleteMilestone", milestone: ms })} />
              ))}
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header"><h2>People</h2><span className="small muted">{p.members.length}</span></div>
          <div className="list">
            {p.members.map((m) => (
              <Link key={m.id} to={`/builders/${m.id}`} className="list-item clickable">
                <Avatar user={m} size={32} />
                <div className="grow">
                  <div className="strong small">{m.name}</div>
                  <div className="tiny muted truncate">{m.id === p.ownerId ? "Owner" : m.headline}</div>
                </div>
                <span className="tiny subtle">{milestones.filter((x) => x.assignee?.id === m.id && x.status !== "Completed").length} open</span>
              </Link>
            ))}
          </div>
          {!p.startup && <p className="card-body small muted" style={{ borderTop: "1px solid var(--border)" }}>Link this project to a startup to share it with your team.</p>}
        </div>
      </div>

      {modal?.type === "project" && <ProjectModal project={p} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.type === "milestone" && (
        <MilestoneModal milestone={modal.milestone} defaultProjectId={p.id} members={p.members} onClose={() => setModal(null)} onSaved={done} />
      )}
      <ConfirmModal open={modal?.type === "deleteMilestone"} onClose={() => setModal(null)} loading={busy} danger confirmLabel="Delete" title="Delete milestone?"
        onConfirm={() => run(() => api.del(`/milestones/${modal.milestone.id}`), "Milestone deleted").then(done).catch(() => {})}>
        {modal?.milestone && `"${modal.milestone.title}" will be permanently deleted.`}
      </ConfirmModal>
      <ConfirmModal open={modal?.type === "deleteProject"} onClose={() => setModal(null)} loading={busy} danger confirmLabel="Delete project" title={`Delete ${p.name}?`}
        onConfirm={() => run(() => api.del(`/projects/${p.id}`), "Project deleted").then(() => navigate("/projects")).catch(() => {})}>
        The project and all of its milestones will be permanently deleted.
      </ConfirmModal>
    </>
  );
}
