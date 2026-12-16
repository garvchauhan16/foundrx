// Shared pieces for projects and milestones.
import { useState } from "react";
import { Link } from "react-router";
import { Check, CalendarDays, MoreHorizontal, Pencil, Trash2, LayoutTemplate } from "lucide-react";
import { PROJECT_TEMPLATES } from "../lib/toolkit.js";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { daysUntil, dueLabel, formatDate } from "../lib/format.js";
import { Alert, Avatar, Button, IconButton, Menu, Modal, SelectField, StatusBadge, TextField } from "./ui.jsx";

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ProjectModal({ project, onClose, onSaved }) {
  const { meta, toast } = useApp();
  const [run, busy] = useAction(toast);
  const { data: myStartups } = useFetch(() => api.get("/startups", { mine: "true", limit: 48 }));
  const [form, setForm] = useState({
    name: project?.name ?? "",
    description: project?.description ?? "",
    status: project?.status ?? "Planning",
    startDate: project?.startDate ?? "",
    dueDate: project?.dueDate ?? "",
    startupId: project?.startup?.id ? String(project.startup.id) : "",
  });
  const [error, setError] = useState("");
  const [template, setTemplate] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Picking a template pre-fills the form; its milestones are created once the project exists.
  function pickTemplate(t) {
    if (template === t.key) { setTemplate(""); return; }
    setTemplate(t.key);
    const start = form.startDate || new Date().toISOString().slice(0, 10);
    setForm((f) => ({
      ...f,
      name: f.name.trim() ? f.name : t.name,
      description: f.description.trim() ? f.description : t.blurb,
      startDate: start,
      dueDate: addDays(start, t.days),
    }));
  }

  async function submit(e) {
    e?.preventDefault();
    if (form.name.trim().length < 2) return setError("Give the project a name.");
    if (form.startDate && form.dueDate && form.dueDate < form.startDate) return setError("The due date can't be before the start date.");
    setError("");
    const body = {
      ...form,
      description: form.description || null,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
      startupId: form.startupId ? Number(form.startupId) : null,
    };
    const res = await run(
      () => (project ? api.put(`/projects/${project.id}`, body) : api.post("/projects", body)),
      project ? "Project updated" : "Project created"
    ).catch(() => null);
    if (res && !project && template) {
      const t = PROJECT_TEMPLATES.find((x) => x.key === template);
      const start = body.startDate || new Date().toISOString().slice(0, 10);
      // Sequential on purpose: keeps the milestones in order and is only a handful of requests.
      for (const m of t.milestones) {
        await api.post("/milestones", { projectId: res.id, title: m.title, priority: m.priority, dueDate: addDays(start, m.offset) }).catch(() => null);
      }
    }
    if (res) onSaved(res.id);
  }

  return (
    <Modal open onClose={onClose} title={project ? "Edit project" : "New project"} size="lg"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={submit}>{project ? "Save changes" : "Create project"}</Button></>}>
      <form className="form-grid" onSubmit={submit}>
        {error && <div className="span-2"><Alert>{error}</Alert></div>}
        {!project && (
          <div className="span-2">
            <div className="label-row"><LayoutTemplate /> Start from a template <span className="subtle">(optional)</span></div>
            <div className="template-grid">
              {PROJECT_TEMPLATES.map((t) => (
                <button type="button" key={t.key} className={`template ${template === t.key ? "on" : ""}`} onClick={() => pickTemplate(t)} aria-pressed={template === t.key}>
                  <b>{t.name}</b>
                  <span>{t.blurb}</span>
                  <em className="mono">{t.milestones.length} milestones · {t.days} day{t.days === 1 ? "" : "s"}</em>
                </button>
              ))}
            </div>
          </div>
        )}
        <TextField className="span-2" label="Name" value={form.name} onChange={set("name")} maxLength={150} placeholder="e.g. MVP launch" />
        <TextField className="span-2" multiline optional label="Description" value={form.description} onChange={set("description")} maxLength={2000} placeholder="What does done look like?" />
        <SelectField label="Status" options={meta?.projectStatus ?? []} value={form.status} onChange={set("status")} />
        <SelectField label="Startup" optional placeholder="Personal project" value={form.startupId} onChange={set("startupId")}
          options={(myStartups?.startups ?? []).map((s) => ({ value: String(s.id), label: s.name }))}
          hint="Team members of the startup can see and edit linked projects." />
        <TextField label="Start date" optional type="date" value={form.startDate} onChange={set("startDate")} />
        <TextField label="Due date" optional type="date" value={form.dueDate} onChange={set("dueDate")} />
      </form>
    </Modal>
  );
}

