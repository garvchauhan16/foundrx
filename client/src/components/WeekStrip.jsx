import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { dueLabel } from "../lib/format.js";
import { StatusBadge } from "./ui.jsx";
import { spring } from "./motion.jsx";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const PRIORITY_COLOR = { High: "var(--danger)", Medium: "var(--warning)", Low: "var(--info)" };

/** The next seven days at a glance. Pick a day to see what's due. */
export default function WeekStrip({ milestones }) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d;
  }), []);
  const [sel, setSel] = useState(0);
  const open = milestones.filter((m) => m.status !== "Completed" && m.dueDate);
  const overdue = open.filter((m) => m.dueDate < iso(days[0]));
  const dueOn = (d) => open.filter((m) => m.dueDate === iso(d));
  const list = sel === -1 ? overdue : dueOn(days[sel]);

  return (
    <div className="week">
      <div className="week-days">
        {days.map((d, i) => {
          const items = dueOn(d);
          return (
            <button key={i} className={`week-day ${sel === i ? "on" : ""} ${i === 0 ? "today" : ""}`} onClick={() => setSel(i)} aria-pressed={sel === i}>
              {sel === i && <motion.span layoutId="week-pill" className="week-pill" transition={spring} />}
              <span className="week-dow">{i === 0 ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
              <span className="week-num">{d.getDate()}</span>
              <span className="week-dots">{items.slice(0, 3).map((m) => <i key={m.id} style={{ background: PRIORITY_COLOR[m.priority] }} />)}</span>
            </button>
          );
        })}
      </div>
      {overdue.length > 0 && (
        <button className={`week-overdue ${sel === -1 ? "on" : ""}`} onClick={() => setSel(sel === -1 ? 0 : -1)}>
          {overdue.length} overdue {sel === -1 ? "· showing" : "· show"}
        </button>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={sel} className="week-list" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {list.length ? list.map((m) => (
            <Link key={m.id} to={`/projects/${m.projectId}`} className="week-item">
              <i style={{ background: PRIORITY_COLOR[m.priority] }} />
              <div className="grow"><div className="strong small truncate">{m.title}</div><div className="tiny muted truncate">{m.projectName} · {dueLabel(m.dueDate)}</div></div>
              <StatusBadge status={m.status} />
            </Link>
          )) : <p className="small muted" style={{ padding: "10px 2px" }}>{sel === -1 ? "Nothing overdue." : "Nothing due this day. A good day to plan ahead."}</p>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
