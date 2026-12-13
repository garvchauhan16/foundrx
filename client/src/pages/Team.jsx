import { useState } from "react";
import { Link } from "react-router";
import { UsersRound, UserPlus, Rocket, Check, X, MoreHorizontal, LogOut, UserMinus, Pencil, Mail } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { timeAgo } from "../lib/format.js";
import {
  Avatar, Button, ButtonLink, ConfirmModal, EmptyState, ErrorState, IconButton, Loader, LogoTile, Menu, Modal,
  PageHeader, SelectField, StatusBadge, TextField,
} from "../components/ui.jsx";

function InviteModal({ team, onClose, onDone }) {
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const { data } = useFetch(() => api.get("/connections"));
  const [form, setForm] = useState({ userId: "", role: "" });
  const taken = new Set([...team.members, ...team.pendingInvites].map((m) => m.id));
  const options = (data?.accepted ?? []).filter((c) => !taken.has(c.user.id)).map((c) => ({ value: String(c.user.id), label: `${c.user.name} · ${c.user.headline}` }));

  async function submit() {
    if (!form.userId || form.role.trim().length < 2) return toast("Choose a connection and enter a role.", "error");
    await run(() => api.post(`/teams/${team.startup.id}/invites`, { userId: Number(form.userId), role: form.role }), "Invite sent").then(onDone).catch(() => {});
  }

  return (
    <Modal open onClose={onClose} title={`Invite to ${team.startup.name}`} description="You can invite builders you're connected with."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Mail} loading={busy} onClick={submit}>Send invite</Button></>}>
      {!data ? <Loader /> : options.length === 0 ? (
        <EmptyState icon={UserPlus} title="No one to invite" action={<ButtonLink to="/builders">Find builders</ButtonLink>}>
          All your connections are already on this team. Connect with more builders first.
        </EmptyState>
      ) : (
        <div className="stack">
          <SelectField label="Connection" placeholder="Choose a builder" options={options} value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} />
          <TextField label="Role" placeholder="e.g. CTO, Product Designer" value={form.role} maxLength={100} onChange={(e) => setForm({ ...form, role: e.target.value })} />
        </div>
      )}
    </Modal>
  );
}

function RoleModal({ team, member, onClose, onDone }) {
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [role, setRole] = useState(member.role);
  return (
    <Modal open onClose={onClose} title={`Change ${member.name.split(" ")[0]}'s role`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy}
        onClick={() => run(() => api.patch(`/teams/${team.startup.id}/members/${member.id}`, { role }), "Role updated").then(onDone).catch(() => {})}>Save</Button></>}>
      <TextField label="Role" value={role} maxLength={100} onChange={(e) => setRole(e.target.value)} />
    </Modal>
  );
}

