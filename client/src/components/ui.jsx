import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { X, AlertCircle, Check, ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { initials } from "../lib/format.js";
import { useDismiss } from "../hooks/index.js";
import { CountUp, easeOut, spring } from "./motion.jsx";

/* Buttons ----------------------------------------------------------------- */
export function Button({ variant = "secondary", size, block, loading, icon: Icon, children, className = "", ...props }) {
  const cls = ["btn", `btn-${variant}`, size && `btn-${size}`, block && "btn-block", className].filter(Boolean).join(" ");
  return (
    <button className={cls} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner" style={{ width: 14, height: 14, borderTopColor: "currentColor" }} /> : Icon && <Icon />}
      {children}
    </button>
  );
}

export function ButtonLink({ to, variant = "secondary", size, icon: Icon, children, className = "" }) {
  return (
    <Link to={to} className={["btn", `btn-${variant}`, size && `btn-${size}`, className].filter(Boolean).join(" ")}>
      {Icon && <Icon />} {children}
    </Link>
  );
}

export function IconButton({ label, icon: Icon, size, className = "", ...props }) {
  return (
    <button className={`icon-btn ${size ?? ""} ${className}`} aria-label={label} title={label} {...props}>
      <Icon />
    </button>
  );
}

/* Form fields ------------------------------------------------------------- */
export function Field({ label, hint, error, optional, children, className = "" }) {
  const id = useId();
  const child = typeof children === "function" ? children(id) : children;
  return (
    <div className={`field ${className}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          <span>{label}</span>
          {optional && <span className="optional">Optional</span>}
        </label>
      )}
      {typeof children === "function" ? child : <div id={id}>{child}</div>}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function TextField({ label, hint, error, optional, className, multiline, ...props }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id) =>
        multiline ? (
          <textarea id={id} className={`textarea ${error ? "invalid" : ""}`} {...props} />
        ) : (
          <input id={id} className={`input ${error ? "invalid" : ""}`} {...props} />
        )
      }
    </Field>
  );
}

export function SelectField({ label, hint, error, optional, options, placeholder, className, ...props }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} className={className}>
      {(id) => (
        <select id={id} className={`select ${error ? "invalid" : ""}`} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === "object" ? o : { value: o, label: o };
            return <option key={opt.value} value={opt.value}>{opt.label}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

/** Multi-select as toggleable chips. `options` is an array of strings or { name, category }. */
export function ChipPicker({ options = [], value = [], onChange, max, grouped }) {
  const toggle = (name) => {
    if (value.includes(name)) onChange(value.filter((v) => v !== name));
    else if (!max || value.length < max) onChange([...value, name]);
  };
  const chip = (name) => (
    <button type="button" key={name} className={`chip ${value.includes(name) ? "active" : ""}`} onClick={() => toggle(name)} aria-pressed={value.includes(name)}>
      {value.includes(name) && <Check />} {name}
    </button>
  );
  if (grouped) {
    const groups = {};
    options.forEach((o) => (groups[o.category] ??= []).push(o.name));
    return Object.entries(groups).map(([cat, names]) => (
      <div key={cat}>
        <div className="chip-group-title">{cat}</div>
        <div className="chips">{names.map(chip)}</div>
      </div>
    ));
  }
  return <div className="chips">{options.map((o) => chip(typeof o === "string" ? o : o.name))}</div>;
}

/** Free-text list input (e.g. open positions): type and press Enter. */
export function ListInput({ value = [], onChange, placeholder, max = 8 }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim();
    if (t && !value.includes(t) && value.length < max) onChange([...value, t]);
    setText("");
  };
  return (
    <div className="stack-sm">
      <div className="row">
        <input className="input" value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <Button type="button" onClick={add} disabled={!text.trim() || value.length >= max}>Add</Button>
      </div>
      {value.length > 0 && (
        <div className="chips">
          {value.map((v) => (
            <span key={v} className="chip active">
              {v}
              <X style={{ cursor: "pointer" }} aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* Identity ---------------------------------------------------------------- */
export function Avatar({ user, size = 36 }) {
  const [broken, setBroken] = useState(false);
  if (!user) return null;
  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.38), background: user.avatarColor || "var(--brand)" };
  return (
    <span className="avatar" style={style} title={user.name}>
      {user.avatarUrl && !broken ? <img src={user.avatarUrl} alt="" onError={() => setBroken(true)} /> : initials(user.name)}
    </span>
  );
}

export function AvatarStack({ users = [], max = 4, size = 28 }) {
  return (
    <div className="avatar-stack">
      {users.slice(0, max).map((u) => <Avatar key={u.id} user={u} size={size} />)}
      {users.length > max && (
        <span className="avatar" style={{ width: size, height: size, fontSize: 11, background: "var(--surface-2)", color: "var(--text-2)" }}>
          +{users.length - max}
        </span>
      )}
    </div>
  );
}

export function LogoTile({ name, color, size = 40 }) {
  return (
    <span className="logo-tile" style={{ width: size, height: size, background: color || "var(--brand)", fontSize: size * 0.4, borderRadius: size * 0.26 }}>
      {initials(name)}
    </span>
  );
}

/* Status ------------------------------------------------------------------ */
const STATUS_TONES = {
  pending: "warning", accepted: "success", rejected: "danger", withdrawn: "plain",
  Planning: "info", "In Progress": "brand", "On Hold": "warning", Completed: "success",
  "Not Started": "plain", High: "danger", Medium: "warning", Low: "info",
  Idea: "plain", Prototype: "info", MVP: "brand", Launched: "success", Scaling: "success",
};
export function StatusBadge({ status, label }) {
  const tone = STATUS_TONES[status] ?? "plain";
  const text = label ?? (typeof status === "string" ? status.charAt(0).toUpperCase() + status.slice(1) : status);
  return <span className={`badge ${tone === "plain" ? "" : `badge-${tone}`}`}>{text}</span>;
}

export function ProgressBar({ value, tone }) {
  return (
    <div className={`progress ${tone ?? ""}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.span initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value))}%` }} transition={{ duration: 0.9, ease: easeOut }} />
    </div>
  );
}

export function MatchRing({ score, size = 44 }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "var(--success)" : score >= 55 ? "var(--brand)" : "var(--warning)";
  return (
    <div className="match-ring" title={`${score}% compatibility`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth="4" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 1.1, ease: easeOut, delay: 0.15 }} />
      </svg>
      <span className="value" style={{ fontSize: size < 40 ? 10 : 12 }}>{score}</span>
    </div>
  );
}

/* Layout pieces ----------------------------------------------------------- */
export function PageHeader({ title, description, actions, back }) {
  return (
    <>
      {back && <Link className="back-link" to={back.to}><ArrowLeft /> {back.label}</Link>}
      <div className="page-header">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: easeOut }}>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </motion.div>
        {actions && (
          <motion.div className="page-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: easeOut, delay: 0.08 }}>
            {actions}
          </motion.div>
        )}
      </div>
    </>
  );
}

export function StatCard({ label, value, icon: Icon, foot, tone }) {
  const tones = {
    success: { background: "var(--accent-soft)", color: "var(--accent-text)" },
    warning: { background: "var(--warning-soft)", color: "var(--warning)" },
    info: { background: "var(--violet-soft)", color: "var(--violet-text)" },
  };
  const glow = tones[tone]?.background ?? "var(--brand-soft)";
  return (
    <motion.div className="card stat" style={{ "--stat-glow": glow }}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} whileHover={{ x: -3, y: -3 }}
      transition={{ duration: 0.4, ease: easeOut }}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && <span className="stat-icon" style={tones[tone]}><Icon /></span>}
      </div>
      <div className="stat-value"><CountUp value={value} /></div>
      {foot && <div className="stat-foot">{foot}</div>}
    </motion.div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  const id = useId();
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`tab ${value === t.value ? "active" : ""}`} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && <span className="count">{t.count}</span>}
          {value === t.value && <motion.span layoutId={`tab-${id}`} className="tab-underline" transition={spring} />}
        </button>
      ))}
    </div>
  );
}

/** Pill-style toggle group. `options` is an array of { value, label }. */
export function Segmented({ options, value, onChange, style, label }) {
  const id = useId();
  return (
    <div className="segmented" style={style} role="group" aria-label={label}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button key={o.value} type="button" className={active ? "active" : ""} aria-pressed={active} onClick={() => onChange(o.value)}>
            {active && <motion.span layoutId={`seg-${id}`} className="seg-pill" transition={spring} />}
            <span className="seg-label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && (
        <motion.div className="empty-icon" initial={{ scale: 0.6, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}>
          <Icon />
        </motion.div>
      )}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Loader({ label = "Loading" }) {
  return (
    <div className="center-fill" aria-busy="true">
      <div className="spinner lg" role="status" aria-label={label} />
    </div>
  );
}

export function SkeletonCards({ count = 6, height = 210 }) {
  return (
    <div className="grid grid-cards">
      {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" style={{ height }} />)}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="card">
      <EmptyState icon={AlertCircle} title="Couldn't load this" action={onRetry && <Button onClick={() => onRetry()}>Try again</Button>}>
        {error?.message || "Something went wrong."}
      </EmptyState>
    </div>
  );
}

export function Alert({ type = "error", children }) {
  return <div className={`alert alert-${type}`}><AlertCircle /><div>{children}</div></div>;
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <span className="small muted">Page {page} of {totalPages}</span>
      <Button size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next <ChevronRight /></Button>
    </nav>
  );
}

/* Overlays ---------------------------------------------------------------- */
export function Modal({ open, onClose, title, description, children, footer, size }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("input, textarea, select, button:not(.icon-btn)")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="modal" className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <motion.div className={`modal ${size ?? ""}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}
            initial={{ opacity: 0, y: 28, scale: 0.95, rotate: -1 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }} transition={{ type: "spring", stiffness: 380, damping: 30 }}>
            <div className="modal-header">
              <div>
                <h2>{title}</h2>
                {description && <p className="muted small">{description}</p>}
              </div>
              <IconButton label="Close" icon={X} size="sm" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", danger, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </>}>
      <p className="muted">{children}</p>
    </Modal>
  );
}

/** Dropdown menu. `trigger` receives { open, toggle }. */
export function Menu({ trigger, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, open, () => setOpen(false));
  return (
    <div className="menu-wrap" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div className="menu" role="menu" onClick={() => setOpen(false)}
            initial={{ opacity: 0, scale: 0.92, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
