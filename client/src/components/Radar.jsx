import { motion } from "motion/react";
import { CATEGORIES } from "../lib/skills.js";
import { easeOut } from "./motion.jsx";

/**
 * Radar chart. `series` = [{ label, values: [0..1 per axis], color, fill?: boolean, dashed?: boolean }].
 * Polygons are drawn as paths so Motion can morph between values and grow them from the centre.
 */
export default function Radar({ axes = CATEGORIES, series, size = 260, rings = 3 }) {
  const c = size / 2;
  const r = size / 2 - 38;
  const n = axes.length;
  const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const point = (i, v) => [c + Math.cos(angle(i)) * r * v, c + Math.sin(angle(i)) * r * v];
  const path = (values) => values.map((v, i) => `${i ? "L" : "M"}${point(i, Math.max(0.04, v)).join(" ")}`).join(" ") + "Z";
  const flat = path(axes.map(() => 0.04));

  return (
    <svg className="radar" viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img"
      aria-label={`Skill radar: ${series.map((s) => s.label).join(", ")}`}>
      {Array.from({ length: rings }, (_, k) => {
        const v = (k + 1) / rings;
        return <path key={k} d={path(axes.map(() => v))} className="radar-ring" />;
      })}
      {axes.map((a, i) => {
        const [x, y] = point(i, 1);
        const [lx, ly] = point(i, 1.22);
        return (
          <g key={a}>
            <line x1={c} y1={c} x2={x} y2={y} className="radar-axis" />
            <text x={lx} y={ly} className="radar-label" textAnchor={Math.abs(lx - c) < 6 ? "middle" : lx > c ? "start" : "end"} dominantBaseline="middle">{a}</text>
          </g>
        );
      })}
      {series.map((s, si) => (
        <motion.path key={s.label} d={path(s.values)} initial={{ d: flat, opacity: 0 }} animate={{ d: path(s.values), opacity: 1 }}
          transition={{ duration: 0.9, ease: easeOut, delay: si * 0.12 }}
          fill={s.fill === false ? "none" : s.color} fillOpacity={s.fill === false ? 0 : 0.18}
          stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeDasharray={s.dashed ? "5 4" : undefined} />
      ))}
      {series.map((s) => s.values.map((v, i) => {
        if (s.fill === false && s.dashed) return null;
        const [x, y] = point(i, Math.max(0.04, v));
        return <motion.circle key={`${s.label}-${i}`} cx={x} cy={y} r={3} fill={s.color} initial={{ opacity: 0 }} animate={{ opacity: v > 0 ? 1 : 0 }} transition={{ delay: 0.6 }} />;
      }))}
    </svg>
  );
}

export function RadarLegend({ series }) {
  return (
    <div className="radar-legend">
      {series.map((s) => (
        <span key={s.label}><i style={{ background: s.color, ...(s.dashed ? { background: "none", border: `2px dashed ${s.color}` } : {}) }} />{s.label}</span>
      ))}
    </div>
  );
}