export default function Team() {
  const { user } = useAuth();
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [modal, setModal] = useState(null);
  const { data, error, loading, reload } = useFetch(() => api.get("/teams"));

  const done = () => { setModal(null); reload({ silent: true }); };
  const removeMember = (team, member, message) =>
    run(() => api.del(`/teams/${team.startup.id}/members/${member.id}`), message).then(done).catch(() => {});

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title="My Teams" description="The startups you're building, and the people building them with you."
        actions={<ButtonLink to="/startups/new" variant="primary" icon={Rocket}>New startup</ButtonLink>} />

      {data.invitations.length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: "var(--brand)" }}>
          <div className="card-header"><h2>Invitations</h2><span className="badge badge-brand">{data.invitations.length} new</span></div>
          <div className="list">
            {data.invitations.map((inv) => (
              <div key={inv.startup.id} className="list-item">
                <LogoTile name={inv.startup.name} color={inv.startup.logoColor} size={40} />
                <div className="grow">
                  <div className="small"><strong>{inv.invitedBy?.name ?? "A founder"}</strong> invited you to join <Link to={`/startups/${inv.startup.id}`} className="strong">{inv.startup.name}</Link> as <strong>{inv.role}</strong></div>
                  <div className="tiny muted">{timeAgo(inv.createdAt)}</div>
                </div>
                <Button size="sm" icon={X} onClick={() => run(() => api.del(`/teams/${inv.startup.id}/members/${user.id}`), "Invite declined").then(done).catch(() => {})}>Decline</Button>
                <Button size="sm" variant="primary" icon={Check} onClick={() => run(() => api.post(`/teams/${inv.startup.id}/accept`), `Welcome to ${inv.startup.name}!`).then(done).catch(() => {})}>Accept</Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.teams.length === 0 ? (
        <div className="card">
          <EmptyState icon={UsersRound} title="You're not on a team yet" action={<div className="row"><ButtonLink to="/startups">Browse startups</ButtonLink><ButtonLink to="/startups/new" variant="primary">List a startup</ButtonLink></div>}>
            Start your own startup and invite connections, or apply to join someone else's.
          </EmptyState>
        </div>
      ) : (
        <div className="stack">
          {data.teams.map((team) => (
            <div key={team.startup.id} className="card">
              <div className="card-header">
                <Link to={`/startups/${team.startup.id}`} className="row" style={{ gap: 12, color: "inherit", textDecoration: "none" }}>
                  <LogoTile name={team.startup.name} color={team.startup.logoColor} size={40} />
                  <div>
                    <div className="row"><h2>{team.startup.name}</h2><StatusBadge status={team.startup.stage} /></div>
                    <div className="small muted">You're the {team.myRole} · {team.members.length} member{team.members.length === 1 ? "" : "s"}</div>
                  </div>
                </Link>
                {team.isFounder ? (
                  <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setModal({ type: "invite", team })}>Invite</Button>
                ) : (
                  <Button size="sm" variant="ghost" icon={LogOut} onClick={() => setModal({ type: "leave", team })}>Leave team</Button>
                )}
              </div>
              <div className="list">
                {team.members.map((m) => (
                  <div key={m.id} className="list-item">
                    <Link to={`/builders/${m.id}`}><Avatar user={m} size={38} /></Link>
                    <div className="grow">
                      <Link to={`/builders/${m.id}`} className="strong small" style={{ color: "var(--text)" }}>{m.name}{m.id === user.id ? " (you)" : ""}</Link>
                      <div className="tiny muted truncate">{m.headline}</div>
                    </div>
                    <span className={`badge ${m.role === "Founder" ? "badge-brand" : ""} plain`}>{m.role}</span>
                    {team.isFounder && m.id !== user.id ? (
                      <Menu trigger={({ toggle }) => <IconButton label="Member options" icon={MoreHorizontal} size="sm" onClick={toggle} />}>
                        <button className="menu-item" onClick={() => setModal({ type: "role", team, member: m })}><Pencil /> Change role</button>
                        <button className="menu-item danger" onClick={() => setModal({ type: "remove", team, member: m })}><UserMinus /> Remove from team</button>
                      </Menu>
                    ) : <span style={{ width: 28 }} />}
                  </div>
                ))}
                {team.pendingInvites.map((m) => (
                  <div key={m.id} className="list-item" style={{ opacity: 0.75 }}>
                    <Avatar user={m} size={38} />
                    <div className="grow">
                      <div className="strong small">{m.name}</div>
                      <div className="tiny muted">Invited as {m.role} · {timeAgo(m.since)}</div>
                    </div>
                    <span className="badge badge-warning">Pending</span>
                    <IconButton label="Cancel invite" icon={X} size="sm" onClick={() => removeMember(team, m, "Invite cancelled")} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal?.type === "invite" && <InviteModal team={modal.team} onClose={() => setModal(null)} onDone={done} />}
      {modal?.type === "role" && <RoleModal team={modal.team} member={modal.member} onClose={() => setModal(null)} onDone={done} />}
      <ConfirmModal open={modal?.type === "remove"} onClose={() => setModal(null)} loading={busy} danger confirmLabel="Remove" title="Remove from team?"
        onConfirm={() => removeMember(modal.team, modal.member, `${modal.member.name} was removed`)}>
        {modal?.member && `${modal.member.name} will lose access to ${modal.team.startup.name}'s projects.`}
      </ConfirmModal>
      <ConfirmModal open={modal?.type === "leave"} onClose={() => setModal(null)} loading={busy} danger confirmLabel="Leave team" title="Leave this team?"
        onConfirm={() => removeMember(modal.team, user, `You left ${modal.team.startup.name}`)}>
        {modal?.team && `You'll lose access to ${modal.team.startup.name}'s projects and milestones.`}
      </ConfirmModal>
    </>
  );
}
