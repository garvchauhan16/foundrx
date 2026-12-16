import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { motion } from "motion/react";
import {
  UserPlus, Send, ArrowRight, CalendarClock, Inbox, Users, Sparkles, Brain, Rocket, Compass, Bell,
  UsersRound, CheckCircle2, ListChecks, Info, Search, PartyPopper, Plus,
} from "lucide-react";
import { api } from "../lib/api.js";
import { useFetch } from "../hooks/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { greeting, timeAgo } from "../lib/format.js";
import { achievementState, hasQuiz, journeyState, levelFor, profileCompleteness, xpFor } from "../lib/gamify.js";
import { ARCHETYPES } from "../lib/toolkit.js";
import { savedArchetype } from "../components/FounderQuiz.jsx";
import { Avatar, EmptyState, ErrorState, LogoTile, MatchRing, ProgressBar, StatusBadge, Tabs } from "../components/ui.jsx";
import { CountUp, Stagger, StaggerItem, easeOut } from "../components/motion.jsx";
import JourneyMap from "../components/JourneyMap.jsx";
import DiscoverDeck from "../components/DiscoverDeck.jsx";
import WeekStrip from "../components/WeekStrip.jsx";
import Achievements from "../components/Achievements.jsx";
import ConnectModal from "../components/ConnectModal.jsx";

const ACTIVITY_ICON = {
  connection_request: UserPlus, connection_accepted: UserPlus, application_received: Send, application_update: Send,
  team_invite: UsersRound, team_joined: UsersRound, milestone_completed: CheckCircle2, milestone_assigned: ListChecks,
};

