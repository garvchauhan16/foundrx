import { Router } from "express";
import { query } from "../db.js";
import { STAGES, AVAILABILITY, EXPERIENCE, PROJECT_STATUS, MILESTONE_STATUS, PRIORITY } from "../lib/domain.js";

const router = Router();

export const INDUSTRIES = [
  "AI", "SaaS", "Fintech", "EdTech", "HealthTech", "Climate", "E-commerce",
  "Developer Tools", "Social Impact", "Gaming", "AgriTech", "Creator Economy", "Other",
];

// GET /api/meta — option lists for forms and filters (single source of truth)
router.get("/", async (_req, res) => {
  // Identical for every visitor and rarely changes: let the browser keep it for 5 minutes and
  // Vercel's edge for an hour, so most page loads don't wake the function or touch the database.
  res.set("Cache-Control", "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400");
  const [skills, interests] = await Promise.all([
    query("SELECT name, category FROM skills ORDER BY category, name"),
    query("SELECT name FROM interests ORDER BY name"),
  ]);
  res.json({
    skills,
    interests: interests.map((i) => i.name),
    industries: INDUSTRIES,
    stages: STAGES,
    availability: AVAILABILITY,
    experience: EXPERIENCE,
    projectStatus: PROJECT_STATUS,
    milestoneStatus: MILESTONE_STATUS,
    priority: PRIORITY,
  });
});

export default router;
