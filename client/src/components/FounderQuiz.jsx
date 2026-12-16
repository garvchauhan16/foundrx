import { useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { ARCHETYPES, QUIZ, scoreQuiz } from "../lib/toolkit.js";
import { CATEGORIES, CATEGORY_COLORS } from "../lib/skills.js";
import Radar from "./Radar.jsx";
import { easeOut } from "./motion.jsx";

const KEY = "foundrx-archetype";
export const savedArchetype = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/**
 * A six-question quiz that finds your founder type and who would complement you.
 * Works signed out (landing page) and signed in (toolkit). `onFinish` is called with the result.
 */
export default function FounderQuiz({ signedIn = false, onFinish }) {
  const [answers, setAnswers] = useState([]);
  const step = answers.length;
  // The result shows as soon as the last question is answered (no in-between render with a missing question).
  const result = step >= QUIZ.length ? scoreQuiz(answers) : null;

  function pick(i) {
    const next = [...answers, i];
    setAnswers(next);
    if (next.length === QUIZ.length) {
      const r = scoreQuiz(next);
      try { localStorage.setItem(KEY, r.top); } catch { /* private mode */ }
      onFinish?.(r);
    }
  }
  const back = () => setAnswers((a) => a.slice(0, -1));
  const reset = () => setAnswers([]);

  if (result) {
    const a = ARCHETYPES[result.top];
    return (
      <motion.div className="quiz-result" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: easeOut }}>
        <div className="quiz-result-main">
          <motion.div className="quiz-emoji" style={{ background: a.color }} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -6 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>{a.emoji}</motion.div>
          <div className="mono tiny subtle" style={{ textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 14 }}>You're</div>
          <h2 className="quiz-title" style={{ color: a.color }}>{a.name}</h2>
          <p className="strong">{a.tagline}</p>
          <p className="muted mt-2">{a.text}</p>
          <div className="why-box mt-4">
            <div className="tiny strong" style={{ marginBottom: 4 }}>Look for a co-founder who is…</div>
            <div className="small">{a.needs}</div>
            <div className="row-wrap mt-2">
              {result.weakest.map((c) => (
                <Link key={c} to={signedIn ? `/builders?category=${c}` : "/register"} className="chip active" style={{ background: CATEGORY_COLORS[c], color: "#fff", borderColor: "transparent" }}>
                  Find {c} people <ArrowRight />
                </Link>
              ))}
            </div>
          </div>
          <div className="row mt-4" style={{ flexWrap: "wrap" }}>
            {!signedIn && <Link to="/register" className="btn btn-primary">Find my co-founder <ArrowRight /></Link>}
            <button className="btn btn-ghost" onClick={reset}><RotateCcw /> Retake</button>
          </div>
        </div>
        <div className="quiz-result-radar">
          <Radar size={280} series={[{ label: "You", values: result.norm, color: a.color }]} />
          <div className="tiny muted" style={{ textAlign: "center" }}>Where your strengths sit</div>
        </div>
      </motion.div>
    );
  }

  const q = QUIZ[step];
  return (
    <div className="quiz">
      <div className="quiz-progress" aria-label={`Question ${step + 1} of ${QUIZ.length}`}>
        {QUIZ.map((_, i) => <span key={i}><motion.i initial={false} animate={{ scaleX: i < step ? 1 : 0 }} transition={{ duration: 0.4, ease: easeOut }} /></span>)}
      </div>
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="mono tiny subtle" style={{ textTransform: "uppercase", letterSpacing: "0.1em" }}>Question {step + 1} / {QUIZ.length}</span>
        {step > 0 && <button className="btn btn-ghost btn-sm" onClick={back}><ArrowLeft /> Back</button>}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.28, ease: easeOut }}>
          <h3 className="quiz-q">{q.q}</h3>
          <div className="quiz-options">
            {q.options.map((o, i) => (
              <motion.button key={o.t} className="quiz-option" whileHover={{ x: 4 }} whileTap={{ scale: 0.98 }} onClick={() => pick(i)}>
                <span className="quiz-key">{String.fromCharCode(65 + i)}</span>{o.t}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="row mt-4" style={{ gap: 6 }}>
        {CATEGORIES.map((c) => <i key={c} style={{ width: 8, height: 8, borderRadius: 3, background: CATEGORY_COLORS[c], opacity: 0.5 }} />)}
        <span className="tiny subtle">Takes about a minute. Your result stays on this device.</span>
      </div>
    </div>
  );
}
