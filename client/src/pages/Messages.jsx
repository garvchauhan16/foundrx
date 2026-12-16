import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft, MessageSquare, SendHorizontal, Lock } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useFetch, useInterval } from "../hooks/index.js";
import { formatDate, formatTime, timeAgo } from "../lib/format.js";
import { Avatar, ButtonLink, EmptyState, ErrorState, IconButton, Loader, PageHeader } from "../components/ui.jsx";

function Conversation({ userId, onChange }) {
  const { toast } = useApp();
  const { refreshCounts } = useOutletContext() ?? {};
  const [state, setState] = useState({ loading: true, error: null, user: null, canMessage: false, messages: [] });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bodyRef = useRef(null);
  const lastId = state.messages.at(-1)?.id ?? 0;

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    api.get(`/messages/${userId}`)
      .then((d) => { if (!cancelled) { setState({ loading: false, error: null, ...d }); refreshCounts?.(); onChange?.(); } })
      .catch((error) => !cancelled && setState((s) => ({ ...s, loading: false, error })));
    return () => { cancelled = true; };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll for new messages every 4 seconds.
  useInterval(async () => {
    try {
      const d = await api.get(`/messages/${userId}`, { after: lastId });
      if (d.messages.length) {
        setState((s) => ({ ...s, messages: [...s.messages, ...d.messages.filter((m) => !s.messages.some((x) => x.id === m.id))] }));
        refreshCounts?.();
        onChange?.();
      }
    } catch { /* ignore polling errors */ }
  }, 4000, !state.loading && !state.error);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [state.messages.length]);

  async function send(e) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const { message } = await api.post(`/messages/${userId}`, { body });
      setState((s) => ({ ...s, messages: [...s.messages, message] }));
      setText("");
      onChange?.();
    } catch (err) {
      toast(err.message, "error");
    }
    setSending(false);
  }

  if (state.loading) return <Loader />;
  if (state.error) return <div className="card-body"><ErrorState error={state.error} /></div>;

  let lastDay = null;
  return (
    <>
      <div className="chat-head">
        <Link to="/messages" className="icon-btn menu-toggle" aria-label="Back to conversations"><ArrowLeft /></Link>
        <Link to={`/builders/${state.user.id}`}><Avatar user={state.user} size={36} /></Link>
        <div className="grow">
          <Link to={`/builders/${state.user.id}`} className="strong" style={{ color: "var(--text)" }}>{state.user.name}</Link>
          <div className="tiny muted truncate">{state.user.headline}</div>
        </div>
      </div>
      <div className="chat-body" ref={bodyRef}>
        {state.messages.length === 0 && (
          <EmptyState icon={MessageSquare} title={`Say hello to ${state.user.name.split(" ")[0]}`}>
            Introduce yourself and share what you're working on.
          </EmptyState>
        )}
        {state.messages.map((m) => {
          const day = formatDate(m.createdAt);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <Fragment key={m.id}>
              {showDay && <div className="day-sep">{day === formatDate(new Date()) ? "Today" : day}</div>}
              <div className={`bubble ${m.fromMe ? "mine" : ""}`}>{m.body}</div>
              <div className={`bubble-time ${m.fromMe ? "mine" : ""}`}>{formatTime(m.createdAt)}</div>
            </Fragment>
          );
        })}
      </div>
      {state.canMessage ? (
        <form className="chat-compose" onSubmit={send}>
          <textarea className="textarea" placeholder="Write a message…" value={text} maxLength={2000} rows={1} aria-label="Message"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }} />
          <IconButton label="Send" icon={SendHorizontal} type="submit" disabled={!text.trim() || sending}
            style={{ background: "var(--brand)", color: "var(--brand-contrast)", width: 42, height: 42 }} />
        </form>
      ) : (
        <div className="chat-compose small muted row"><Lock style={{ width: 15 }} /> You can only message builders you're connected with.</div>
      )}
    </>
  );
}

export default function Messages() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useFetch(() => api.get("/messages/threads"));

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const active = userId ? Number(userId) : null;
  const nothing = data.threads.length === 0 && data.contacts.length === 0;

  return (
    <>
      <PageHeader title="Messages" description="Private conversations with your connections." />
      {nothing ? (
        <div className="card">
          <EmptyState icon={MessageSquare} title="No conversations yet" action={<ButtonLink to="/builders" variant="primary">Find builders</ButtonLink>}>
            Connect with builders first. Once they accept, you can message them here.
          </EmptyState>
        </div>
      ) : (
        <div className={`card chat ${active ? "has-active" : ""}`}>
          <div className="chat-list">
            {data.threads.map((t) => (
              <button key={t.user.id} className={`chat-list-item ${active === t.user.id ? "active" : ""}`} onClick={() => navigate(`/messages/${t.user.id}`)}>
                <Avatar user={t.user} size={40} />
                <div className="grow">
                  <div className="between">
                    <span className={`small truncate ${t.unread ? "strong" : ""}`} style={{ fontWeight: t.unread ? 700 : 600 }}>{t.user.name}</span>
                    <span className="tiny subtle nowrap">{timeAgo(t.lastMessage.createdAt)}</span>
                  </div>
                  <div className="between">
                    <span className={`small truncate ${t.unread ? "" : "muted"}`}>{t.lastMessage.fromMe ? "You: " : ""}{t.lastMessage.body}</span>
                    {t.unread > 0 && <span className="chat-unread">{t.unread}</span>}
                  </div>
                </div>
              </button>
            ))}
            {data.contacts.length > 0 && (
              <>
                <div className="nav-label" style={{ padding: "14px 16px 6px" }}>Start a conversation</div>
                {data.contacts.map((c) => (
                  <button key={c.id} className={`chat-list-item ${active === c.id ? "active" : ""}`} onClick={() => navigate(`/messages/${c.id}`)}>
                    <Avatar user={c} size={36} />
                    <div className="grow">
                      <div className="small strong truncate">{c.name}</div>
                      <div className="tiny muted truncate">{c.headline}</div>
                    </div>
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="chat-pane">
            {active ? (
              <Conversation key={active} userId={active} onChange={() => reload({ silent: true })} />
            ) : (
              <div className="center-fill" style={{ flex: 1 }}>
                <EmptyState icon={MessageSquare} title="Select a conversation">Pick someone from the list to start chatting.</EmptyState>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
