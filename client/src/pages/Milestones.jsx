import { useState } from "react";
import { useSearchParams } from "react-router";
import { ListChecks, Plus } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { daysUntil } from "../lib/format.js";
import { Button, ConfirmModal, EmptyState, ErrorState, Loader, PageHeader } from "../components/ui.jsx";
import { MilestoneModal, MilestoneRow } from "../components/work.jsx";

export default function Milestones() {
  const { meta, toast } = useApp();
  const [run, busy] = useAction(toast);
  const [params, setParams] = useSearchParams();
  const [modal, setModal] = useState(null);
  const filters = {
    projectId: params.get("projectId") ?? "",
    status: params.get("status") ?? "",
    priority: params.get("priority") ?? "",
    mine: params.get("mine") ?? "",
  };
  const update = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  const { data, error, loading, reload, setData } = useFetch(async () => {
    const [m, p] = await Promise.all([api.get("/milestones", filters), api.get("/projects")]);
    return { milestones: m.milestones, projects: p.projects };
  }, [params.toString()]);

  async function toggle(m) {
    try {
      const { status } = await api.patch(`/milestones/${m.id}/status`);
      setData((d) => ({ ...d, milestones: d.milestones.map((x) => (x.id === m.id ? { ...x, status } : x)) }));
      if (status === "Completed") toast(`"${m.title}" completed`);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const done = () => { setModal(null); reload({ silent: true }); };

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { milestones, projects } = data;
  const open = milestones.filter((m) => m.status !== "Completed");
  const overdue = open.filter((m) => m.dueDate && daysUntil(m.dueDate) < 0).length;

  return (
    <>
      <PageHeader title="Milestones" description={`${open.length} open across ${projects.length} project${projects.length === 1 ? "" : "s"}${overdue ? ` · ${overdue} overdue` : ""}`}
        actions={<Button variant="primary" icon={Plus} disabled={!projects.length} onClick={() => setModal({ type: "edit" })}>New milestone</Button>} />

      <div className="filters">
        <div className="segmented">
          <button className={!filters.mine ? "active" : ""} onClick={() => update("mine", "")}>Everyone</button>
          <button className={filters.mine ? "active" : ""} onClick={() => update("mine", "true")}>Assigned to me</button>
        </div>
        <select className="select" value={filters.projectId} onChange={(e) => update("projectId", e.target.value)} aria-label="Project">
          <option value="">All projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select" value={filters.status} onChange={(e) => update("status", e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {meta?.milestoneStatus.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.priority} onChange={(e) => update("priority", e.target.value)} aria-label="Priority">
          <option value="">Any priority</option>
          {meta?.priority.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="card" style={{ opacity: loading ? 0.6 : 1 }}>
        {milestones.length === 0 ? (
          <EmptyState icon={ListChecks} title="No milestones match"
            action={projects.length > 0 && <Button icon={Plus} onClick={() => setModal({ type: "edit" })}>Add a milestone</Button>}>
            {projects.length ? "Try different filters, or add a new milestone." : "Create a project first, then break it into milestones."}
          </EmptyState>
        ) : milestones.map((m) => (
          <MilestoneRow key={m.id} milestone={m} showProject onToggle={toggle}
            onEdit={(ms) => setModal({ type: "edit", milestone: ms })}
            onDelete={(ms) => setModal({ type: "delete", milestone: ms })} />
        ))}
      </div>
      <p className="tiny subtle mt-2">Tip: click the circle to move a milestone from Not Started → In Progress → Completed.</p>

      {modal?.type === "edit" && (
        <MilestoneModal milestone={modal.milestone} projects={projects} defaultProjectId={filters.projectId || undefined}
          onClose={() => setModal(null)} onSaved={done} />
      )}
      <ConfirmModal open={modal?.type === "delete"} onClose={() => setModal(null)} loading={busy} danger confirmLabel="Delete" title="Delete milestone?"
        onConfirm={() => run(() => api.del(`/milestones/${modal.milestone.id}`), "Milestone deleted").then(done).catch(() => {})}>
        {modal?.milestone && `"${modal.milestone.title}" will be permanently deleted.`}
      </ConfirmModal>
    </>
  );
}
