// Content for the founder toolkit: the founder-type quiz, first-call question decks and project templates.
import { CATEGORIES } from "./skills.js";

/* Founder type quiz ------------------------------------------------------- */
// Each answer adds points to one or two of the five areas.
export const ARCHETYPES = {
  Engineering: { name: "The Builder", emoji: "🛠️", color: "#7a5cff", tagline: "You turn ideas into working things.",
    text: "You're happiest with a problem and a keyboard. Your instinct is to prototype first and discuss later, which is a superpower early on. Watch out for building things nobody asked for.",
    needs: "Someone who talks to users and sells what you build." },
  Design: { name: "The Craftsperson", emoji: "🎨", color: "#ff5a1f", tagline: "You make things people actually want to use.",
    text: "You notice the friction everyone else walks past. Products you touch feel obvious in hindsight. Watch out for polishing before you've validated.",
    needs: "Someone to build fast and someone to get it in front of people." },
  Product: { name: "The Strategist", emoji: "🧭", color: "#2f9e6b", tagline: "You decide what's worth building.",
    text: "You turn messy problems into clear priorities and keep a team pointed at the right thing. Watch out for planning that never ships.",
    needs: "A strong builder who can move on your priorities." },
  Business: { name: "The Dealmaker", emoji: "🤝", color: "#c98a00", tagline: "You find the money, the customers and the partners.",
    text: "You're comfortable with rejection and love a close. You see the business model before the product exists. Watch out for promising what isn't built.",
    needs: "A technical co-founder you trust to deliver." },
  Marketing: { name: "The Storyteller", emoji: "📣", color: "#e0478a", tagline: "You make people care.",
    text: "You know how to find an audience and keep it. You turn a product into a movement. Watch out for attention without retention.",
    needs: "A builder and a product-minded partner to give you something worth telling." },
};

export const QUIZ = [
  { q: "It's Friday night and you have a free hour. You…", options: [
    { t: "Hack on a side project", w: { Engineering: 2 } },
    { t: "Redesign an app that annoys you", w: { Design: 2 } },
    { t: "Write down a plan for the week ahead", w: { Product: 2 } },
    { t: "Message three people you'd like to work with", w: { Business: 2 } },
  ] },
  { q: "Your team hits a wall. What do you reach for first?", options: [
    { t: "Open the code and dig in", w: { Engineering: 2 } },
    { t: "Sketch the user's journey to find the real problem", w: { Design: 1, Product: 1 } },
    { t: "Talk to ten users this week", w: { Product: 1, Marketing: 1 } },
    { t: "Look for a partner or customer who can unblock us", w: { Business: 2 } },
  ] },
  { q: "What would a friend say you're best at?", options: [
    { t: "Making things work", w: { Engineering: 2 } },
    { t: "Making things beautiful", w: { Design: 2 } },
    { t: "Making decisions", w: { Product: 2 } },
    { t: "Making people say yes", w: { Business: 1, Marketing: 1 } },
  ] },
  { q: "Pick a launch-day job.", options: [
    { t: "Fix the last bug before we go live", w: { Engineering: 2 } },
    { t: "Check every pixel of the landing page", w: { Design: 2 } },
    { t: "Write the post that goes on every channel", w: { Marketing: 2 } },
    { t: "Close our first paying customer", w: { Business: 2 } },
  ] },
  { q: "Which sounds the most fun?", options: [
    { t: "Shipping an MVP in a weekend", w: { Engineering: 1, Product: 1 } },
    { t: "Growing a newsletter from 0 to 10,000", w: { Marketing: 2 } },
    { t: "Running a user-research sprint", w: { Product: 1, Design: 1 } },
    { t: "Negotiating a first partnership", w: { Business: 2 } },
  ] },
  { q: "Your biggest fear in a startup?", options: [
    { t: "Building something that doesn't work", w: { Engineering: 2 } },
    { t: "Shipping something that feels bad to use", w: { Design: 2 } },
    { t: "Working on the wrong thing for months", w: { Product: 2 } },
    { t: "Running out of money or customers", w: { Business: 1, Marketing: 1 } },
  ] },
];

export function scoreQuiz(answers) {
  const totals = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  answers.forEach((optIndex, qi) => {
    const w = QUIZ[qi]?.options[optIndex]?.w ?? {};
    for (const [k, v] of Object.entries(w)) totals[k] += v;
  });
  const ranked = [...CATEGORIES].sort((a, b) => totals[b] - totals[a]);
  const max = Math.max(...Object.values(totals), 1);
  return { totals, ranked, top: ranked[0], weakest: [...ranked].reverse().slice(0, 2), norm: CATEGORIES.map((c) => totals[c] / max) };
}

