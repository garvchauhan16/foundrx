import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { GraduationCap, MapPin, Clock, X, UserPlus, Heart, RotateCcw, Sparkles } from "lucide-react";
import { Avatar, MatchRing } from "./ui.jsx";
import { SaveButton, useSaved } from "../context/SavedContext.jsx";

const THRESHOLD = 110;
const skippedKey = (userId) => `foundrx-skipped-${userId}`;
const readSkipped = (userId) => { try { return JSON.parse(localStorage.getItem(skippedKey(userId)) ?? "[]"); } catch { return []; } };

function DeckCard({ builder, front, depth, onSkip, onConnect, dir }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-12, 12]);
  const connectOpacity = useTransform(x, [30, THRESHOLD], [0, 1]);
  const skipOpacity = useTransform(x, [-THRESHOLD, -30], [1, 0]);

  return (
    <motion.div
      className="deck-card"
      style={front ? { x, rotate, zIndex: 10 } : { zIndex: 10 - depth }}
      drag={front ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={(_, info) => {
        if (info.offset.x > THRESHOLD) onConnect();
        else if (info.offset.x < -THRESHOLD) onSkip();
      }}
      initial={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      exit={{ x: dir * 420, rotate: dir * 18, opacity: 0, transition: { duration: 0.32 } }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      whileDrag={{ cursor: "grabbing" }}
      aria-hidden={!front}
    >
      {front && (
        <>
          <motion.span className="deck-stamp connect" style={{ opacity: connectOpacity }}>Connect</motion.span>
          <motion.span className="deck-stamp skip" style={{ opacity: skipOpacity }}>Skip</motion.span>
        </>
      )}
      <div className="deck-top">
        <Avatar user={builder} size={64} />
        <div className="grow">
          <h3 className="truncate">{builder.name}</h3>
          <div className="small muted truncate">{builder.headline}</div>
        </div>
        {builder.match && <MatchRing score={builder.match.score} size={54} />}
      </div>
      <div className="person-meta">
        {builder.college && <span><GraduationCap />{builder.college}</span>}
        {builder.location && <span><MapPin />{builder.location}</span>}
        <span><Clock />{builder.availability}</span>
      </div>
      <div className="deck-reasons">
        {(builder.match?.reasons ?? []).slice(0, 3).map((r) => (
          <div key={r} className="row small" style={{ alignItems: "flex-start", gap: 7 }}><Sparkles style={{ width: 14, color: "var(--brand)", flexShrink: 0, marginTop: 2 }} /><span>{r}</span></div>
        ))}
      </div>
      <div className="row-wrap">{builder.skills.slice(0, 5).map((s) => <span key={s} className="tag">{s}</span>)}</div>
      {front && <Link to={`/builders/${builder.id}`} className="small strong deck-link" onPointerDownCapture={(e) => e.stopPropagation()}>View full profile →</Link>}
    </motion.div>
  );
}

/**
 * Swipe through builders like a deck of cards: drag right (or press →) to connect, left (or ←) to skip.
 * `onConnect(builder)` opens the connect-with-note flow; the card leaves once `builder.connection` is set.
 */
export default function DiscoverDeck({ builders, userId, onConnect, emptyHint = "You've seen everyone for now." }) {
  const saved = useSaved();
  const [skipped, setSkipped] = useState(() => readSkipped(userId));
  const [dir, setDir] = useState(-1);
  useEffect(() => { try { localStorage.setItem(skippedKey(userId), JSON.stringify(skipped.slice(-200))); } catch { /* private mode */ } }, [skipped, userId]);

  const queue = useMemo(() => builders.filter((b) => !b.connection && !skipped.includes(b.id)), [builders, skipped]);
  const visible = queue.slice(0, 3);
  const front = visible[0];

  const skip = () => { if (!front) return; setDir(-1); setSkipped((s) => [...s, front.id]); };
  const connect = () => { if (!front) return; setDir(1); onConnect(front); };

  const onKey = (e) => {
    if (e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); skip(); }
    if (e.key === "ArrowRight") { e.preventDefault(); connect(); }
  };

  return (
    <div className="deck" tabIndex={0} onKeyDown={onKey} aria-label="Builders to discover. Use the left and right arrow keys to skip or connect." data-tour="deck">
      <div className="deck-stage">
        <AnimatePresence custom={dir} initial={false}>
          {[...visible].reverse().map((b) => {
            const depth = visible.indexOf(b);
            return <DeckCard key={b.id} builder={b} front={depth === 0} depth={depth} dir={dir} onSkip={skip} onConnect={connect} />;
          })}
        </AnimatePresence>
        {!front && (
          <div className="deck-empty">
            <Sparkles />
            <h3>That's everyone for now</h3>
            <p className="muted small">{emptyHint}</p>
            {skipped.length > 0 && <button className="btn btn-sm" onClick={() => setSkipped([])}><RotateCcw /> Bring back skipped ({skipped.length})</button>}
          </div>
        )}
      </div>
      <div className="deck-actions">
        <motion.button className="deck-btn skip" whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.08 }} onClick={skip} disabled={!front} aria-label="Skip"><X /></motion.button>
        {front && saved && (
          <div className="deck-save"><SaveButton kind="builder" id={front.id} label={front.name} /></div>
        )}
        <motion.button className="deck-btn connect" whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.08 }} onClick={connect} disabled={!front} aria-label="Connect"><UserPlus /></motion.button>
      </div>
      <div className="deck-hint tiny subtle"><Heart style={{ width: 11 }} /> Drag a card, or use ← and → keys · {queue.length} left</div>
    </div>
  );
}
