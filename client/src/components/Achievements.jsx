import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { easeOut } from "./motion.jsx";

/** Badge grid. Unlocked badges glow; locked ones show how far along you are. */
export default function Achievements({ items }) {
  return (
    <div className="ach-grid">
      {items.map((a, i) => {
        const Icon = a.icon;
        const pct = Math.min(100, Math.round((a.value / a.goal) * 100));
        return (
          <motion.div key={a.key} className={`ach ${a.done ? "on" : ""}`} title={a.text}
            initial={{ opacity: 0, y: 12, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease: easeOut, delay: 0.05 * i }}
            whileHover={{ y: -4, rotate: a.done ? -2 : 0 }}>
            <span className="ach-icon">{a.done ? <Icon /> : <Lock />}</span>
            <div className="ach-title">{a.title}</div>
            <div className="ach-text">{a.done ? "Unlocked" : a.text}</div>
            {!a.done && <div className="ach-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: easeOut, delay: 0.2 + 0.05 * i }} /></div>}
          </motion.div>
        );
      })}
    </div>
  );
}
