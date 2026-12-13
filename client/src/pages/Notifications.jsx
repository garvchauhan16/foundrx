import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { Bell, CheckCheck, Trash2, X, UserPlus, Send, UsersRound, CheckCircle2, ListChecks, Info } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { timeAgo } from "../lib/format.js";
import { Avatar, Button, ConfirmModal, EmptyState, ErrorState, IconButton, Loader, PageHeader } from "../components/ui.jsx";

const TYPE_ICON = {
  connection_request: UserPlus, connection_accepted: UserPlus,
  application_received: Send, application_update: Send,
  team_invite: UsersRound, team_joined: UsersRound,
  milestone_completed: CheckCircle2, milestone_assigned: ListChecks,
};

export default function Notifications() {
  const navigate = useNavigate();
  const { refreshCounts } = useOutletContext() ?? {};
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [filter, setFilter] = useState("all");
  const [confirm, setConfirm] = useState(false);
  const { data, error, loading, reload, setData } = useFetch(() => api.get("/notifications"));

  const refresh = () => { reload({ silent: true }); refreshCounts?.(); };

  async function open(n) {
    if (!n.isRead) {
      setData((d) => ({ ...d, unread: d.unread - 1, notifications: d.notifications.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)) }));
      api.patch(`/notifications/${n.id}/read`).then(() => refreshCounts?.()).catch(() => {});
    }
    if (n.link) navigate(n.link);
  }

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const list = filter === "unread" ? data.notifications.filter((n) => !n.isRead) : data.notifications;

  return (
    <>
      <PageHeader title="Notifications" description={data.unread ? `${data.unread} unread` : "You're all caught up."}
        actions={data.notifications.length > 0 && (
          <>
            <Button icon={CheckCheck} disabled={!data.unread} onClick={() => run(() => api.patch("/notifications/read-all"), "All marked as read").then(refresh).catch(() => {})}>Mark all read</Button>
            <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirm(true)}>Clear all</Button>
          </>
        )} />

      <div className="segmented" style={{ marginBottom: 16 }}>
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All</button>
        <button className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>Unread {data.unread > 0 && <span className="subtle">{data.unread}</span>}</button>
      </div>

      <div className="card">
        {list.length === 0 ? (
          <EmptyState icon={Bell} title={filter === "unread" ? "No unread notifications" : "No notifications yet"}>
            Connection requests, applications, invites and milestone updates will appear here.
          </EmptyState>
        ) : (
          <div className="list">
            {list.map((n) => {
              const Icon = TYPE_ICON[n.type] ?? Info;
              return (
                <div key={n.id} className="list-item clickable" onClick={() => open(n)} role="button" tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && open(n)} style={{ background: n.isRead ? undefined : "var(--brand-soft)" }}>
                  <div style={{ position: "relative" }}>
                    {n.actor ? <Avatar user={n.actor} size={38} /> : <span className="stat-icon" style={{ width: 38, height: 38 }}><Icon /></span>}
                    {n.actor && (
                      <span style={{ position: "absolute", right: -4, bottom: -4, width: 20, height: 20, borderRadius: "50%", background: "var(--surface)", display: "grid", placeItems: "center", boxShadow: "var(--shadow-sm)" }}>
                        <Icon style={{ width: 12, height: 12, color: "var(--brand)" }} />
                      </span>
                    )}
                  </div>
                  <div className="grow">
                    <div className={`small ${n.isRead ? "" : "strong"}`}>{n.message}</div>
                    <div className="tiny muted">{timeAgo(n.createdAt)}</div>
                  </div>
                  {!n.isRead && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--brand)" }} aria-label="Unread" />}
                  <IconButton label="Delete notification" icon={X} size="sm"
                    onClick={(e) => { e.stopPropagation(); api.del(`/notifications/${n.id}`).then(refresh).catch((err) => toast(err.message, "error")); }} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} loading={busy} danger confirmLabel="Clear all" title="Clear all notifications?"
        onConfirm={() => run(() => api.del("/notifications"), "Notifications cleared").then(() => { setConfirm(false); refresh(); }).catch(() => {})}>
        This permanently removes every notification in your feed.
      </ConfirmModal>
    </>
  );
}
