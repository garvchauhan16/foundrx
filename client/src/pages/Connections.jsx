import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { UserPlus, MessageSquare, Check, X, MoreHorizontal, UserMinus } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { timeAgo } from "../lib/format.js";
import { Avatar, Button, ButtonLink, ConfirmModal, EmptyState, ErrorState, IconButton, Loader, Menu, PageHeader, Tabs } from "../components/ui.jsx";

export default function Connections() {
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [params, setParams] = useSearchParams();
  const tab = ["incoming", "outgoing"].includes(params.get("tab")) ? params.get("tab") : "accepted";
  const [confirm, setConfirm] = useState(null);
  const [acting, setActing] = useState(null);
  const { data, error, loading, reload } = useFetch(() => api.get("/connections"));

  async function act(fn, message, id) {
    setActing(id);
    await run(fn, message).catch(() => {});
    setActing(null);
    setConfirm(null);
    reload({ silent: true });
  }

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const list = data[tab];
  const empty = {
    accepted: ["No connections yet", "Connect with builders whose skills complement yours."],
    incoming: ["No pending requests", "When someone wants to connect, you'll see it here."],
    outgoing: ["No sent requests", "Requests you send stay here until they're answered."],
  }[tab];

  return (
    <>
      <PageHeader title="Connections" description="Your network of builders. Connect first, then message and invite them to your team."
        actions={<ButtonLink to="/builders" variant="primary" icon={UserPlus}>Find builders</ButtonLink>} />
      <Tabs value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} tabs={[
        { value: "accepted", label: "Connected", count: data.accepted.length },
        { value: "incoming", label: "Requests", count: data.incoming.length },
        { value: "outgoing", label: "Sent", count: data.outgoing.length },
      ]} />

      {list.length === 0 ? (
        <div className="card"><EmptyState icon={UserPlus} title={empty[0]} action={tab !== "incoming" && <ButtonLink to="/builders">Discover builders</ButtonLink>}>{empty[1]}</EmptyState></div>
      ) : (
        <div className="card list">
          {list.map((c) => (
            <div key={c.id} className="list-item">
              <Link to={`/builders/${c.user.id}`}><Avatar user={c.user} size={42} /></Link>
              <div className="grow">
                <Link to={`/builders/${c.user.id}`} className="strong" style={{ color: "var(--text)" }}>{c.user.name}</Link>
                <div className="small muted truncate">{c.user.headline}</div>
                {c.note && tab !== "accepted" && <blockquote className="conn-note">{c.note}</blockquote>}
              </div>
              <span className="tiny subtle nowrap" style={{ marginRight: 8 }}>
                {tab === "accepted" ? `Connected ${timeAgo(c.updatedAt)}` : timeAgo(c.createdAt)}
              </span>
              {tab === "accepted" && (
                <>
                  <ButtonLink to={`/messages/${c.user.id}`} size="sm" icon={MessageSquare}>Message</ButtonLink>
                  <Menu trigger={({ toggle }) => <IconButton label="More" icon={MoreHorizontal} size="sm" onClick={toggle} />}>
                    <button className="menu-item danger" onClick={() => setConfirm(c)}><UserMinus /> Remove connection</button>
                  </Menu>
                </>
              )}
              {tab === "incoming" && (
                <>
                  <Button size="sm" icon={X} disabled={acting === c.id}
                    onClick={() => act(() => api.del(`/connections/${c.id}`), "Request ignored", c.id)}>Ignore</Button>
                  <Button size="sm" variant="primary" icon={Check} loading={acting === c.id}
                    onClick={() => act(() => api.patch(`/connections/${c.id}/accept`), `You're now connected with ${c.user.name}`, c.id)}>Accept</Button>
                </>
              )}
              {tab === "outgoing" && (
                <Button size="sm" variant="ghost" loading={acting === c.id}
                  onClick={() => act(() => api.del(`/connections/${c.id}`), "Request cancelled", c.id)}>Cancel request</Button>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)} loading={busy} danger confirmLabel="Remove" title="Remove connection?"
        onConfirm={() => act(() => api.del(`/connections/${confirm.id}`), "Connection removed", confirm.id)}>
        {confirm && `You and ${confirm.user.name} will no longer be connected, and you won't be able to message each other.`}
      </ConfirmModal>
    </>
  );
}
