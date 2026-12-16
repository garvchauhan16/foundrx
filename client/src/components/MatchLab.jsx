import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { Avatar, MatchRing, Segmented } from "./ui.jsx";
import Radar, { RadarLegend } from "./Radar.jsx";
import { CATEGORIES, CATEGORY_COLORS } from "../lib/skills.js";
import { spring } from "./motion.jsx";

const INTERESTS = ["AI", "EdTech", "FinTech", "SaaS", "HealthTech"];
const WHEN = ["Full-time", "Part-time", "Weekends"];

// A small made-up pool so signed-out visitors can play with matching before they sign up.
const POOL = [
  { id: 1, name: "Alex Rivera", role: "Full-stack Engineer", college: "IIT Delhi", color: "#0ea5e9", areas: ["Engineering"], interests: ["AI", "SaaS"], when: "Full-time" },
  { id: 2, name: "Priya Sharma", role: "Product Designer", college: "NID Ahmedabad", color: "#ec4899", areas: ["Design", "Product"], interests: ["EdTech", "HealthTech"], when: "Part-time" },
  { id: 3, name: "Rohan Mehta", role: "ML Engineer", college: "BITS Pilani", color: "#16a34a", areas: ["Engineering"], interests: ["AI", "EdTech"], when: "Weekends" },
  { id: 4, name: "Sara Khan", role: "Growth Marketer", college: "SRCC Delhi", color: "#f59e0b", areas: ["Marketing", "Business"], interests: ["EdTech", "SaaS"], when: "Part-time" },
  { id: 5, name: "Kabir Singh", role: "Business Developer", college: "Chitkara University", color: "#7c3aed", areas: ["Business"], interests: ["FinTech", "SaaS"], when: "Part-time" },
  { id: 6, name: "Meera Iyer", role: "Mobile Developer", college: "VIT Vellore", color: "#14b8a6", areas: ["Engineering", "Design"], interests: ["HealthTech", "FinTech"], when: "Full-time" },
  { id: 7, name: "Arjun Nair", role: "Finance & Operations", college: "IIM Indore", color: "#64748b", areas: ["Business"], interests: ["FinTech", "SaaS"], when: "Weekends" },
];

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function rate(p, me) {
  const missing = CATEGORIES.filter((c) => !me.areas.includes(c));
  const fills = p.areas.filter((a) => missing.includes(a));
  const shared = p.interests.filter((i) => me.interests.includes(i));
  const sameTime = p.when === me.when;
  const overlapOnly = p.areas.every((a) => me.areas.includes(a));
  const score = Math.max(31, Math.min(97, 38 + fills.length * 17 + shared.length * 12 + (sameTime ? 9 : 0) - (overlapOnly ? 6 : 0)));
  const reasons = [];
  if (shared.length) reasons.push(`You both care about ${shared.join(" and ")}`);
  reasons.push(fills.length ? `Brings ${fills.join(" and ").toLowerCase()} skills you don't have` : "Similar skills to yours");
  if (sameTime) reasons.push(`Same availability (${p.when.toLowerCase()})`);
  return { score, reasons, fills };
}

/** Pick what you bring and what you care about; the sample builders re-rank live. */
export default function MatchLab() {
  const [areas, setAreas] = useState(["Business"]);
  const [interests, setInterests] = useState(["SaaS"]);
  const [when, setWhen] = useState("Part-time");

  const ranked = useMemo(() => {
    const me = { areas, interests, when };
    return POOL.map((p) => ({ ...p, ...rate(p, me) })).sort((a, b) => b.score - a.score).slice(0, 5);
  }, [areas, interests, when]);

  const top = ranked[0];
  const mine = CATEGORIES.map((c) => (areas.includes(c) ? 1 : 0));
  const combined = CATEGORIES.map((c) => (areas.includes(c) || top.areas.includes(c) ? 1 : 0));

  return (
    <div className="lab">
      <div className="lab-controls">
        <div>
          <div className="lab-label">I bring…</div>
          <div className="lab-chips">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className={`lab-chip ${areas.includes(c) ? "on" : ""}`} style={{ "--c": CATEGORY_COLORS[c] }}
                aria-pressed={areas.includes(c)} onClick={() => setAreas(toggle(areas, c))}>{c}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="lab-label">I care about…</div>
          <div className="lab-chips">
            {INTERESTS.map((i) => (
              <button key={i} type="button" className={`lab-chip ${interests.includes(i) ? "on" : ""}`} aria-pressed={interests.includes(i)} onClick={() => setInterests(toggle(interests, i))}>{i}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="lab-label">I can give…</div>
          <Segmented label="Availability" value={when} onChange={setWhen} options={WHEN.map((w) => ({ value: w, label: w }))} />
        </div>
        <div className="lab-radar">
          <Radar size={250} series={[
            { label: "You", values: mine, color: "#8d8270", fill: false, dashed: true },
            { label: `You + ${top.name.split(" ")[0]}`, values: combined, color: "#7a5cff" },
          ]} />
          <RadarLegend series={[{ label: "You", color: "#8d8270", dashed: true }, { label: `You + ${top.name.split(" ")[0]}`, color: "#7a5cff" }]} />
        </div>
      </div>

      <div className="lab-results">
        <div className="lab-results-head"><Sparkles /> Your top matches <span>(sample profiles)</span></div>
        <LayoutGroup>
          <ul>
            {ranked.map((p, i) => (
              <motion.li key={p.id} layout transition={spring} className={`lab-card ${i === 0 ? "best" : ""}`}>
                {i === 0 && <span className="lab-flag"><Trophy /> Best match</span>}
                <Avatar user={{ name: p.name, avatarColor: p.color }} size={44} />
                <div className="grow">
                  <div className="strong">{p.name}</div>
                  <div className="tiny muted truncate">{p.role} · {p.college}</div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={p.reasons.join("|")} className="lab-reason" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                      {p.reasons[0]}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <MatchRing key={p.score} score={p.score} size={46} />
              </motion.li>
            ))}
          </ul>
        </LayoutGroup>
        <Link to="/register" className="btn btn-primary lab-cta">Get matched with real builders <ArrowRight /></Link>
      </div>
    </div>
  );
}
