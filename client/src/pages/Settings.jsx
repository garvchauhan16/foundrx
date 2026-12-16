import { useState } from "react";
import { useNavigate } from "react-router";
import { Sun, Moon, KeyRound, Trash2 } from "lucide-react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { Alert, Button, Modal, PageHeader, TextField } from "../components/ui.jsx";

export default function Settings() {
  const { user, setUser } = useAuth();
  const { theme, setTheme, toast } = useApp();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const hasPassword = user.hasPassword !== false; // false for accounts created with Google/GitHub
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function changePassword(e) {
    e.preventDefault();
    setPwError("");
    if (pw.newPassword.length < 8) return setPwError("New password must be at least 8 characters.");
    if (pw.newPassword !== pw.confirm) return setPwError("The new passwords don't match.");
    setPwBusy(true);
    try {
      await api.put("/auth/password", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      if (!hasPassword) setUser({ ...user, hasPassword: true });
      toast(hasPassword ? "Password changed" : "Password set. You can now sign in with email too.");
    } catch (err) {
      setPwError(err.message);
    }
    setPwBusy(false);
  }

  async function deleteAccount() {
    setDeleteError("");
    setDeleteBusy(true);
    try {
      await api.del("/auth/account", hasPassword ? { password: deletePw } : { confirm: deletePw });
      setUser(null);
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(err.message);
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Settings" description="Manage how FOUNDRX looks and your account security." />
      <div className="stack" style={{ maxWidth: 720 }}>
        <div className="card card-body">
          <h2>Appearance</h2>
          <p className="small muted mt-1">Choose a theme. It's saved on this device.</p>
          <div className="grid grid-2 mt-4">
            {[["light", "Light", Sun], ["dark", "Dark", Moon]].map(([value, label, Icon]) => (
              <button key={value} type="button" onClick={() => setTheme(value)} className="card card-body row"
                style={{ cursor: "pointer", borderColor: theme === value ? "var(--brand)" : undefined, boxShadow: theme === value ? "0 0 0 3px var(--brand-ring)" : undefined, textAlign: "left", font: "inherit" }}>
                <span className="stat-icon"><Icon /></span>
                <span className="strong">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <form className="card card-body stack" onSubmit={changePassword}>
          <div>
            <h2 className="row"><KeyRound style={{ width: 18 }} /> {hasPassword ? "Change password" : "Set a password"}</h2>
            <p className="small muted mt-1">
              Signed in as {user.email}
              {!hasPassword && ` with ${(user.providers || []).map((p) => (p === "github" ? "GitHub" : "Google")).join(" and ") || "a social account"}. Add a password if you also want to sign in with email.`}
            </p>
          </div>
          {pwError && <Alert>{pwError}</Alert>}
          {hasPassword && <TextField label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />}
          <div className="form-grid">
            <TextField label="New password" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} hint="At least 8 characters." />
            <TextField label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
          <div><Button type="submit" variant="primary" loading={pwBusy} disabled={(hasPassword && !pw.currentPassword) || !pw.newPassword}>{hasPassword ? "Update password" : "Set password"}</Button></div>
        </form>

        <div className="card card-body" style={{ borderColor: "var(--danger-soft)" }}>
          <h2 style={{ color: "var(--danger)" }}>Delete account</h2>
          <p className="small muted mt-1">Permanently deletes your profile, startups you founded, projects you own, messages and connections.</p>
          <Button className="mt-4" variant="danger-ghost" icon={Trash2} onClick={() => setDeleteOpen(true)}>Delete my account</Button>
        </div>
      </div>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete your account?"
        description={hasPassword ? "This can't be undone. Enter your password to confirm." : "This can't be undone. Type DELETE to confirm."}
        footer={<><Button onClick={() => setDeleteOpen(false)}>Cancel</Button><Button variant="danger" loading={deleteBusy} disabled={!deletePw} onClick={deleteAccount}>Delete account</Button></>}>
        <div className="stack">
          {deleteError && <Alert>{deleteError}</Alert>}
          {hasPassword
            ? <TextField label="Password" type="password" autoComplete="current-password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
            : <TextField label="Type DELETE" autoComplete="off" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />}
        </div>
      </Modal>
    </>
  );
}
