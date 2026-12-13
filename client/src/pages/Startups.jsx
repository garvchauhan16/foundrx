import { useState } from "react";
import { useSearchParams } from "react-router";
import { Plus, Rocket, Search, X } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useDebounce, useFetch } from "../hooks/index.js";
import { Button, ButtonLink, EmptyState, ErrorState, PageHeader, Pagination, SkeletonCards } from "../components/ui.jsx";
import { StartupCard } from "../components/cards.jsx";

export default function Startups() {
  const { meta } = useApp();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const debounced = useDebounce(search, 350);

  const filters = {
    industry: params.get("industry") ?? "",
    stage: params.get("stage") ?? "",
    skill: params.get("skill") ?? "",
    mine: params.get("mine") ?? "",
    page: Number(params.get("page") ?? 1),
  };
  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) (v ? next.set(k, v) : next.delete(k));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  const { data, error, loading, reload } = useFetch(
    () => api.get("/startups", { ...filters, search: debounced, limit: 12 }),
    [debounced, params.toString()]
  );

  const hasFilters = debounced || filters.industry || filters.stage || filters.skill;

  return (
    <>
      <PageHeader
        title="Startups"
        description="Find an idea worth joining, or list your own and recruit a team."
        actions={<ButtonLink to="/startups/new" variant="primary" icon={Plus}>List a startup</ButtonLink>}
      />

      <div className="between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div className="segmented">
          <button className={!filters.mine ? "active" : ""} onClick={() => update({ mine: "" })}>All startups</button>
          <button className={filters.mine ? "active" : ""} onClick={() => update({ mine: "true" })}>My teams</button>
        </div>
      </div>

      <div className="filters">
        <div className="input-icon">
          <Search />
          <input className="input" placeholder="Search startups" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search startups" />
        </div>
        <select className="select" value={filters.industry} onChange={(e) => update({ industry: e.target.value })} aria-label="Industry">
          <option value="">All industries</option>
          {meta?.industries.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select className="select" value={filters.stage} onChange={(e) => update({ stage: e.target.value })} aria-label="Stage">
          <option value="">Any stage</option>
          {meta?.stages.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.skill} onChange={(e) => update({ skill: e.target.value })} aria-label="Skill needed">
          <option value="">Any skill needed</option>
          {meta?.skills.map((s) => <option key={s.name}>{s.name}</option>)}
        </select>
        {hasFilters && <Button variant="ghost" size="sm" icon={X} onClick={() => { setSearch(""); update({ industry: "", stage: "", skill: "", search: "" }); }}>Clear</Button>}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <SkeletonCards />
      ) : data.startups.length === 0 ? (
        <div className="card">
          <EmptyState icon={Rocket} title={filters.mine ? "You're not on a startup team yet" : "No startups found"}
            action={<ButtonLink to="/startups/new" variant="primary" icon={Plus}>List a startup</ButtonLink>}>
            {filters.mine ? "List your own idea, or apply to join one." : "Try different filters, or be the first to list one."}
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="grid grid-cards" style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.15s" }}>
            {data.startups.map((s) => <StartupCard key={s.id} startup={s} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => update({ page: String(page) })} />
        </>
      )}
    </>
  );
}
