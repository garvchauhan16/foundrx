import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Send, Inbox, Check, X } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useAction } from "../hooks/index.js";
import { timeAgo } from "../lib/format.js";
import { Avatar, Button, ButtonLink, ConfirmModal, EmptyState, ErrorState, Loader, LogoTile, PageHeader, StatusBadge, Tabs } from "../components/ui.jsx";

export default function Applications() {
  const { toast } = useApp();
  const [run, busy] = useAction(toast);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "received" ? "received" : "sent";
  const [confirm, setConfirm] = useState(null);
  const [acting, setActing] = useState(null);

  const { data, error, loading, reload } = useFetch(async () => {
    const [sent, received] = await Promise.all([
      api.get("/applications", { type: "sent" }),
      api.get("/applications", { type: "received" }),
    ]);
    return { sent: sent.applications, received: received.applications };
  });

  async function review(app, status) {
    setActing(app.id);
    await run(() => api.patch(`/applications/${app.id}`, { status }),
      status === "accepted" ? `${app.applicant.name} joined ${app.startup.name}` : "Application declined").catch(() => {});
    setActing(null);
    reload({ silent: true });
  }

  async function withdraw() {
    await run(() => api.del(`/applications/${confirm.id}`), "Application withdrawn").catch(() => {});
    setConfirm(null);
    reload({ silent: true });
  }

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const list = (tab === "sent" ? data.sent : data.received);
  const pendingReceived = data.received.filter((a) => a.status === "pending").length;

  return (
    <>
      <PageHeader title="Applications" description="Track where you've applied and review people who want to join your startups." />
      <Tabs value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} tabs={[
        { value: "sent", label: "Sent", count: data.sent.filter((a) => a.status !== "withdrawn").length },
        { value: "received", label: "Received", count: pendingReceived },
      ]} />

      {list.length === 0 ? (
        <div className="card">
          {tab === "sent" ? (
            <EmptyState icon={Send} title="No applications yet" action={<ButtonLink to="/startups" variant="primary">Browse startups</ButtonLink>}>
              Find a startup you'd love to help build and apply in a minute.
            </EmptyState>
          ) : (
            <EmptyState icon={Inbox} title="No one has applied yet">Applications to startups you founded will show up here.</EmptyState>
          )}
        </div>
      ) : (
        <div className="stack">
          {list.map((a) => (
            <div key={a.id} className="card card-body">
              <div className="row" style={{ gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                {tab === "sent" ? (
                  <LogoTile name={a.startup.name} color={a.startup.logoColor} size={44} />
                ) : (
                  <Link to={`/builders/${a.applicant.id}`}><Avatar user={a.applicant} size={44} /></Link>
                )}
                <div className="grow" style={{ minWidth: 220 }}>
                  <div className="row" style={{ flexWrap: "wrap" }}>
                    {tab === "sent" ? (
                      <Link to={`/startups/${a.startup.id}`} className="strong" style={{ color: "var(--text)" }}>{a.startup.name}</Link>
                    ) : (
                      <span><Link to={`/builders/${a.applicant.id}`} className="strong" style={{ color: "var(--text)" }}>{a.applicant.name}</Link>
                        <span className="muted"> applied to </span><Link to={`/startups/${a.startup.id}`} className="strong">{a.startup.name}</Link></span>
                    )}
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="small muted mt-1">
                    {a.position ? `${a.position} · ` : ""}{a.availability} · {timeAgo(a.createdAt)}
                  </div>
                  <p className="mt-2" style={{ whiteSpace: "pre-wrap" }}>{a.message}</p>
                </div>
                <div className="page-actions">
                  {tab === "received" && a.status === "pending" && (
                    <>
                      <Button size="sm" icon={X} onClick={() => review(a, "rejected")} disabled={acting === a.id}>Decline</Button>
                      <Button size="sm" variant="primary" icon={Check} onClick={() => review(a, "accepted")} loading={acting === a.id}>Accept</Button>
                    </>
                  )}
                  {tab === "sent" && a.status === "pending" && (
                    <Button size="sm" variant="ghost" onClick={() => setConfirm(a)}>Withdraw</Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)} onConfirm={withdraw} loading={busy} danger confirmLabel="Withdraw" title="Withdraw application?">
        {confirm && `Your application to ${confirm.startup.name} will be withdrawn. You can apply again later.`}
      </ConfirmModal>
    </>
  );
}
