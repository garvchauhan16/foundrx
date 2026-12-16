import { useRef, useState } from "react";
import { Link } from "react-router";
import { LayoutGroup, motion } from "motion/react";
import { CalendarDays, ChevronRight, ChevronLeft, GripVertical } from "lucide-react";
import { daysUntil, dueLabel } from "../lib/format.js";
import { Avatar } from "./ui.jsx";
import { spring } from "./motion.jsx";

const COLUMNS = [
  { status: "Not Started", label: "To do", color: "var(--text-3)" },
  { status: "In Progress", label: "In progress", color: "var(--warning)" },
  { status: "Completed", label: "Done", color: "var(--success)" },
];
const PRIORITY_COLOR = { High: "var(--danger)", Medium: "var(--warning)", Low: "var(--info)" };

/** Drag cards between columns to change their status. Arrow buttons do the same for keyboard users. */
export default function Board({ milestones, onMove, onEdit }) {
  const [hover, setHover] = useState(null);
  const [dragging, setDragging] = useState(null);
  const moved = useRef(false);

  const columnAt = (point) => {
    const els = document.elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY);
    return els.find((el) => el.dataset?.col)?.dataset.col ?? null;
  };

  return (
    <LayoutGroup>
      <div className="board">
        {COLUMNS.map((col, ci) => {
          const items = milestones.filter((m) => m.status === col.status);
          return (
            <div key={col.status} data-col={col.status} className={`board-col ${hover === col.status && dragging && dragging.status !== col.status ? "drop" : ""}`}>
              <div className="board-head"><i style={{ background: col.color }} /><b>{col.label}</b><span className="mono tiny">{items.length}</span></div>
              <div className="board-body">
                {items.map((m) => {
                  const done = m.status === "Completed";
                  const overdue = !done && m.dueDate && daysUntil(m.dueDate) < 0;
                  return (
                    <motion.div key={m.id} layout layoutId={`ms-${m.id}`} className={`board-card ${dragging?.id === m.id ? "dragging" : ""}`}
                      drag dragSnapToOrigin dragElastic={0.15} dragMomentum={false} whileDrag={{ scale: 1.04, rotate: 1.5, zIndex: 60 }}
                      transition={spring}
                      onDragStart={() => { moved.current = true; setDragging(m); }}
                      onDrag={(_, info) => setHover(columnAt(info.point))}
                      onDragEnd={(_, info) => {
                        const target = columnAt(info.point);
                        setHover(null); setDragging(null);
                        if (target && target !== m.status) onMove(m, target);
                        setTimeout(() => { moved.current = false; }, 0);
                      }}
                      onClick={() => { if (!moved.current) onEdit(m); }}>
                      <div className="row" style={{ gap: 6 }}>
                        <i className="prio" style={{ background: PRIORITY_COLOR[m.priority] }} title={`${m.priority} priority`} />
                        <span className={`strong small grow ${done ? "ms-title done" : ""}`}>{m.title}</span>
                        <GripVertical className="grip" />
                      </div>
                      <div className="tiny muted row" style={{ gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                        <Link to={`/projects/${m.projectId}`} onClick={(e) => e.stopPropagation()} className="truncate" style={{ maxWidth: 140 }}>{m.projectName}</Link>
                        {m.dueDate && <span className={`due ${overdue ? "overdue" : ""}`}><CalendarDays />{done ? "Done" : dueLabel(m.dueDate)}</span>}
                      </div>
                      <div className="between" style={{ marginTop: 8 }}>
                        {m.assignee ? <Avatar user={m.assignee} size={22} /> : <span />}
                        <span className="board-move">
                          {ci > 0 && <button aria-label={`Move to ${COLUMNS[ci - 1].label}`} onClick={(e) => { e.stopPropagation(); onMove(m, COLUMNS[ci - 1].status); }}><ChevronLeft /></button>}
                          {ci < COLUMNS.length - 1 && <button aria-label={`Move to ${COLUMNS[ci + 1].label}`} onClick={(e) => { e.stopPropagation(); onMove(m, COLUMNS[ci + 1].status); }}><ChevronRight /></button>}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
                {items.length === 0 && <div className="board-empty">{dragging ? "Drop here" : "Nothing here"}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
