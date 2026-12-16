import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import {
  Search, CornerDownLeft, LayoutDashboard, Users, Rocket, Heart, UserPlus, MessageSquare, Send, UsersRound, FolderKanban,
  ListChecks, BarChart3, Wrench, Plus, Moon, Compass, User, Settings, Bell,
} from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useDebounce } from "../hooks/index.js";
import { Avatar, LogoTile } from "./ui.jsx";

const PAGES = [
  ["Dashboard", "/dashboard", LayoutDashboard], ["Builders", "/builders", Users], ["Startups", "/startups", Rocket], ["Saved", "/saved", Heart],
  ["Connections", "/connections", UserPlus], ["Messages", "/messages", MessageSquare], ["Applications", "/applications", Send], ["My Teams", "/team", UsersRound],
  ["Projects", "/projects", FolderKanban], ["Milestones", "/milestones", ListChecks], ["Analytics", "/analytics", BarChart3], ["Toolkit", "/toolkit", Wrench],
  ["Notifications", "/notifications", Bell], ["My profile", "/profile", User], ["Settings", "/settings", Settings],
];

/** ⌘K / Ctrl+K: jump to any page, run an action, or find a builder or startup. */
export default function CommandPalette({ open, onClose, onTour }) {
  const navigate = useNavigate();
  const { toggleTheme } = useApp();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [people, setPeople] = useState([]);
  const [startups, setStartups] = useState([]);
  const dq = useDebounce(q.trim(), 200);
  const listRef = useRef(null);

  useEffect(() => { if (open) { setQ(""); setActive(0); } }, [open]);

  useEffect(() => {
    if (!open || dq.length < 2) { setPeople([]); setStartups([]); return undefined; }
    let live = true;
    Promise.all([
      api.get("/builders", { search: dq, limit: 4 }).catch(() => ({ builders: [] })),
      api.get("/startups", { search: dq, limit: 3 }).catch(() => ({ startups: [] })),
    ]).then(([b, s]) => { if (live) { setPeople(b.builders); setStartups(s.startups); } });
    return () => { live = false; };
  }, [dq, open]);

  const go = (to) => () => { onClose(); navigate(to); };
  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const actions = [
      { group: "Actions", label: "New startup", icon: Plus, run: go("/startups/new") },
      { group: "Actions", label: "New project", icon: Plus, run: go("/projects?new=1") },
      { group: "Actions", label: "Toggle light / dark theme", icon: Moon, run: () => { onClose(); toggleTheme(); } },
      { group: "Actions", label: "Take the product tour", icon: Compass, run: () => { onClose(); onTour(); } },
    ];
    const pages = PAGES.map(([label, to, icon]) => ({ group: "Go to", label, icon, run: go(to) }));
    const match = (i) => !term || i.label.toLowerCase().includes(term);
    return [
      ...pages.filter(match), ...actions.filter(match),
      ...people.map((b) => ({ group: "Builders", label: b.name, sub: b.headline, avatar: b, run: go(`/builders/${b.id}`) })),
      ...startups.map((s) => ({ group: "Startups", label: s.name, sub: s.tagline, logo: s, run: go(`/startups/${s.id}`) })),
      ...(term.length >= 2 ? [{ group: "Search", label: `Search builders for "${q.trim()}"`, icon: Search, run: go(`/builders?search=${encodeURIComponent(q.trim())}`) }] : []),
    ];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, people, startups]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => { listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  function onKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); items[active]?.run(); }
    else if (e.key === "Escape") onClose();
  }

  let lastGroup = null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="palette-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div className="palette" role="dialog" aria-modal="true" aria-label="Command palette"
            initial={{ opacity: 0, y: -18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}>
            <div className="palette-input">
              <Search />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search pages, builders, startups, or type a command…" aria-label="Command" />
              <kbd>esc</kbd>
            </div>
            <div className="palette-list" ref={listRef}>
              {items.length === 0 && <p className="small muted" style={{ padding: 18 }}>No results. Try a name, skill or page.</p>}
              {items.map((it, i) => {
                const header = it.group !== lastGroup ? it.group : null;
                lastGroup = it.group;
                const Icon = it.icon;
                return (
                  <div key={`${it.group}-${it.label}-${i}`}>
                    {header && <div className="palette-group">{header}</div>}
                    <button data-i={i} className={`palette-item ${i === active ? "on" : ""}`} onMouseMove={() => setActive(i)} onClick={it.run}>
                      {it.avatar ? <Avatar user={it.avatar} size={28} /> : it.logo ? <LogoTile name={it.logo.name} color={it.logo.logoColor} size={28} /> : <span className="palette-icon"><Icon /></span>}
                      <span className="grow truncate">{it.label}{it.sub && <span className="muted small"> · {it.sub}</span>}</span>
                      {i === active && <CornerDownLeft className="palette-enter" />}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
