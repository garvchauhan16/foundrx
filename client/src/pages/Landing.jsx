import { Link } from "react-router";
import {
  ArrowRight, Check, Sparkles, Users, Rocket, MessageSquare, ListChecks, Wrench, Moon, Sun, Asterisk,
} from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { Logo } from "../components/Logo.jsx";
import { CountUp, Marquee, Reveal, Stagger, StaggerItem, Tilt, WordReveal, easeOut } from "../components/motion.jsx";
import { Avatar, AvatarStack, MatchRing, StatusBadge } from "../components/ui.jsx";
import MatchLab from "../components/MatchLab.jsx";
import StoryScroll from "../components/StoryScroll.jsx";
import FounderQuiz from "../components/FounderQuiz.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";

const people = [
  { id: 1, name: "Alex Rivera", avatarColor: "#ff5a1f" },
  { id: 2, name: "Priya Sharma", avatarColor: "#7a5cff" },
  { id: 3, name: "Rohan Mehta", avatarColor: "#16794a" },
  { id: 4, name: "Sara Khan", avatarColor: "#c98a00" },
];

const features = [
  { icon: Sparkles, title: "Compatibility you can explain", text: "Every match comes with the reasons behind it: shared interests, complementary skills and matching availability." },
  { icon: Rocket, title: "Startups that fit you", text: "Every listing shows how well your skills fit and which of its needs the team still lacks. Save the ones you like." },
  { icon: Users, title: "Founding teams", text: "Invite your connections, review applications and keep every team member in one place." },
  { icon: MessageSquare, title: "Direct messages", text: "Talk to your connections without leaving the platform. No more scattered group chats." },
  { icon: ListChecks, title: "Milestone board", text: "Start from a template, then drag cards from To do to Done as your team ships." },
  { icon: Wrench, title: "Founder toolkit", text: "An equity-split calculator with vesting, a first-call question kit, a founder-type quiz, side-by-side compare and a ⌘K command palette." },
];

const skills = ["React", "Product design", "Go-to-market", "Machine learning", "Node.js", "Fundraising", "UI/UX", "Growth", "Flutter", "Data science", "Cloud & DevOps", "Sales"];

const quotes = [
  ["I found my CTO in under two weeks. The match reasons made the first conversation easy because we already knew why we fit.", people[1], "Co-founder, StudySync"],
  ["We used milestones to plan our hackathon project and kept using them after we won. It became our whole roadmap.", people[2], "ML lead, PulseCheck"],
  ["As a non-technical founder, seeing who brings the skills I lack changed how I looked for a team.", people[3], "Growth, KiranaPay"],
];

