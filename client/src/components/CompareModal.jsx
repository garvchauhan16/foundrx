import { useMemo } from "react";
import { Link } from "react-router";
import { Trophy } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { CATEGORIES, categoryCounts, complementaryCategories, mergeSkills, radarValues } from "../lib/skills.js";
import Radar, { RadarLegend } from "./Radar.jsx";
import { Avatar, Button, MatchRing, Modal } from "./ui.jsx";

/** Side-by-side: how much of your skill gap does each person fill? */
export default function CompareModal({ people, onClose, onConnect }) {
  const { meta } = useApp();
  const { user } = useAuth();
  const catalog = meta?.skills ?? [];

  const rows = useMemo(() => {
    const mine = categoryCounts(user.skills, catalog);
    return people.map((p) => {
      const theirs = categoryCounts(p.skills, catalog);
      const combined = categoryCounts(mergeSkills(user.skills, p.skills), catalog);
      const fills = complementaryCategories(mine, theirs);
      const coverage = Math.round((radarValues(combined).reduce((a, b) => a + b, 0) / CATEGORIES.length) * 100);
      return { p, fills, coverage, combined: radarValues(combined), shared: p.match?.sharedInterests ?? [] };
    });
  }, [people, user.skills, catalog]);

  const mineValues = radarValues(categoryCounts(user.skills, catalog));
  const best = rows.reduce((a, b) => (b.coverage > a.coverage || (b.coverage === a.coverage && (b.p.match?.score ?? 0) > (a.p.match?.score ?? 0)) ? b : a));
  const top = (key, hi = true) => (r) => (hi ? r[key] === Math.max(...rows.map((x) => x[key])) : false);

  return (
    <Modal open onClose={onClose} title="Compare builders" description="Which of them fills the gaps in your skills?" size="xl"
      footer={<Button onClick={onClose}>Close</Button>}>
      <div className="compare-grid">
        {rows.map((r) => (
          <div key={r.p.id} className={`compare-col ${r === best ? "best" : ""}`}>
            {r === best && <span className="best-flag"><Trophy /> Best fit for your gaps</span>}
            <div className="row" style={{ gap: 12 }}>
              <Avatar user={r.p} size={46} />
              <div className="grow"><Link to={`/builders/${r.p.id}`} className="strong" style={{ color: "var(--text)" }} onClick={onClose}>{r.p.name}</Link><div className="small muted truncate">{r.p.headline}</div></div>
              {r.p.match && <MatchRing score={r.p.match.score} size={44} />}
            </div>
            <Radar size={230} series={[
              { label: "You", values: mineValues, color: "#8d8270", fill: false, dashed: true },
              { label: `You + ${r.p.name.split(" ")[0]}`, values: r.combined, color: r === best ? "#2f9e6b" : "#7a5cff" },
            ]} />
            <dl className="compare-facts">
              <dt>Team coverage</dt><dd className={top("coverage")(r) ? "win" : ""}>{r.coverage}%</dd>
              <dt>Fills your gaps</dt><dd>{r.fills.length ? r.fills.join(", ") : "None, similar skills"}</dd>
              <dt>Shared interests</dt><dd>{r.shared.length ? r.shared.join(", ") : "None yet"}</dd>
              <dt>Availability</dt><dd>{r.p.availability}</dd>
              <dt>Experience</dt><dd>{r.p.experience}</dd>
            </dl>
            <div className="row-wrap">{r.p.skills.map((s) => <span key={s} className={`tag ${user.skills.includes(s) ? "shared" : ""}`}>{s}</span>)}</div>
            {!r.p.connection && <Button variant="primary" block onClick={() => onConnect(r.p)}>Connect with {r.p.name.split(" ")[0]}</Button>}
          </div>
        ))}
      </div>
      <div className="center"><RadarLegend series={[{ label: "Your skills", color: "#8d8270", dashed: true }, { label: "Combined with them", color: "#7a5cff" }]} /></div>
    </Modal>
  );
}
