import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Search, Users, X } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useDebounce, useFetch, useAction } from "../hooks/index.js";
import { Button, EmptyState, ErrorState, PageHeader, Pagination, SkeletonCards } from "../components/ui.jsx";
import { BuilderCard } from "../components/cards.jsx";

export default function Builders() {
  const { meta, toast } = useApp();
  const [run] = useAction(toast);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const debounced = useDebounce(search, 350);
  // Keep the box in sync when the top-bar search changes the URL.
  const urlSearch = params.get("search") ?? "";
  useEffect(() => setSearch(urlSearch), [urlSearch]);
  const [connecting, setConnecting] = useState(null);

  const filters = {
    skill: params.get("skill") ?? "",
    interest: params.get("interest") ?? "",
    availability: params.get("availability") ?? "",
    sort: params.get("sort") ?? "match",
    page: Number(params.get("page") ?? 1),
  };

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) (v ? next.set(k, v) : next.delete(k));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  const { data, error, loading, reload, setData } = useFetch(
    () => api.get("/builders", { ...filters, search: debounced, limit: 12 }),
    [debounced, params.toString()]
  );

  async function connect(b) {
    setConnecting(b.id);
    try {
      const res = await run(() => api.post("/connections", { userId: b.id }), `Request sent to ${b.name}`);
      setData((d) => ({ ...d, builders: d.builders.map((x) => (x.id === b.id ? { ...x, connection: res } : x)) }));
    } catch { /* toast shown */ }
    setConnecting(null);
  }

  const hasFilters = debounced || filters.skill || filters.interest || filters.availability;

  return (
    <>
      <PageHeader title="Discover builders" description={data ? `${data.total} builder${data.total === 1 ? "" : "s"} · ranked by how well you'd work together` : "Find people who complement your skills."} />

      <div className="filters">
        <div className="input-icon">
          <Search />
          <input className="input" placeholder="Search by name, role, college or bio" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search builders" />
        </div>
        <select className="select" value={filters.skill} onChange={(e) => update({ skill: e.target.value })} aria-label="Skill">
          <option value="">All skills</option>
          {meta?.skills.map((s) => <option key={s.name}>{s.name}</option>)}
        </select>
        <select className="select" value={filters.interest} onChange={(e) => update({ interest: e.target.value })} aria-label="Interest">
          <option value="">All interests</option>
          {meta?.interests.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select className="select" value={filters.availability} onChange={(e) => update({ availability: e.target.value })} aria-label="Availability">
          <option value="">Any availability</option>
          {meta?.availability.map((a) => <option key={a}>{a}</option>)}
        </select>
        <select className="select" value={filters.sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort">
          <option value="match">Best match</option>
          <option value="recent">Newest</option>
          <option value="name">Name</option>
        </select>
        {hasFilters && <Button variant="ghost" size="sm" icon={X} onClick={() => { setSearch(""); setParams({}, { replace: true }); }}>Clear</Button>}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <SkeletonCards />
      ) : data.builders.length === 0 ? (
        <div className="card">
          <EmptyState icon={Users} title="No builders found">Try a different search or remove some filters.</EmptyState>
        </div>
      ) : (
        <>
          <div className="grid grid-cards" style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.15s" }}>
            {data.builders.map((b) => <BuilderCard key={b.id} builder={b} busy={connecting === b.id} onConnect={() => connect(b)} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => update({ page: String(page) })} />
        </>
      )}
    </>
  );
}
