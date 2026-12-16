// Journey stages, founder level and achievements. All derived from data the API already returns,
// so nothing extra is stored and the numbers can't drift out of sync.
import { Compass, Users, UsersRound, FolderKanban, Rocket, Sparkles, UserPlus, Send, Flag, Target, Trophy, Brain, Handshake } from "lucide-react";

/** How complete the profile is, to nudge people to fill it in. */
export function profileCompleteness(u) {
  const checks = [u.headline, u.college, u.location, u.bio, u.avatarUrl, u.skills?.length >= 3, u.interests?.length >= 2, u.goals?.length];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export const hasQuiz = () => {
  try { return Boolean(localStorage.getItem("foundrx-archetype")); } catch { return false; }
};

/** The five stages from "just signed up" to "shipped". */
export const JOURNEY = [
  { key: "profile", title: "Profile", icon: Sparkles, blurb: "Tell people who you are",
    detail: "Add a headline, three or more skills, your interests and a short bio. Complete profiles get far better matches.",
    done: (s, u) => profileCompleteness(u) >= 80, progress: (s, u) => `${profileCompleteness(u)}% complete`, cta: { label: "Finish your profile", to: "/profile" } },
  { key: "network", title: "Network", icon: Users, blurb: "Meet your people",
    detail: "Send connection requests to builders whose skills fill your gaps. Add a note, because people accept requests that say why.",
    done: (s) => s.connections.accepted >= 3, progress: (s) => `${s.connections.accepted} of 3 connections`, cta: { label: "Discover builders", to: "/builders" } },
  { key: "team", title: "Team", icon: UsersRound, blurb: "Form a founding team",
    detail: "List your startup or apply to one. A team forms when a founder accepts an application or an invite.",
    done: (s) => s.teams >= 1, progress: (s) => (s.teams ? `${s.teams} on a team` : "Not on a team yet"), cta: { label: "Browse startups", to: "/startups" } },
  { key: "build", title: "Build", icon: FolderKanban, blurb: "Plan the first version",
    detail: "Create a project and break it into milestones with owners and dates. Templates get you started in one click.",
    done: (s) => s.projects.total >= 1 && s.milestones.total >= 3, progress: (s) => `${s.milestones.total} milestones planned`, cta: { label: "Start a project", to: "/projects" } },
  { key: "ship", title: "Ship", icon: Rocket, blurb: "Get it in front of users",
    detail: "Finish milestones and complete a project. Shipping something small beats planning something perfect.",
    done: (s) => s.projects.completed >= 1 || (s.milestones.total >= 5 && s.milestones.completionRate >= 60), progress: (s) => `${s.milestones.completionRate}% of milestones done`, cta: { label: "Open milestones", to: "/milestones" } },
];

export function journeyState(stats, user) {
  const steps = JOURNEY.map((j) => ({ ...j, isDone: Boolean(j.done(stats, user)), progressText: j.progress(stats, user) }));
  const current = steps.findIndex((s) => !s.isDone);
  return { steps, current: current === -1 ? steps.length - 1 : current, finished: current === -1 };
}

const LEVELS = ["Explorer", "Networker", "Co-founder", "Builder", "Founder", "Visionary"];
export const XP_PER_LEVEL = 150;

export function xpFor(stats, user) {
  return Math.round(
    profileCompleteness(user) * 0.8 +
    stats.connections.accepted * 20 +
    stats.applications.sent.total * 8 + stats.applications.sent.accepted * 30 +
    stats.teams * 40 +
    stats.projects.total * 25 + stats.projects.completed * 60 +
    stats.milestones.completed * 15 +
    (hasQuiz() ? 25 : 0)
  );
}

export function levelFor(xp) {
  const level = Math.floor(xp / XP_PER_LEVEL);
  return {
    level: level + 1,
    title: LEVELS[Math.min(level, LEVELS.length - 1)],
    into: xp - level * XP_PER_LEVEL,
    next: XP_PER_LEVEL,
    pct: Math.round(((xp - level * XP_PER_LEVEL) / XP_PER_LEVEL) * 100),
  };
}

export const ACHIEVEMENTS = [
  { key: "profile", icon: Sparkles, title: "Look the part", text: "Complete 80% of your profile", test: (s, u) => ({ done: profileCompleteness(u) >= 80, value: profileCompleteness(u), goal: 80 }) },
  { key: "first-connection", icon: UserPlus, title: "First handshake", text: "Make your first connection", test: (s) => ({ done: s.connections.accepted >= 1, value: s.connections.accepted, goal: 1 }) },
  { key: "five-connections", icon: Handshake, title: "Well connected", text: "Reach 5 connections", test: (s) => ({ done: s.connections.accepted >= 5, value: s.connections.accepted, goal: 5 }) },
  { key: "apply", icon: Send, title: "Raise your hand", text: "Apply to a startup", test: (s) => ({ done: s.applications.sent.total >= 1, value: s.applications.sent.total, goal: 1 }) },
  { key: "team", icon: UsersRound, title: "Team player", text: "Join or found a team", test: (s) => ({ done: s.teams >= 1, value: s.teams, goal: 1 }) },
  { key: "project", icon: FolderKanban, title: "Plan maker", text: "Create your first project", test: (s) => ({ done: s.projects.total >= 1, value: s.projects.total, goal: 1 }) },
  { key: "ms5", icon: Flag, title: "On a roll", text: "Complete 5 milestones", test: (s) => ({ done: s.milestones.completed >= 5, value: s.milestones.completed, goal: 5 }) },
  { key: "ms10", icon: Target, title: "Relentless", text: "Complete 10 milestones", test: (s) => ({ done: s.milestones.completed >= 10, value: s.milestones.completed, goal: 10 }) },
  { key: "finisher", icon: Trophy, title: "Finisher", text: "Complete a whole project", test: (s) => ({ done: s.projects.completed >= 1, value: s.projects.completed, goal: 1 }) },
  { key: "quiz", icon: Brain, title: "Know thyself", text: "Take the founder-type quiz", test: () => ({ done: hasQuiz(), value: hasQuiz() ? 1 : 0, goal: 1 }) },
];

export function achievementState(stats, user) {
  return ACHIEVEMENTS.map((a) => ({ ...a, ...a.test(stats, user) }));
}

export { Compass };
