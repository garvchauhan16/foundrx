// Skill categories, used by the radar charts and the "who complements me" logic.
export const CATEGORIES = ["Engineering", "Design", "Product", "Business", "Marketing"];

export const CATEGORY_COLORS = {
  Engineering: "#7a5cff",
  Design: "#ff5a1f",
  Product: "#2f9e6b",
  Business: "#c98a00",
  Marketing: "#e0478a",
};

/** Count of a person's skills per category. `catalog` is meta.skills: [{ name, category }]. */
export function categoryCounts(skills = [], catalog = []) {
  const byName = new Map(catalog.map((s) => [s.name, s.category]));
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  for (const s of skills) {
    const c = byName.get(s);
    if (c) counts[c] += 1;
  }
  return counts;
}

/** 0..1 strength per category (three skills in an area counts as full strength). */
export function radarValues(counts) {
  return CATEGORIES.map((c) => Math.min(1, (counts[c] ?? 0) / 3));
}

/** Union of several people's skills. */
export const mergeSkills = (...lists) => [...new Set(lists.flat())];

/** The categories where `other` brings something `me` lacks. */
export function complementaryCategories(meCounts, otherCounts) {
  return CATEGORIES.filter((c) => !meCounts[c] && otherCounts[c]);
}

/** Categories you are weakest in, weakest first (used to suggest who to look for). */
export function weakestCategories(counts, n = 2) {
  return [...CATEGORIES].sort((a, b) => (counts[a] ?? 0) - (counts[b] ?? 0)).slice(0, n);
}
