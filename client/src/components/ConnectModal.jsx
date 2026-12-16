import { useMemo, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useAction } from "../hooks/index.js";
import { icebreakers } from "../lib/toolkit.js";
import { Avatar, Button, MatchRing, Modal } from "./ui.jsx";

/** Connect with a personal note. Suggested openers are built from what you two have in common. */
export default function ConnectModal({ builder, onClose, onSent }) {
  const { toast } = useApp();
  const { user } = useAuth();
  const [run, busy] = useAction(toast);
  const suggestions = useMemo(() => icebreakers(user, builder), [user, builder]);
  const [note, setNote] = useState(suggestions[0] ?? "");

  async function send() {
    try {
      const res = await run(() => api.post("/connections", { userId: builder.id, note: note.trim() || undefined }), `Request sent to ${builder.name}`);
      onSent(res);
    } catch { /* toast shown */ }
  }

  return (
    <Modal open onClose={onClose} title={`Connect with ${builder.name.split(" ")[0]}`}
      description="Requests with a personal note are accepted far more often."
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} loading={busy} onClick={send}>Send request</Button></>}>
      <div className="stack">
        <div className="row" style={{ gap: 12 }}>
          <Avatar user={builder} size={44} />
          <div className="grow">
            <div className="strong">{builder.name}</div>
            <div className="small muted truncate">{builder.headline}</div>
          </div>
          {builder.match && <MatchRing score={builder.match.score} size={46} />}
        </div>
        {builder.match?.reasons?.length > 0 && (
          <div className="why-box">
            <div className="row tiny strong" style={{ gap: 6, marginBottom: 6 }}><Sparkles style={{ width: 13 }} /> Why you two fit</div>
            {builder.match.reasons.map((r) => <div key={r} className="small">{r}</div>)}
          </div>
        )}
        <div className="field">
          <label className="field-label" htmlFor="connect-note"><span>Your note</span><span className="optional">{note.length}/280</span></label>
          <textarea id="connect-note" className="textarea" maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Say hi and mention what you'd like to build together." />
        </div>
        {suggestions.length > 0 && (
          <div>
            <div className="chip-group-title" style={{ marginTop: 0 }}>Suggested openers</div>
            <div className="stack-sm">
              {suggestions.map((s) => (
                <button key={s} type="button" className={`opener ${note === s ? "active" : ""}`} onClick={() => setNote(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
