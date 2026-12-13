import { Link } from "react-router";
import {
  ArrowRight, Check, Sparkles, Users, Rocket, MessageSquare, ListChecks, ShieldCheck, BarChart3, Moon, Sun,
} from "lucide-react";
import { Logo } from "../components/Logo.jsx";
import { Avatar, AvatarStack, MatchRing, StatusBadge } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";

const people = [
  { id: 1, name: "Alex Rivera", avatarColor: "#0EA5E9" },
  { id: 2, name: "Priya Sharma", avatarColor: "#EC4899" },
  { id: 3, name: "Rohan Mehta", avatarColor: "#10B981" },
  { id: 4, name: "Sara Khan", avatarColor: "#F59E0B" },
];

const features = [
  { icon: Sparkles, title: "Compatibility you can explain", text: "Every match comes with the reasons behind it: shared interests, complementary skills and matching availability." },
  { icon: Rocket, title: "Startup listings", text: "Post your idea with the roles you need, or browse startups by industry, stage and skills." },
  { icon: Users, title: "Founding teams", text: "Invite your connections, review applications and keep every team member in one place." },
  { icon: MessageSquare, title: "Direct messages", text: "Talk to your connections without leaving the platform. No more scattered group chats." },
  { icon: ListChecks, title: "Projects & milestones", text: "Break the MVP into milestones, assign owners and see progress update as work gets done." },
  { icon: BarChart3, title: "Progress at a glance", text: "A dashboard and analytics that show where your network, applications and projects stand." },
];

export default function Landing() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useApp();

  return (
    <div className="landing">
      <header className="l-nav">
        <div className="l-container">
          <Logo />
          <nav className="l-links">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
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
        </div>
      </header>

      <section className="hero">
        <div className="l-container hero-grid">
          <div>
            <span className="eyebrow"><b>New</b> Messaging between connections is live</span>
            <h1>Find the co-founder <span className="accent">your idea deserves.</span></h1>
            <p className="hero-sub">
              FOUNDRX matches students and early builders by skills, interests and availability,
              then gives your new team the tools to ship the first version together.
            </p>
            <div className="hero-cta">
              <Link to={user ? "/dashboard" : "/register"} className="btn btn-primary btn-lg">
                {user ? "Go to dashboard" : "Create your profile"} <ArrowRight />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">Try the demo</Link>
            </div>
            <div className="hero-proof">
              <AvatarStack users={people} size={30} />
              <span>Built for students, hackers and first-time founders</span>
            </div>
          </div>

          <div className="mock" aria-hidden="true">
            <div className="mock-float two row">
              <StatusBadge status="accepted" label="Application accepted" />
            </div>
            <div className="mock-card mock-main">
              <div className="row" style={{ gap: 12 }}>
                <Avatar user={{ name: "Alex Rivera", avatarColor: "#0EA5E9" }} size={48} />
                <div className="grow">
                  <div className="strong">Alex Rivera</div>
                  <div className="small muted">Full-stack Engineer · IIT Delhi</div>
                </div>
                <MatchRing score={92} size={52} />
              </div>
              <div className="mock-reasons">
                <div className="mock-reason"><Check /> You both care about SaaS and AI</div>
                <div className="mock-reason"><Check /> Brings engineering skills you don't have</div>
                <div className="mock-reason"><Check /> Same availability (full-time)</div>
              </div>
              <div className="row-wrap" style={{ marginBottom: 16 }}>
                {["React", "Node.js", "TypeScript", "Cloud & DevOps"].map((s) => <span key={s} className="tag">{s}</span>)}
              </div>
              <div className="row">
                <span className="btn btn-primary btn-sm" style={{ flex: 1 }}>Connect</span>
                <span className="btn btn-secondary btn-sm" style={{ flex: 1 }}>View profile</span>
              </div>
            </div>
            <div className="mock-float one">
              <div className="small strong">StudySync MVP</div>
              <div className="tiny muted" style={{ margin: "2px 0 8px" }}>3 of 5 milestones done</div>
              <div className="progress" style={{ width: 170 }}><span style={{ width: "60%" }} /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="l-stats">
        <div className="l-container">
          {[["Free", "For students"], ["2 min", "To set up a profile"], ["22", "Skills to match on"], ["1:1", "Messaging built in"]].map(([n, l]) => (
            <div className="l-stat" key={l}><strong>{n}</strong><span>{l}</span></div>
          ))}
        </div>
      </section>

      <section className="l-section" id="how">
        <div className="l-container">
          <div className="l-head">
            <span className="kicker">How it works</span>
            <h2>From idea to founding team in three steps</h2>
            <p>No cold DMs, no guesswork. Tell us what you bring and what you need.</p>
          </div>
          <div className="steps-grid">
            {[
              ["Build your profile", "Add your skills, the problems you care about and how much time you can give."],
              ["Get matched", "See builders ranked by compatibility, with clear reasons for every match."],
              ["Start building", "Connect, form a team, plan milestones and track progress together."],
            ].map(([title, text], i) => (
              <div className="step-card" key={title}>
                <div className="step-num">0{i + 1}</div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section alt" id="features">
        <div className="l-container">
          <div className="l-head">
            <span className="kicker">Features</span>
            <h2>Everything a new team needs, in one place</h2>
            <p>Discovery, collaboration and progress tracking that work together.</p>
          </div>
          <div className="features-grid">
            {features.map(({ icon: Icon, title, text }) => (
              <div className="feature" key={title}>
                <div className="feature-icon"><Icon /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section" id="stories">
        <div className="l-container">
          <div className="l-head">
            <span className="kicker">Stories</span>
            <h2>Teams that started here</h2>
          </div>
          <div className="quote-grid">
            {[
              ["I found my CTO in under two weeks. The match reasons made the first conversation easy because we already knew why we fit.", people[1], "Co-founder, StudySync"],
              ["We used milestones to plan our hackathon project and kept using them after we won. It became our whole roadmap.", people[2], "ML lead, PulseCheck"],
              ["As a non-technical founder, seeing who brings the skills I lack changed how I looked for a team.", people[3], "Growth, KiranaPay"],
            ].map(([text, person, role]) => (
              <figure className="quote" key={person.id} style={{ margin: 0 }}>
                <p>“{text}”</p>
                <figcaption className="row">
                  <Avatar user={person} size={34} />
                  <div><div className="strong small">{person.name}</div><div className="tiny muted">{role}</div></div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <div className="cta-band">
        <ShieldCheck style={{ width: 28, height: 28, color: "#a5b4fc", marginBottom: 12 }} />
        <h2>Your co-founder is already here.</h2>
        <p>Create a free profile in two minutes and see who you match with.</p>
        <Link to={user ? "/dashboard" : "/register"} className="btn btn-secondary btn-lg">Get started for free <ArrowRight /></Link>
      </div>

      <footer className="l-footer">
        <div className="l-container">
          <Logo />
          <span>© {new Date().getFullYear()} FOUNDRX · Built for Front End Engineering-II</span>
        </div>
      </footer>
    </div>
  );
}
