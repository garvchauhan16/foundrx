import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

const STEPS = [
  { title: "Welcome to FOUNDRX", text: "A 60-second tour of where everything lives. You can replay it any time from the ? menu." },
  { sel: '[data-tour="journey"]', title: "Your founder journey", text: "Five stages from profile to shipping. Click any stage to see what it takes and jump straight to it.", place: "bottom" },
  { sel: '[data-tour="deck"]', title: "Swipe to discover", text: "Drag a card right to connect (with a note), left to skip. Every card explains why you'd fit.", place: "left" },
  { sel: '[data-tour="search"]', title: "Press ⌘K anywhere", text: "Jump to any page, run an action, or find a builder or startup without touching the sidebar.", place: "bottom" },
  { sel: '[data-tour="nav-builders"]', title: "Builders", text: "Everyone ranked by how well you'd work together. Compare two people side by side, or save them for later.", place: "right" },
  { sel: '[data-tour="nav-startups"]', title: "Startups", text: "Each listing shows how well your skills fit and which roles are open.", place: "right" },
  { sel: '[data-tour="nav-saved"]', title: "Saved", text: "Your shortlist of builders and startups. Tap the heart on any card.", place: "right" },
  { sel: '[data-tour="nav-milestones"]', title: "Milestones board", text: "Drag cards between Not Started, In Progress and Completed. Projects can start from a template.", place: "right" },
  { sel: '[data-tour="nav-toolkit"]', title: "Founder toolkit", text: "An equity-split calculator, a first-call question kit and a founder-type quiz. Use them before you commit.", place: "right" },
];

const PAD = 8;
const CARD_W = 340;

export default function Tour({ open, onClose }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [steps, setSteps] = useState(STEPS);

  // Drop steps whose target isn't on screen (e.g. the sidebar on a phone).
  useEffect(() => {
    if (!open) return;
    setI(0);
    setSteps(STEPS.filter((s) => !s.sel || document.querySelector(s.sel)?.getClientRects().length));
  }, [open]);

  const step = steps[i];

  const measure = useCallback(() => {
    if (!step?.sel) return setRect(null);
    const el = document.querySelector(step.sel);
    if (!el) return setRect(null);
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect();
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  useLayoutEffect(() => { if (open) measure(); }, [open, measure]);
  useEffect(() => {
    if (!open) return undefined;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, measure]);

  const next = () => (i < steps.length - 1 ? setI(i + 1) : onClose());
  const prev = () => setI(Math.max(0, i - 1));
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open || !step) return null;

  // Place the card beside the highlighted element, falling back to whatever side has room.
  let cardStyle = { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
  if (rect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fitsRight = rect.left + rect.width + CARD_W + 24 < vw;
    const fitsLeft = rect.left - CARD_W - 24 > 0;
    const side = step.place === "right" && fitsRight ? "right" : step.place === "left" && fitsLeft ? "left" : fitsRight && rect.width < vw / 2 ? "right" : "bottom";
    if (side === "right") cardStyle = { left: rect.left + rect.width + 16, top: Math.min(Math.max(16, rect.top), vh - 260), transform: "none" };
    else if (side === "left") cardStyle = { left: rect.left - CARD_W - 16, top: Math.min(Math.max(16, rect.top), vh - 260), transform: "none" };
    else cardStyle = { left: Math.min(Math.max(16, rect.left), vw - CARD_W - 16), top: Math.min(rect.top + rect.height + 16, vh - 250), transform: "none" };
  }

  return createPortal(
    <div className="tour" role="dialog" aria-modal="true" aria-label="Product tour">
      {rect ? (
        <motion.div className="tour-spot" initial={false} animate={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} transition={{ type: "spring", stiffness: 260, damping: 30 }} />
      ) : <div className="tour-dim" />}
      <AnimatePresence mode="wait">
        <motion.div key={i} className="tour-card" style={{ ...cardStyle, width: CARD_W }} initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }}>
          <button className="icon-btn sm tour-x" onClick={onClose} aria-label="Close tour"><X /></button>
          <div className="mono tiny subtle" style={{ textTransform: "uppercase", letterSpacing: "0.1em" }}>{i + 1} of {steps.length}</div>
          <h3 className="mt-1">{step.title}</h3>
          <p className="small muted mt-1">{step.text}</p>
          <div className="between mt-4">
            <div className="tour-dots">{steps.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
            <div className="row">
              {i > 0 ? <button className="btn btn-ghost btn-sm" onClick={prev}><ArrowLeft /> Back</button> : <button className="btn btn-ghost btn-sm" onClick={onClose}>Skip</button>}
              <button className="btn btn-primary btn-sm" onClick={next}>{i === steps.length - 1 ? "Done" : "Next"} {i < steps.length - 1 && <ArrowRight />}</button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body
  );
}