/* First-call question decks ------------------------------------------------ */
export const DECKS = [
  { key: "why", label: "Why & vision", color: "#7a5cff", cards: [
    { q: "Why do you want to start a company, and why now?", why: "Motivations that differ (money vs impact vs freedom) show up as conflict later." },
    { q: "What problem would you work on for five years even if it never got big?", why: "Tells you whether the idea is a real obsession or a passing interest." },
    { q: "Where do you want this to be in three years?", why: "A lifestyle business and a venture-backed rocket need very different people." },
    { q: "What does success look like for you personally?", why: "Surfaces whether you're optimising for the same outcome." },
    { q: "What would make you walk away from this?", why: "Knowing each other's red lines early avoids nasty surprises." },
  ] },
  { key: "time", label: "Time & commitment", color: "#ff5a1f", cards: [
    { q: "How many hours a week can you really give, starting now?", why: "Uneven commitment is the most common source of resentment between co-founders." },
    { q: "When could you go full-time, and what would need to be true?", why: "Sets a shared timeline for the leap." },
    { q: "What else is competing for your time (exams, job, family)?", why: "Honest constraints beat hidden ones." },
    { q: "What does your typical week look like? When are you free to work?", why: "Helps you plan overlapping hours and syncs." },
    { q: "If we get a great offer or internship, how would we handle it?", why: "Better to decide the rules before the temptation." },
  ] },
  { key: "money", label: "Money & equity", color: "#2f9e6b", cards: [
    { q: "How do we split equity, and what would change that split?", why: "Open conversation now is cheaper than a dispute later. The equity calculator can help." },
    { q: "Are we putting in our own money? How much, and what's off-limits?", why: "Aligns expectations about risk." },
    { q: "How long can each of us go without a salary?", why: "Defines the runway you can each tolerate." },
    { q: "What happens to your shares if you leave in a year?", why: "Introduces vesting without it feeling like a threat." },
    { q: "Do we want to raise money, bootstrap, or see what happens?", why: "Different paths need different intensity." },
  ] },
  { key: "work", label: "Working style", color: "#c98a00", cards: [
    { q: "How do you like to get feedback, and how do you give it?", why: "Feedback style mismatches feel like personal criticism." },
    { q: "Tell me about a time you disagreed with someone and how it ended.", why: "Past behaviour predicts how you'll handle conflict." },
    { q: "Who makes the final call on product, on hiring, on money?", why: "Clear ownership prevents deadlocks." },
    { q: "What do you need from a co-founder when things get stressful?", why: "Stress is guaranteed. Plan how to support each other." },
    { q: "How do we make decisions when we disagree?", why: "A tie-break rule saves hours of argument." },
  ] },
  { key: "truth", label: "Hard truths", color: "#e0478a", cards: [
    { q: "What's your biggest weakness that could slow us down?", why: "Admitting gaps early lets the other person cover them." },
    { q: "What's something you're worried about with us working together?", why: "Better said now than assumed." },
    { q: "Have you ever quit something halfway? What happened?", why: "Not a trap. It shows how you handle the dip." },
    { q: "How will we know when it's time to stop or pivot?", why: "Sets the criteria before emotions are involved." },
    { q: "What would you want me to tell you if I thought you were wrong?", why: "Invites honesty and sets the tone for the whole partnership." },
  ] },
];

/* Project templates -------------------------------------------------------- */
// offset = days after the project start date; each becomes a milestone.
export const PROJECT_TEMPLATES = [
  { key: "mvp", name: "MVP in 6 weeks", blurb: "Validate, design, build, beta-test, launch.", days: 42, milestones: [
    { title: "Interview 15 potential users", offset: 7, priority: "High" },
    { title: "Define the one core feature", offset: 10, priority: "High" },
    { title: "Design key screens and flow", offset: 17, priority: "Medium" },
    { title: "Build the core feature", offset: 31, priority: "High" },
    { title: "Closed beta with 20 users", offset: 38, priority: "Medium" },
    { title: "Fix top issues and launch", offset: 42, priority: "High" },
  ] },
  { key: "hack", name: "Hackathon weekend", blurb: "From idea to demo in 48 hours.", days: 2, milestones: [
    { title: "Pick the problem and the one-line pitch", offset: 0, priority: "High" },
    { title: "Split tasks and set up the repo", offset: 0, priority: "Medium" },
    { title: "Build a working demo", offset: 1, priority: "High" },
    { title: "Prepare the 3-minute pitch", offset: 2, priority: "High" },
  ] },
  { key: "validate", name: "Landing page & validation", blurb: "Test demand before writing code.", days: 21, milestones: [
    { title: "Write the problem and promise in one sentence", offset: 2, priority: "High" },
    { title: "Build a landing page with a waitlist", offset: 7, priority: "Medium" },
    { title: "Drive 200 visitors from communities", offset: 14, priority: "Medium" },
    { title: "Call 10 sign-ups and decide: go or pivot", offset: 21, priority: "High" },
  ] },
  { key: "launch", name: "Launch campaign", blurb: "Plan and run a campus or online launch.", days: 30, milestones: [
    { title: "Define audience and launch goal", offset: 3, priority: "High" },
    { title: "Create launch assets (video, posts, visuals)", offset: 12, priority: "Medium" },
    { title: "Line up 10 early supporters", offset: 18, priority: "Medium" },
    { title: "Launch day", offset: 24, priority: "High" },
    { title: "Review results and plan next steps", offset: 30, priority: "Low" },
  ] },
];

/* Conversation openers ------------------------------------------------------ */
/** Short, specific notes to send with a connection request, based on what you share. */
export function icebreakers(me, them) {
  const first = (them.name || "there").split(" ")[0];
  const out = [];
  const m = them.match;
  if (m?.sharedInterests?.length) out.push(`Hi ${first}! I noticed we're both into ${m.sharedInterests.slice(0, 2).join(" and ")}. What are you working on in that space?`);
  if (m?.complementaryAreas?.length) out.push(`Hi ${first}, I'm more on the ${(me.headline || "product").toLowerCase()} side and you bring ${m.complementaryAreas[0].toLowerCase()}. Would you be up for a 20-minute chat about working together?`);
  const mutualSkill = them.skills?.find((s) => me.skills?.includes(s));
  if (mutualSkill) out.push(`Hi ${first}! Fellow ${mutualSkill} person here. I'd love to swap notes on what you're building.`);
  if (me.college && them.college && me.college === them.college) out.push(`Hi ${first}! Fellow ${me.college} student here. Are you working on anything you'd want a co-founder for?`);
  out.push(`Hi ${first}, I came across your profile and liked your background. I'm looking for people to build with. Open to a quick chat?`);
  return [...new Set(out)].slice(0, 3);
}