export function MilestoneModal({ milestone, projects, members, defaultProjectId, onClose, onSaved }) {
  const { meta, toast } = useApp();
  const [run, busy] = useAction(toast);
  const [form, setForm] = useState({
    projectId: String(milestone?.projectId ?? defaultProjectId ?? projects?.[0]?.id ?? ""),
    title: milestone?.title ?? "",
    description: milestone?.description ?? "",
    dueDate: milestone?.dueDate ?? "",
    priority: milestone?.priority ?? "Medium",
    status: milestone?.status ?? "Not Started",
    assigneeId: milestone?.assignee ? String(milestone.assignee.id) : "",
  });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Assignee options come from the chosen project's members.
  const { data: projectData } = useFetch(
    () => (members || !form.projectId ? Promise.resolve(null) : api.get(`/projects/${form.projectId}`)),
    [form.projectId]
  );
  const people = members ?? projectData?.project.members ?? [];

  async function submit(e) {
    e?.preventDefault();
    if (!form.projectId) return setError("Choose a project.");
    if (form.title.trim().length < 2) return setError("Give the milestone a title.");
    setError("");
    const body = {
      title: form.title,
      description: form.description || null,
      dueDate: form.dueDate || null,
      priority: form.priority,
      status: form.status,
      assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
    };
    const res = await run(
      () => (milestone ? api.put(`/milestones/${milestone.id}`, body) : api.post("/milestones", { ...body, projectId: Number(form.projectId) })),
      milestone ? "Milestone updated" : "Milestone added"
    ).catch(() => null);
    if (res) onSaved();
  }

  return (
    <Modal open onClose={onClose} title={milestone ? "Edit milestone" : "New milestone"} size="lg"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} onClick={submit}>{milestone ? "Save changes" : "Add milestone"}</Button></>}>
      <form className="form-grid" onSubmit={submit}>
        {error && <div className="span-2"><Alert>{error}</Alert></div>}
        {projects && !milestone && (
          <SelectField className="span-2" label="Project" placeholder="Choose a project" value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value, assigneeId: "" })}
            options={projects.map((p) => ({ value: String(p.id), label: p.name }))} />
        )}
        <TextField className="span-2" label="Title" value={form.title} onChange={set("title")} maxLength={180} placeholder="e.g. Ship onboarding flow" />
        <TextField className="span-2" multiline optional label="Description" value={form.description} onChange={set("description")} maxLength={2000} />
        <SelectField label="Priority" options={meta?.priority ?? []} value={form.priority} onChange={set("priority")} />
        <SelectField label="Status" options={meta?.milestoneStatus ?? []} value={form.status} onChange={set("status")} />
        <TextField label="Due date" optional type="date" value={form.dueDate} onChange={set("dueDate")} />
        <SelectField label="Assignee" optional placeholder="Unassigned" value={form.assigneeId} onChange={set("assigneeId")}
          options={people.map((p) => ({ value: String(p.id), label: p.name }))} />
      </form>
    </Modal>
  );
}

/** One milestone row with a status toggle (Not Started -> In Progress -> Completed). */
export function MilestoneRow({ milestone: m, showProject, onToggle, onEdit, onDelete }) {
  const done = m.status === "Completed";
  const overdue = !done && m.dueDate && daysUntil(m.dueDate) < 0;
  const stateClass = done ? "done" : m.status === "In Progress" ? "progress-state" : "";
  return (
    <div className="ms-row">
      <button className={`ms-check ${stateClass}`} onClick={() => onToggle(m)} aria-label={`Status: ${m.status}. Click to advance.`} title={`${m.status} — click to advance`}>
        {done && <Check />}
      </button>
      <div className="grow">
        <div className={`strong small ms-title ${done ? "done" : ""}`}>{m.title}</div>
        <div className="row tiny muted" style={{ flexWrap: "wrap", gap: "2px 10px", marginTop: 2 }}>
          {showProject && <Link to={`/projects/${m.projectId}`}>{m.projectName}</Link>}
          {m.dueDate && <span className={`due ${overdue ? "overdue" : ""}`}><CalendarDays />{done ? `Due ${formatDate(m.dueDate, { day: "numeric", month: "short" })}` : dueLabel(m.dueDate)}</span>}
          {m.description && <span className="truncate" style={{ maxWidth: 280 }}>{m.description}</span>}
        </div>
      </div>
      <StatusBadge status={m.priority} />
      {m.status === "In Progress" && <StatusBadge status="In Progress" />}
      {m.assignee ? <Avatar user={m.assignee} size={26} /> : <span style={{ width: 26 }} />}
      <Menu trigger={({ toggle }) => <IconButton label="Milestone options" icon={MoreHorizontal} size="sm" onClick={toggle} />}>
        <button className="menu-item" onClick={() => onEdit(m)}><Pencil /> Edit</button>
        <button className="menu-item danger" onClick={() => onDelete(m)}><Trash2 /> Delete</button>
      </Menu>
    </div>
  );
}
