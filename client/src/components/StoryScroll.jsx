import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { Check, Circle } from "lucide-react";
import { Avatar, AvatarStack, LogoTile, MatchRing } from "./ui.jsx";
import { easeOut } from "./motion.jsx";

const STEPS = [
  { key: "profile", when: "Day 1", title: "Tell us what you bring", text: "Add your skills, the problems you care about and how much time you can give. Two minutes, and your profile does the networking for you." },
  { key: "match", when: "Day 2", title: "See who fits, and why", text: "Builders are ranked by compatibility. Every match explains itself: shared interests, skills you lack, matching availability." },
  { key: "team", when: "Day 4", title: "Form your founding team", text: "Connect with a note, invite people to your startup, review applications and fill the roles you need." },
  { key: "ship", when: "Week 3", title: "Plan, build and ship", text: "Break the MVP into milestones, drag cards across the board and watch progress update as your team ships." },
];

const pop = (i) => ({ initial: { opacity: 0, y: 14, scale: 0.94 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.4, ease: easeOut, delay: 0.08 * i } });

function ProfileScene() {
  return (
    <div className="scene">
      <div className="row" style={{ gap: 12 }}>
        <Avatar user={{ name: "You", avatarColor: "#7a5cff" }} size={52} />
        <div className="grow"><div className="strong">Your profile</div><div className="small muted">Business · IIM Indore</div></div>
        <span className="badge badge-brand">88%</span>
      </div>
      <div className="scene-label">Skills</div>
      <div className="row-wrap">
        {["Go-to-market", "Fundraising", "Sales", "Finance"].map((s, i) => <motion.span key={s} className="tag shared" {...pop(i)}>{s}</motion.span>)}
      </div>
      <div className="scene-label">Interests</div>
      <div className="row-wrap">
        {["SaaS", "FinTech", "AI"].map((s, i) => <motion.span key={s} className="chip active" {...pop(i + 4)}>{s}</motion.span>)}
      </div>
      <div className="scene-label">Availability</div>
      <motion.div className="badge badge-success" {...pop(7)}>Part-time</motion.div>
      <div className="progress" style={{ marginTop: 18 }}><motion.span initial={{ width: 0 }} animate={{ width: "88%" }} transition={{ duration: 1, ease: easeOut, delay: 0.3 }} /></div>
    </div>
  );
}

function MatchScene() {
  const list = [
    ["Alex Rivera", "Full-stack Engineer", "#0ea5e9", 92, "Brings engineering skills you don't have"],
    ["Priya Sharma", "Product Designer", "#ec4899", 81, "You both care about EdTech"],
    ["Rohan Mehta", "ML Engineer", "#16a34a", 74, "Same availability (part-time)"],
  ];
  return (
    <div className="scene stack-sm">
      {list.map(([name, role, color, score, why], i) => (
        <motion.div key={name} className="scene-row" {...pop(i)}>
          <Avatar user={{ name, avatarColor: color }} size={42} />
          <div className="grow"><div className="strong small">{name}</div><div className="tiny muted">{role}</div><div className="tiny" style={{ color: "var(--success)", marginTop: 2 }}>{why}</div></div>
          <MatchRing score={score} size={44} />
        </motion.div>
      ))}
    </div>
  );
}

function TeamScene() {
  const team = [{ id: 1, name: "You", avatarColor: "#7a5cff" }, { id: 2, name: "Alex Rivera", avatarColor: "#0ea5e9" }, { id: 3, name: "Priya Sharma", avatarColor: "#ec4899" }];
  return (
    <div className="scene">
      <div className="row" style={{ gap: 12 }}>
        <LogoTile name="StudySync" color="#4f46e5" size={46} />
        <div className="grow"><div className="strong">StudySync</div><div className="small muted">EdTech · MVP stage</div></div>
        <AvatarStack users={team} size={30} />
      </div>
      <div className="scene-label">Roles</div>
      <div className="stack-sm">
        {[["CEO (you)", true], ["Technical co-founder", true], ["Product designer", true], ["Growth lead", false]].map(([role, filled], i) => (
          <motion.div key={role} className={`scene-role ${filled ? "filled" : ""}`} {...pop(i)}>
            <span>{filled ? <Check /> : <Circle />}</span>{role}<em>{filled ? "Filled" : "Open"}</em>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ShipScene() {
  const items = ["Interview 15 users", "Design key screens", "Build the core feature", "Closed beta", "Launch"];
  const [done, setDone] = useState(0);
  // Tick the milestones off one by one, pause on "all done", then start over.
  useEffect(() => {
    const id = setTimeout(() => setDone((d) => (d >= items.length ? 0 : d + 1)), done >= items.length ? 1800 : 900);
    return () => clearTimeout(id);
  }, [done, items.length]);
  return (
    <div className="scene">
      <div className="between"><div className="strong">StudySync MVP</div><span className="badge badge-brand">{Math.round((done / items.length) * 100)}%</span></div>
      <div className="progress" style={{ margin: "10px 0 16px" }}><motion.span animate={{ width: `${(done / items.length) * 100}%` }} transition={{ duration: 0.5, ease: easeOut }} /></div>
      <div className="stack-sm">
        {items.map((t, i) => (
          <motion.div key={t} className={`scene-check ${i < done ? "done" : ""}`} {...pop(i)}>
            <span>{i < done && <Check />}</span>{t}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const SCENES = { profile: ProfileScene, match: MatchScene, team: TeamScene, ship: ShipScene };

/** Scroll-driven walkthrough: the stage stays put while the steps and the product mock-up change as you scroll. */
export default function StoryScroll() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const rail = useSpring(scrollYProgress, { stiffness: 140, damping: 26 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (window.matchMedia("(max-width: 900px)").matches) return; // on phones the steps are tapped, not scrolled
    setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length))));
  });

  function jump(i) {
    setActive(i);
    const el = ref.current;
    if (!el || window.matchMedia("(max-width: 900px)").matches) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((i + 0.5) / STEPS.length) * span, behavior: "smooth" });
  }

  const Scene = SCENES[STEPS[active].key];
  return (
    <section className="story" id="how" ref={ref} style={{ "--n": STEPS.length }}>
      <div className="story-stage l-container">
        <div className="story-copy">
          <span className="kicker">How it works</span>
          <h2>From idea to <span className="ink-hl">founding team</span> in four steps</h2>
          <div className="story-steps">
            <div className="story-rail" aria-hidden="true"><motion.i style={{ scaleY: rail }} /></div>
            {STEPS.map((s, i) => (
              <button key={s.key} type="button" className={`story-step ${i === active ? "on" : ""} ${i < active ? "past" : ""}`} onClick={() => jump(i)} aria-current={i === active ? "step" : undefined}>
                <span className="story-num">0{i + 1}</span>
                <span className="grow">
                  <span className="story-when">{s.when}</span>
                  <strong>{s.title}</strong>
                  <AnimatePresence initial={false}>
                    {i === active && (
                      <motion.span className="story-text" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: easeOut }}>
                        {s.text}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="story-visual" aria-hidden="true">
          <div className="story-device">
            <div className="story-dots"><i /><i /><i /></div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={STEPS[active].key} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28, ease: easeOut }}>
                <Scene />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
