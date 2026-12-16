import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { Brain, Scale, MessagesSquare, Plus, Trash2, Copy, Shuffle, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { PageHeader, Segmented } from "../components/ui.jsx";
import { CountUp, easeOut, spring } from "../components/motion.jsx";
import FounderQuiz from "../components/FounderQuiz.jsx";
import { DECKS } from "../lib/toolkit.js";

/* Equity split ------------------------------------------------------------- */
const COLORS = ["#7a5cff", "#ff5a1f", "#2f9e6b", "#c98a00", "#e0478a"];
const FACTORS = [
  { key: "time", label: "Time commitment", hint: "Hours per week", min: 0, max: 60, step: 1, unit: "h/wk" },
  { key: "role", label: "Role criticality", hint: "How hard is this person to replace? 1 to 5", min: 1, max: 5, step: 1, unit: "/5" },
  { key: "idea", label: "Idea & early work", hint: "Who brought the idea and did the groundwork? 0 to 5", min: 0, max: 5, step: 1, unit: "/5" },
  { key: "cash", label: "Cash invested", hint: "Money put into the company", min: 0, max: 100000, step: 1000, unit: "₹", money: true },
];
const DEFAULT_WEIGHTS = { time: 40, role: 30, idea: 15, cash: 15 };
const DEFAULT_PEOPLE = [
  { name: "You", time: 25, role: 4, idea: 4, cash: 0 },
  { name: "Co-founder", time: 40, role: 5, idea: 1, cash: 10000 },
];

function computeSplit(people, weights, pool) {
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const sums = Object.fromEntries(FACTORS.map((f) => [f.key, people.reduce((a, p) => a + Number(p[f.key] || 0), 0) || 1]));
  const raw = people.map((p) => FACTORS.reduce((acc, f) => acc + (weights[f.key] / totalW) * (Number(p[f.key] || 0) / sums[f.key]), 0));
  const rawTotal = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((r) => (r / rawTotal) * (100 - pool));
}

function EquityTool() {
  const { toast } = useApp();
  const [people, setPeople] = useState(DEFAULT_PEOPLE);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [pool, setPool] = useState(10);
  const [month, setMonth] = useState(12);
  const split = useMemo(() => computeSplit(people, weights, pool), [people, weights, pool]);

  const setPerson = (i, k, v) => setPeople((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  const add = () => people.length < 5 && setPeople([...people, { name: `Co-founder ${people.length}`, time: 20, role: 3, idea: 0, cash: 0 }]);
  const remove = (i) => people.length > 2 && setPeople(people.filter((_, j) => j !== i));

  // 4-year vesting with a 1-year cliff, then monthly.
  const vested = month < 12 ? 0 : Math.min(100, (month / 48) * 100);

  function copy() {
    const lines = people.map((p, i) => `${p.name}: ${split[i].toFixed(1)}%`);
    if (pool) lines.push(`Option pool: ${pool}%`);
    navigator.clipboard?.writeText(`Proposed equity split (starting point)\n${lines.join("\n")}\nVesting: 4 years, 1-year cliff.`)
      .then(() => toast("Split copied to clipboard"), () => toast("Couldn't copy", "error"));
  }

  return (
    <div className="tool-grid">
      <div className="stack">
        <div className="card card-body">
          <div className="between"><h2>Co-founders</h2><button className="btn btn-sm" onClick={add} disabled={people.length >= 5}><Plus /> Add</button></div>
          <div className="stack mt-3">
            <AnimatePresence initial={false}>
              {people.map((p, i) => (
                <motion.div key={i} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} style={{ overflow: "hidden" }}>
                  <div className="eq-person" style={{ "--c": COLORS[i] }}>
                    <div className="row" style={{ gap: 8 }}>
                      <i className="eq-dot" />
                      <input className="input" value={p.name} onChange={(e) => setPerson(i, "name", e.target.value)} aria-label={`Name of co-founder ${i + 1}`} maxLength={30} style={{ height: 34 }} />
                      <b className="eq-pct">{split[i].toFixed(1)}%</b>
                      <button className="icon-btn sm" onClick={() => remove(i)} disabled={people.length <= 2} aria-label={`Remove ${p.name}`}><Trash2 /></button>
                    </div>
                    <div className="eq-sliders">
                      {FACTORS.map((f) => (
                        <label key={f.key} className="eq-slider">
                          <span className="tiny muted">{f.label}</span>
                          <input type="range" min={f.min} max={f.max} step={f.step} value={p[f.key]} onChange={(e) => setPerson(i, f.key, Number(e.target.value))} aria-label={`${f.label} for ${p.name}`} />
                          <span className="tiny mono">{f.money ? `₹${Number(p[f.key]).toLocaleString("en-IN")}` : `${p[f.key]}${f.unit}`}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        <div className="card card-body">
          <h2>What matters most?</h2>
          <p className="small muted">Drag to weight each factor. The split updates live. There's no single right answer; this is a starting conversation.</p>
          <div className="stack-sm mt-3">
            {FACTORS.map((f) => (
              <label key={f.key} className="eq-weight">
                <span className="small strong">{f.label}</span>
                <input type="range" min="0" max="100" step="5" value={weights[f.key]} onChange={(e) => setWeights({ ...weights, [f.key]: Number(e.target.value) })} aria-label={`Weight for ${f.label}`} />
                <span className="mono tiny">{weights[f.key]}</span>
              </label>
            ))}
            <label className="eq-weight">
              <span className="small strong">Reserve for future hires</span>
              <input type="range" min="0" max="25" step="1" value={pool} onChange={(e) => setPool(Number(e.target.value))} aria-label="Option pool" />
              <span className="mono tiny">{pool}%</span>
            </label>
          </div>
        </div>
      </div>

      <div className="stack">
        <div className="card card-body eq-result">
          <div className="between"><h2>Proposed split</h2><button className="btn btn-sm" onClick={copy}><Copy /> Copy</button></div>
          <div className="eq-bar" role="img" aria-label={people.map((p, i) => `${p.name} ${split[i].toFixed(0)} percent`).join(", ")}>
            {people.map((p, i) => <motion.div key={i} layout transition={spring} style={{ width: `${split[i]}%`, background: COLORS[i] }} title={`${p.name} ${split[i].toFixed(1)}%`} />)}
            {pool > 0 && <motion.div layout transition={spring} className="eq-pool" style={{ width: `${pool}%` }} title={`Pool ${pool}%`} />}
          </div>
          <div className="stack-sm mt-3">
            {people.map((p, i) => (
              <div key={i} className="between small"><span className="row"><i className="eq-dot" style={{ "--c": COLORS[i] }} />{p.name}</span><b><CountUp value={Math.round(split[i] * 10) / 10} />%</b></div>
            ))}
            {pool > 0 && <div className="between small muted"><span className="row"><i className="eq-dot" style={{ background: "var(--border-strong)" }} />Future hires</span><b>{pool}%</b></div>}
          </div>
        </div>

        <div className="card card-body">
          <h2>Vesting: protect everyone</h2>
          <p className="small muted">Standard: 4 years, with a 1-year cliff. If someone leaves in the first year they keep nothing; after that shares unlock monthly.</p>
          <div className="vest mt-3">
            <div className="vest-track"><motion.i animate={{ width: `${vested}%` }} transition={{ duration: 0.4, ease: easeOut }} /><span className="vest-cliff" /></div>
            <input type="range" min="0" max="48" value={month} onChange={(e) => setMonth(Number(e.target.value))} aria-label="Months since start" />
            <div className="between tiny mono"><span>Month {month}</span><span>{month < 12 ? "Before the cliff: 0%" : `${vested.toFixed(0)}% vested`}</span></div>
          </div>
          {vested > 0 && <p className="small mt-2">At month {month}, <b>{people[0].name || "You"}</b> would own <b>{(split[0] * vested / 100).toFixed(1)}%</b> outright.</p>}
          <p className="tiny subtle mt-3">This is a conversation starter, not legal advice. Have a lawyer or your college incubator review a real agreement.</p>
        </div>
      </div>
    </div>
  );
}

/* First-call kit ----------------------------------------------------------- */
const DONE_KEY = "foundrx-firstcall";
function FirstCallKit() {
  const { toast } = useApp();
  const [deckKey, setDeckKey] = useState(DECKS[0].key);
  const deck = DECKS.find((d) => d.key === deckKey);
  const [idx, setIdx] = useState(0);
  const [flip, setFlip] = useState(false);
  const [done, setDone] = useState(() => { try { return JSON.parse(localStorage.getItem(DONE_KEY) ?? "{}"); } catch { return {}; } });
  const [order, setOrder] = useState(() => deck.cards.map((_, i) => i));

  useEffect(() => { setOrder(deck.cards.map((_, i) => i)); setIdx(0); setFlip(false); }, [deckKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch { /* private mode */ } }, [done]);

  const card = deck.cards[order[idx]];
  const id = `${deck.key}-${order[idx]}`;
  const doneCount = deck.cards.filter((_, i) => done[`${deck.key}-${i}`]).length;
  const go = (d) => { setFlip(false); setIdx((i) => (i + d + order.length) % order.length); };
  const shuffle = () => { setOrder((o) => [...o].sort(() => Math.random() - 0.5)); setIdx(0); setFlip(false); };
  const copyAgenda = () => navigator.clipboard?.writeText(`${deck.label}\n${deck.cards.map((c, i) => `${i + 1}. ${c.q}`).join("\n")}`).then(() => toast("Agenda copied"), () => {});

  return (
    <div className="stack">
      <Segmented label="Topic" value={deckKey} onChange={setDeckKey} options={DECKS.map((d) => ({ value: d.key, label: d.label }))} />
      <div className="kit">
        <div className="kit-stage">
          <AnimatePresence mode="wait" initial={false}>
            <motion.button key={`${deck.key}-${order[idx]}`} className={`kit-card ${done[id] ? "done" : ""}`} style={{ "--c": deck.color }} onClick={() => setFlip((f) => !f)}
              initial={{ opacity: 0, rotateY: -50, x: 30 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, rotateY: 50, x: -30 }} transition={{ duration: 0.3, ease: easeOut }}>
              <span className="mono tiny" style={{ opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.1em" }}>{deck.label} · {idx + 1}/{order.length}</span>
              {flip ? (
                <span className="kit-back"><small>Why ask this</small>{card.why}</span>
              ) : (
                <span className="kit-q">{card.q}</span>
              )}
              <span className="tiny" style={{ opacity: 0.6 }}>{flip ? "Tap to see the question" : "Tap to see why it matters"}</span>
            </motion.button>
          </AnimatePresence>
          <div className="row kit-controls">
            <button className="btn btn-sm" onClick={() => go(-1)} aria-label="Previous"><ChevronLeft /></button>
            <button className={`btn btn-sm ${done[id] ? "btn-soft" : ""}`} onClick={() => setDone({ ...done, [id]: !done[id] })}><Check /> {done[id] ? "Discussed" : "Mark discussed"}</button>
            <button className="btn btn-sm" onClick={shuffle}><Shuffle /> Shuffle</button>
            <button className="btn btn-sm" onClick={() => go(1)} aria-label="Next"><ChevronRight /></button>
          </div>
        </div>
        <div className="card card-body">
          <div className="between"><h2>Agenda</h2><button className="btn btn-sm" onClick={copyAgenda}><Copy /> Copy</button></div>
          <div className="mt-2"><div className="between tiny muted"><span>{doneCount} of {deck.cards.length} discussed</span></div>
            <div className="progress" style={{ marginTop: 6 }}><motion.span animate={{ width: `${(doneCount / deck.cards.length) * 100}%` }} /></div></div>
          <div className="stack-sm mt-3">
            {deck.cards.map((c, i) => (
              <button key={i} className={`agenda-item ${done[`${deck.key}-${i}`] ? "done" : ""} ${order[idx] === i ? "on" : ""}`} onClick={() => { setIdx(order.indexOf(i)); setFlip(false); }}>
                <span className="agenda-check">{done[`${deck.key}-${i}`] && <Check />}</span><span className="small">{c.q}</span>
              </button>
            ))}
          </div>
          <p className="tiny subtle mt-3">Tip: you don't need to settle everything on the first call. Pick two topics, listen more than you talk, and agree on a next step.</p>
        </div>
      </div>
    </div>
  );
}

/* Page --------------------------------------------------------------------- */
const TOOLS = [
  { value: "quiz", label: <><Brain /> Founder type</>, title: "What kind of founder are you?", text: "Six questions to find your strengths and the kind of co-founder who would balance them." },
  { value: "equity", label: <><Scale /> Equity split</>, title: "Split equity fairly", text: "Weigh time, role, idea and cash to get a starting point, then see how vesting protects everyone." },
  { value: "call", label: <><MessagesSquare /> First-call kit</>, title: "Have the right first conversation", text: "Questions co-founders wish they'd asked earlier, grouped by topic. Flip, shuffle and tick them off." },
];

export default function Toolkit() {
  const [params, setParams] = useSearchParams();
  const tool = TOOLS.some((t) => t.value === params.get("tool")) ? params.get("tool") : "quiz";
  const current = TOOLS.find((t) => t.value === tool);
  return (
    <>
      <PageHeader title="Founder toolkit" description="Small tools for the big conversations: who you are, how to split ownership, and what to ask before you commit." />
      <Segmented label="Tool" style={{ marginBottom: 18 }} value={tool} onChange={(v) => setParams({ tool: v }, { replace: true })} options={TOOLS.map(({ value, label }) => ({ value, label }))} />
      <div className="tool-intro"><h2>{current.title}</h2><p className="muted">{current.text}</p></div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tool} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {tool === "quiz" && <div className="card card-body quiz-card"><FounderQuiz signedIn /></div>}
          {tool === "equity" && <EquityTool />}
          {tool === "call" && <FirstCallKit />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
