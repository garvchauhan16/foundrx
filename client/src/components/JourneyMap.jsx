import { useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { easeOut, spring } from "./motion.jsx";

/** The five-stage founder journey. Click a stage to see what it takes and jump straight to it. */
export default function JourneyMap({ steps, current, finished }) {
  const [open, setOpen] = useState(current);
  const sel = steps[open];
  const progress = finished ? 100 : (current / (steps.length - 1)) * 100;

  return (
    <div className="journey" data-tour="journey">
      <div className="journey-track">
        <div className="journey-line"><motion.i initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1.1, ease: easeOut, delay: 0.2 }} /></div>
        {steps.map((s, i) => {
          const Icon = s.icon;
          const state = s.isDone ? "done" : i === current ? "current" : "todo";
          return (
            <button key={s.key} className={`journey-node ${state} ${open === i ? "open" : ""}`} onClick={() => setOpen(i)} aria-expanded={open === i} aria-label={`${s.title}: ${s.isDone ? "done" : i === current ? "in progress" : "not started"}`}>
              <motion.span className="journey-dot" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, delay: 0.1 + i * 0.09 }} whileHover={{ scale: 1.12, rotate: -4 }}>
                {s.isDone ? <Check /> : <Icon />}
                {state === "current" && <i className="pulse" />}
              </motion.span>
              <span className="journey-label">{s.title}</span>
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={sel.key} className="journey-detail" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          <div className="grow">
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontFamily: "var(--font-display)", fontSize: 16 }}>{sel.blurb}</strong>
              <span className={`badge ${sel.isDone ? "badge-success" : open === current ? "badge-brand" : ""}`}>{sel.isDone ? "Done" : sel.progressText}</span>
            </div>
            <p className="small muted mt-1">{sel.detail}</p>
          </div>
          {!sel.isDone && <Link to={sel.cta.to} className="btn btn-primary btn-sm">{sel.cta.label} <ArrowRight /></Link>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