export default function Landing() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useApp();
  const { scrollY } = useScroll();
  const navShadow = useTransform(scrollY, [0, 80], ["0 0 0 rgb(0 0 0 / 0)", "0 12px 32px -12px rgb(23 20 15 / 0.25)"]);
  const heroGlowY = useTransform(scrollY, [0, 600], [0, 160]);

  return (
    <div className="landing">
      <div className="l-nav-wrap">
        <motion.header className="l-nav" style={{ boxShadow: navShadow }}
          initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: easeOut }}>
          <Logo />
          <nav className="l-links">
            <a href="#lab">Try it</a>
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#quiz">Quiz</a>
            <a href="#stories">Stories</a>
          </nav>
          <div className="l-nav-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">{theme === "dark" ? <Sun /> : <Moon />}</button>
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">Open dashboard <ArrowRight /></Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">Sign in</Link>
                <Link to="/register" className="btn btn-primary">Get started</Link>
              </>
            )}
          </div>
        </motion.header>
      </div>

      <section className="hero">
        <motion.div className="hero-glow" style={{ y: heroGlowY }} aria-hidden="true" />
        <div className="l-container hero-grid">
          <div>
            <motion.span className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: easeOut }}>
              <b>New</b> Swipe deck, equity calculator and milestone board
            </motion.span>
            <h1>
              <WordReveal text="Find the co-founder your idea" delay={0.1} />{" "}
              <span className="hero-underline">
                <WordReveal text="deserves." delay={0.5} />
                <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
                  <motion.path d="M4 16 C 60 4, 120 22, 180 10 S 270 8, 296 14" fill="none" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: easeOut, delay: 0.9 }} />
                </svg>
              </span>
            </h1>
            <Reveal delay={0.6} y={12}>
              <p className="hero-sub">
                FOUNDRX matches students and early builders by skills, interests and availability,
                then gives your new team the tools to ship the first version together.
              </p>
            </Reveal>
            <Reveal delay={0.75} y={12} className="hero-cta">
              <Link to={user ? "/dashboard" : "/register"} className="btn btn-primary btn-lg">
                {user ? "Go to dashboard" : "Create your profile"} <ArrowRight />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">Try the demo</Link>
            </Reveal>
            <Reveal delay={0.9} y={12} className="hero-proof">
              <AvatarStack users={people} size={32} />
              <span>Built for students, hackers and first-time founders</span>
            </Reveal>
          </div>

          <motion.div className="mock" aria-hidden="true"
            initial={{ opacity: 0, y: 40, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.9, ease: easeOut, delay: 0.3 }}>
            <div className="mock-sticker">
              <motion.svg viewBox="0 0 100 100" animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }}>
                <defs><path id="circle" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
                <text><textPath href="#circle">MATCH · BUILD · SHIP · MATCH · BUILD · SHIP ·</textPath></text>
              </motion.svg>
              <Asterisk className="mock-sticker-icon" />
            </div>
            <Tilt className="mock-tilt">
              <motion.div className="mock-float two" animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
                <StatusBadge status="accepted" label="Application accepted" />
              </motion.div>
              <div className="mock-card mock-main">
                <div className="row" style={{ gap: 12 }}>
                  <Avatar user={{ name: "Alex Rivera", avatarColor: "#ff5a1f" }} size={50} />
                  <div className="grow">
                    <div className="strong">Alex Rivera</div>
                    <div className="small muted">Full-stack Engineer · IIT Delhi</div>
                  </div>
                  <MatchRing score={92} size={54} />
                </div>
                <div className="mock-reasons">
                  {["You both care about SaaS and AI", "Brings engineering skills you don't have", "Same availability (full-time)"].map((r, i) => (
                    <motion.div className="mock-reason" key={r} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, ease: easeOut, delay: 1 + i * 0.15 }}>
                      <span className="mock-tick"><Check /></span> {r}
                    </motion.div>
                  ))}
                </div>
                <div className="row-wrap" style={{ marginBottom: 18 }}>
                  {["React", "Node.js", "TypeScript", "Cloud & DevOps"].map((s) => <span key={s} className="tag">{s}</span>)}
                </div>
                <div className="row">
                  <span className="btn btn-primary btn-sm" style={{ flex: 1 }}>Connect</span>
                  <span className="btn btn-secondary btn-sm" style={{ flex: 1 }}>View profile</span>
                </div>
              </div>
              <motion.div className="mock-float one" animate={{ y: [0, 10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}>
                <div className="small strong">StudySync MVP</div>
                <div className="tiny muted" style={{ margin: "2px 0 8px" }}>3 of 5 milestones done</div>
                <div className="progress" style={{ width: 170 }}>
                  <motion.span initial={{ width: 0 }} animate={{ width: "60%" }} transition={{ duration: 1.2, ease: easeOut, delay: 1.2 }} />
                </div>
              </motion.div>
            </Tilt>
          </motion.div>
        </div>
      </section>

      <div className="l-marquee">
        <Marquee duration={32}>
          {skills.map((s) => <span key={s} className="l-marquee-item">{s}<Asterisk /></span>)}
        </Marquee>
      </div>

      <section className="l-stats">
        <Stagger className="l-container">
          {[["Free", "For students"], ["2 min", "To set up a profile"], ["22", "Skills to match on"], ["1:1", "Messaging built in"]].map(([n, l]) => (
            <StaggerItem className="l-stat" key={l}><strong><CountUp value={n} /></strong><span>{l}</span></StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="l-section alt" id="lab">
        <div className="l-container">
          <Reveal className="l-head">
            <span className="kicker">Try it now</span>
            <h2>Play with matching <span className="ink-hl">before you sign up</span></h2>
            <p>Pick what you bring and what you care about. The sample builders re-rank as you change your mind.</p>
          </Reveal>
          <Reveal><MatchLab /></Reveal>
        </div>
      </section>

      <StoryScroll />

      <section className="l-section alt" id="features">
        <div className="l-container">
          <Reveal className="l-head">
            <span className="kicker">Features</span>
            <h2>Everything a new team needs, <span className="ink-hl">in one place</span></h2>
            <p>Discovery, collaboration and progress tracking that work together.</p>
          </Reveal>
          <Stagger className="features-grid" gap={0.08}>
            {features.map(({ icon: Icon, title, text }, i) => (
              <StaggerItem className={`feature feature-${i}`} key={title} whileHover={{ y: -4 }}>
                <div className="feature-icon"><Icon /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="l-section" id="quiz">
        <div className="l-container">
          <Reveal className="l-head">
            <span className="kicker">Founder quiz</span>
            <h2>What kind of founder <span className="ink-hl">are you?</span></h2>
            <p>Six quick questions reveal your strengths and the kind of co-founder who would balance them. Your answers stay on this device.</p>
          </Reveal>
          <Reveal className="card quiz-card quiz-landing"><FounderQuiz /></Reveal>
        </div>
      </section>

      <section className="l-section alt" id="stories">
        <div className="l-container">
          <Reveal className="l-head">
            <span className="kicker">Stories</span>
            <h2>Teams that <span className="ink-hl">started here</span></h2>
          </Reveal>
          <Stagger className="quote-grid" gap={0.12}>
            {quotes.map(([text, person, role], i) => (
              <StaggerItem as="figure" className="quote" key={person.id} style={{ margin: 0, rotate: [-1.5, 1, -0.5][i] }}
                whileHover={{ rotate: 0, y: -6 }}>
                <span className="quote-mark">“</span>
                <p>{text}</p>
                <figcaption className="row">
                  <Avatar user={person} size={36} />
                  <div><div className="strong small">{person.name}</div><div className="tiny muted">{role}</div></div>
                </figcaption>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <Reveal className="cta-band">
        <motion.div className="cta-blob" animate={{ scale: [1, 1.25, 1], rotate: [0, 40, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
        <span className="kicker" style={{ color: "var(--lime)" }}>Ready when you are</span>
        <h2>Your co-founder is <span className="hl">already here.</span></h2>
        <p>Create a free profile in two minutes and see who you match with.</p>
        <motion.div style={{ display: "inline-block" }} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
          <Link to={user ? "/dashboard" : "/register"} className="btn btn-lg cta-btn">Get started for free <ArrowRight /></Link>
        </motion.div>
      </Reveal>

      <footer className="l-footer">
        <div className="l-container">
          <Logo />
          <span>© {new Date().getFullYear()} FOUNDRX · Built for Front End Engineering-II</span>
        </div>
      </footer>
    </div>
  );
}