function LevelRing({ lvl, size = 92 }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="level-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="7" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--lime)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - lvl.pct / 100) }} transition={{ duration: 1.2, ease: easeOut, delay: 0.3 }} />
      </svg>
      <div className="level-ring-num"><small>LVL</small>{lvl.level}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { startTour, openPalette } = useOutletContext() ?? {};
  const [tab, setTab] = useState("discover");
  const [connectTarget, setConnectTarget] = useState(null);

  const { data, error, loading, reload, setData } = useFetch(async () => {
    const [stats, builders, insights, milestones, teams, notes] = await Promise.all([
      api.get("/analytics"),
      api.get("/builders", { limit: 12, sort: "match" }),
      api.get("/insights"),
      api.get("/milestones"),
      api.get("/teams"),
      api.get("/notifications"),
    ]);
    return { stats, builders: builders.builders, insights, milestones: milestones.milestones, invitations: teams.invitations, notes: notes.notifications };
  });

  const derived = useMemo(() => {
    if (!data) return null;
    const { stats } = data;
    const xp = xpFor(stats, user);
    return {
      journey: journeyState(stats, user),
      lvl: levelFor(xp),
      xp,
      achievements: achievementState(stats, user),
    };
  }, [data, user]);

  if (loading && !data) return <DashboardSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { stats, builders, insights, milestones, invitations, notes } = data;
  const { journey, lvl, achievements } = derived;

  const archetypeKey = savedArchetype();
  const archetype = archetypeKey ? ARCHETYPES[archetypeKey] : null;
  const unlocked = achievements.filter((a) => a.done).length;
  const completeness = profileCompleteness(user);

  // What to do next, most urgent first.
  const focus = [
    stats.connections.incoming > 0 && { to: "/connections?tab=incoming", icon: UserPlus, text: `${stats.connections.incoming} connection request${stats.connections.incoming > 1 ? "s" : ""} waiting`, hint: "Reply today", tone: "hot" },
    stats.applications.received.pending > 0 && { to: "/applications?tab=received", icon: Inbox, text: `${stats.applications.received.pending} application${stats.applications.received.pending > 1 ? "s" : ""} to review`, hint: "Founders reply fast", tone: "hot" },
    invitations.length > 0 && { to: "/team", icon: Users, text: `${invitations.length} team invite${invitations.length > 1 ? "s" : ""} to answer`, hint: "Join a team", tone: "hot" },
    stats.milestones.overdue > 0 && { to: "/milestones", icon: CalendarClock, text: `${stats.milestones.overdue} overdue milestone${stats.milestones.overdue > 1 ? "s" : ""}`, hint: "Unblock your team", tone: "warn" },
    completeness < 100 && { to: "/profile", icon: Sparkles, text: `Complete your profile (${completeness}%)`, hint: "+better matches" },
    !hasQuiz() && { to: "/toolkit?tool=quiz", icon: Brain, text: "Find your founder type", hint: "1 minute · +25 XP" },
    stats.connections.accepted === 0 && { to: "/builders", icon: Search, text: "Connect with your first builder", hint: "+20 XP" },
  ].filter(Boolean).slice(0, 5);
  const nextMove = focus[0] ?? { to: "/builders", icon: Compass, text: "Explore builders you haven't met", hint: "Keep the momentum" };

  async function afterConnect(builder, res) {
    setConnectTarget(null);
    setData((d) => ({ ...d, builders: d.builders.map((x) => (x.id === builder.id ? { ...x, connection: res } : x)) }));
  }

  return (
    <>
      {/* Hero ----------------------------------------------------------- */}
      <motion.section className="dash-hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: easeOut }}>
        <div className="dash-hero-main">
          <span className="mono tiny" style={{ textTransform: "uppercase", letterSpacing: "0.12em", opacity: 0.6 }}>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span>
          <h1>{greeting()}, {user.name.split(" ")[0]}.</h1>
          <p className="dash-hero-sub">Here's your next best move:</p>
          <Link to={nextMove.to} className="next-move">
            <span className="next-move-icon"><nextMove.icon /></span>
            <span className="grow"><strong>{nextMove.text}</strong><small>{nextMove.hint}</small></span>
            <ArrowRight />
          </Link>
          <div className="dash-hero-actions">
            <button className="btn btn-sm hero-ghost" onClick={openPalette}><Search /> Jump to… <kbd>⌘K</kbd></button>
            <button className="btn btn-sm hero-ghost" onClick={startTour}><Compass /> Take the tour</button>
          </div>
        </div>
        <div className="dash-hero-side">
          <div className="row" style={{ gap: 16 }}>
            <LevelRing lvl={lvl} />
            <div>
              <div className="mono tiny" style={{ textTransform: "uppercase", letterSpacing: "0.1em", opacity: 0.6 }}>Founder level</div>
              <div className="level-title">{lvl.title}</div>
              <div className="tiny" style={{ opacity: 0.7 }}>{lvl.next - lvl.into} XP to level {lvl.level + 1}</div>
            </div>
          </div>
          <div className="hero-stats">
            {[["Connections", stats.connections.accepted, "/connections"], ["Applied", stats.applications.sent.total, "/applications"], ["Projects", stats.projects.inProgress, "/projects"], ["Done", `${stats.milestones.completionRate}%`, "/analytics"]].map(([label, value, to]) => (
              <Link key={label} to={to}><b><CountUp value={value} /></b><span>{label}</span></Link>
            ))}
          </div>
          {archetype ? (
            <Link to="/toolkit?tool=quiz" className="type-chip" style={{ "--c": archetype.color }}><span>{archetype.emoji}</span> {archetype.name}</Link>
          ) : (
            <Link to="/toolkit?tool=quiz" className="type-chip ghost"><Brain /> What's your founder type?</Link>
          )}
        </div>
      </motion.section>

      {/* Journey + focus ------------------------------------------------ */}
      <div className="dash-row">
        <section className="card dash-card">
          <div className="between dash-card-head">
            <div><h2>Your founder journey</h2><p className="small muted">{journey.finished ? "You've completed every stage. Keep shipping." : `Stage ${journey.current + 1} of ${journey.steps.length}: ${journey.steps[journey.current].blurb.toLowerCase()}`}</p></div>
          </div>
          <JourneyMap steps={journey.steps} current={journey.current} finished={journey.finished} />
        </section>

        <section className="card dash-card">
          <div className="between dash-card-head"><h2>Today's focus</h2><span className="badge badge-brand">{focus.length || "0"} to do</span></div>
          {focus.length ? (
            <Stagger as="div" className="focus-list" inView={false} gap={0.06}>
              {focus.map((f) => {
                const Icon = f.icon;
                return (
                  <StaggerItem key={f.text}>
                    <Link to={f.to} className={`focus-item ${f.tone ?? ""}`}>
                      <span className="focus-icon"><Icon /></span>
                      <span className="grow"><b>{f.text}</b><small>{f.hint}</small></span>
                      <ArrowRight />
                    </Link>
                  </StaggerItem>
                );
              })}
            </Stagger>
          ) : (
            <div className="focus-clear"><PartyPopper /><b>You're all caught up</b><span className="small muted">Nothing needs you right now. Explore builders or plan a project.</span></div>
          )}
        </section>
      </div>

      {/* Explorable tabs ------------------------------------------------ */}
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: "discover", label: "Discover", count: builders.filter((b) => !b.connection).length },
        { value: "plan", label: "Plan", count: milestones.filter((m) => m.status !== "Completed").length },
        { value: "progress", label: "Progress", count: `${unlocked}/${achievements.length}` },
      ]} />

      {/* No exit animation: removing the old tab first would collapse the page height and jump the scroll position. */}
      <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: easeOut }}>
          {tab === "discover" && (
            <div className="dash-row two">
              <section className="card dash-card deck-card-wrap">
                <div className="between dash-card-head"><div><h2>Builders for you</h2><p className="small muted">Swipe through your best matches</p></div><Link to="/builders" className="small strong row" style={{ gap: 4 }}>Browse all <ArrowRight style={{ width: 14 }} /></Link></div>
                <DiscoverDeck builders={builders} userId={user.id} onConnect={setConnectTarget} />
              </section>
              <div className="stack">
                <section className="card dash-card">
                  <div className="between dash-card-head"><div><h2>Startups that fit you</h2><p className="small muted">Based on your skills and interests</p></div><Link to="/startups" className="small strong">All startups</Link></div>
                  {insights.recommendedStartups.length ? (
                    <div className="rec-list">
                      {insights.recommendedStartups.slice(0, 3).map((s) => (
                        <Link key={s.id} to={`/startups/${s.id}`} className="rec">
                          <LogoTile name={s.name} color={s.logoColor} size={40} />
                          <div className="grow">
                            <div className="row" style={{ gap: 6 }}><b className="truncate">{s.name}</b><StatusBadge status={s.stage} /></div>
                            <div className="tiny muted truncate">{s.fit.reasons[0] ?? s.tagline}</div>
                          </div>
                          <MatchRing score={s.fit.score} size={40} />
                        </Link>
                      ))}
                    </div>
                  ) : <p className="muted small">No other startups yet.</p>}
                </section>

                <section className="card dash-card">
                  <div className="between dash-card-head"><div><h2>Gaps on your teams</h2><p className="small muted">Skills your startups need and who has them</p></div></div>
                  {insights.teams.length ? (
                    <div className="stack-sm">
                      {insights.teams.map((t) => (
                        <div key={t.id} className="gap-team">
                          <div className="row" style={{ gap: 8 }}>
                            <LogoTile name={t.name} color={t.logoColor} size={28} />
                            <Link to={`/startups/${t.id}`} className="strong grow" style={{ color: "var(--text)" }}>{t.name}</Link>
                            <span className="tiny mono muted">{t.covered.length}/{t.required.length} covered</span>
                          </div>
                          <ProgressBar value={t.required.length ? (t.covered.length / t.required.length) * 100 : 100} />
                          {t.gaps.length > 0 ? (
                            <>
                              <div className="row-wrap">{t.gaps.map((g) => <span key={g} className="tag gap">{g}</span>)}</div>
                              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                                {t.candidates.map((c) => (
                                  <Link key={c.id} to={`/builders/${c.id}`} className="cand" title={`${c.name} has ${c.fills.join(", ")}`}>
                                    <Avatar user={c} size={22} /> {c.name.split(" ")[0]} <em>{c.fills.join(" · ")}</em>
                                  </Link>
                                ))}
                              </div>
                            </>
                          ) : <p className="tiny" style={{ color: "var(--success)" }}>Every skill you listed is covered.</p>}
                        </div>
                      ))}
                    </div>
                  ) : <p className="small muted">Join or list a startup to see what skills your team is missing, and who could fill them.</p>}
                </section>
              </div>
            </div>
          )}

          {tab === "plan" && (
            <div className="dash-row two">
              <section className="card dash-card">
                <div className="between dash-card-head"><div><h2>This week</h2><p className="small muted">Tap a day to see what's due</p></div><Link to="/milestones" className="small strong">Open board</Link></div>
                <WeekStrip milestones={milestones} />
              </section>
              <div className="stack">
                <section className="card dash-card">
                  <div className="between dash-card-head"><h2>Projects</h2><Link to="/projects" className="small strong">All projects</Link></div>
                  <div className="stat-tiles">
                    <div><b><CountUp value={stats.projects.inProgress} /></b><span>In progress</span></div>
                    <div><b><CountUp value={stats.projects.planning} /></b><span>Planning</span></div>
                    <div><b><CountUp value={stats.milestones.overdue} /></b><span>Overdue</span></div>
                    <div><b><CountUp value={stats.milestones.assignedToMe} /></b><span>On me</span></div>
                  </div>
                  <div className="mt-3">
                    <div className="between small"><span className="muted">Milestones completed</span><b>{stats.milestones.completed} / {stats.milestones.total}</b></div>
                    <div style={{ marginTop: 6 }}><ProgressBar value={stats.milestones.completionRate} /></div>
                  </div>
                  <Link to="/projects?new=1" className="btn btn-sm mt-4"><Plus /> Start from a template</Link>
                </section>
                <section className="card dash-card tip-card">
                  <Rocket />
                  <div><b>Ship something small this week.</b><p className="small muted">Break the next step into milestones with an owner and a date. Teams that do this ship about twice as often.</p></div>
                </section>
              </div>
            </div>
          )}

          {tab === "progress" && (
            <div className="dash-row two">
              <section className="card dash-card">
                <div className="between dash-card-head"><div><h2>Achievements</h2><p className="small muted">{unlocked} of {achievements.length} unlocked · {derived.xp} XP</p></div></div>
                <Achievements items={achievements} />
              </section>
              <section className="card dash-card">
                <div className="between dash-card-head"><h2>Recent activity</h2><Link to="/notifications" className="small strong">All</Link></div>
                {notes.length ? (
                  <Stagger className="activity" inView={false} gap={0.05}>
                    {notes.slice(0, 7).map((n) => {
                      const Icon = ACTIVITY_ICON[n.type] ?? Info;
                      return (
                        <StaggerItem key={n.id}>
                          <Link to={n.link ?? "/notifications"} className={`activity-item ${n.isRead ? "" : "unread"}`}>
                            {n.actor ? <Avatar user={n.actor} size={30} /> : <span className="focus-icon"><Icon /></span>}
                            <span className="grow"><span className="small">{n.message}</span><small className="tiny subtle" style={{ display: "block" }}>{timeAgo(n.createdAt)}</small></span>
                          </Link>
                        </StaggerItem>
                      );
                    })}
                  </Stagger>
                ) : <EmptyState icon={Bell} title="Nothing yet">Connection requests, applications and milestone updates show up here.</EmptyState>}
              </section>
            </div>
          )}
      </motion.div>

      {connectTarget && (
        <ConnectModal builder={connectTarget} onClose={() => setConnectTarget(null)} onSent={(res) => afterConnect(connectTarget, res)} />
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="skeleton" style={{ height: 230, borderRadius: 28 }} />
      <div className="dash-row" style={{ marginTop: 18 }}>
        <div className="skeleton" style={{ height: 250 }} />
        <div className="skeleton" style={{ height: 250 }} />
      </div>
    </>
  );
}
