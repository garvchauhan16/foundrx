import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { FolderKanban, Plus, CalendarDays, ListChecks } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch } from "../hooks/index.js";
import { dueLabel, daysUntil } from "../lib/format.js";
import { Button, EmptyState, ErrorState, LogoTile, PageHeader, ProgressBar, SkeletonCards, StatusBadge, Segmented } from "../components/ui.jsx";
import { ProjectModal } from "../components/work.jsx";

export default function Projects() {
  const { meta } = useApp();
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [params, setParams] = useSearchParams();
  // /projects?new=1 (from the command palette and dashboard) opens the create dialog straight away.
  const [creating, setCreating] = useState(params.get("new") === "1");
  const closeCreate = () => {
    setCreating(false);
    if (params.has("new")) { const n = new URLSearchParams(params); n.delete("new"); setParams(n, { replace: true }); }
  };
  const { data, error, loading, reload } = useFetch(() => api.get("/projects"));

  const all = data?.projects ?? [];
  const projects = status ? all.filter((p) => p.status === status) : all;

  return (
    <>
      <PageHeader title="Projects" description="Plan the work, break it into milestones and watch progress update."
        actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New project</Button>} />

      <Segmented label="Status" style={{ marginBottom: 20 }} value={status} onChange={setStatus} options={[
        { value: "", label: <>All <span className="subtle">{all.length}</span></> },
        ...(meta?.projectStatus ?? []).map((s) => ({ value: s, label: <>{s} <span className="subtle">{all.filter((p) => p.status === s).length}</span></> })),
      ]} />

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <SkeletonCards count={3} height={200} /> : projects.length === 0 ? (
        <div className="card">
          <EmptyState icon={FolderKanban} title={status ? `No ${status.toLowerCase()} projects` : "No projects yet"}
            action={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Create a project</Button>}>
            Projects keep your team's work organised. Link one to a startup to share it with the team.
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cards">
          {projects.map((p) => {
            const overdue = p.status !== "Completed" && p.dueDate && daysUntil(p.dueDate) < 0;
            return (
              <Link key={p.id} to={`/projects/${p.id}`} className="card card-link person-card">
                <div className="between">
                  <StatusBadge status={p.status} />
                  {p.startup ? (
                    <span className="row tiny muted"><LogoTile name={p.startup.name} color={p.startup.logoColor} size={20} />{p.startup.name}</span>
                  ) : <span className="tiny subtle">Personal</span>}
                </div>
                <div>
                  <h3>{p.name}</h3>
                  <p className="small muted clamp-2 mt-1" style={{ minHeight: 40 }}>{p.description || "No description."}</p>
                </div>
                <div>
                  <div className="between small" style={{ marginBottom: 6 }}>
                    <span className="muted">Progress</span><span className="strong">{p.progress}%</span>
                  </div>
                  <ProgressBar value={p.progress} tone={p.progress === 100 ? "success" : undefined} />
                </div>
                <div className="card-foot small muted">
                  <span className="row" style={{ gap: 5 }}><ListChecks style={{ width: 14 }} />{p.milestones.completed}/{p.milestones.total} milestones</span>
                  {p.dueDate && <span className={`due ${overdue ? "overdue" : ""}`}><CalendarDays />{p.status === "Completed" ? "Done" : dueLabel(p.dueDate)}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {creating && <ProjectModal onClose={closeCreate} onSaved={(id) => navigate(`/projects/${id}`)} />}
    </>
  );
}
