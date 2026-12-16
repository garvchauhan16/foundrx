import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { LayoutGrid, Layers, Scale, Search, Users, X } from "lucide-react";
import { api } from "../lib/api.js";
import { useApp } from "../context/AppContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useDebounce, useFetch } from "../hooks/index.js";
import { CATEGORIES, CATEGORY_COLORS } from "../lib/skills.js";
import { Avatar, Button, EmptyState, ErrorState, PageHeader, Pagination, Segmented, SkeletonCards } from "../components/ui.jsx";
import { BuilderCard } from "../components/cards.jsx";
import DiscoverDeck from "../components/DiscoverDeck.jsx";
import ConnectModal from "../components/ConnectModal.jsx";
import CompareModal from "../components/CompareModal.jsx";
import { spring } from "../components/motion.jsx";

export default function Builders() {
  const { meta } = useApp();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const debounced = useDebounce(search, 350);
  // Keep the box in sync when the URL changes (e.g. from the command palette).
  const urlSearch = params.get("search") ?? "";
  useEffect(() => setSearch(urlSearch), [urlSearch]);

  const [view, setView] = useState("grid");
  const [connectTarget, setConnectTarget] = useState(null);
  const [compare, setCompare] = useState([]);
  const [comparing, setComparing] = useState(false);

  const filters = {
    skill: params.get("skill") ?? "",
    category: params.get("category") ?? "",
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
    () => api.get("/builders", { ...filters, search: debounced, limit: view === "deck" ? 30 : 12 }),
    [debounced, params.toString(), view]
  );

  const toggleCompare = (b) => setCompare((c) => (c.some((x) => x.id === b.id) ? c.filter((x) => x.id !== b.id) : c.length < 2 ? [...c, b] : c));
  const markConnected = (builder, res) => {
    setData((d) => ({ ...d, builders: d.builders.map((x) => (x.id === builder.id ? { ...x, connection: res } : x)) }));
    setCompare((c) => c.map((x) => (x.id === builder.id ? { ...x, connection: res } : x)));
    setConnectTarget(null);
  };

  const hasFilters = debounced || filters.skill || filters.category || filters.interest || filters.availability;

  return (
    <>
      <PageHeader title="Discover builders" description={data ? `${data.total} builder${data.total === 1 ? "" : "s"} · ranked by how well you'd work together` : "Find people who complement your skills."}
        actions={<Segmented label="View" value={view} onChange={setView} options={[
          { value: "grid", label: <><LayoutGrid /> Grid</> }, { value: "deck", label: <><Layers /> Swipe</> },
        ]} />} />

      <div className="cat-pills" role="group" aria-label="Skill area">
        <button className={`cat-pill ${!filters.category ? "on" : ""}`} onClick={() => update({ category: "" })}>
          {!filters.category && <motion.span layoutId="cat-bg" className="cat-bg" transition={spring} />}<span>All areas</span>
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} className={`cat-pill ${filters.category === c ? "on" : ""}`} onClick={() => update({ category: filters.category === c ? "" : c })} style={{ "--c": CATEGORY_COLORS[c] }}>
            {filters.category === c && <motion.span layoutId="cat-bg" className="cat-bg" transition={spring} />}
            <span><i />{c}</span>
          </button>
        ))}
      </div>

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
      ) : view === "deck" ? (
        <div className="card dash-card deck-card-wrap" style={{ maxWidth: 520, margin: "0 auto" }}>
          <DiscoverDeck builders={data.builders} userId={user.id} onConnect={setConnectTarget} emptyHint="Change the filters above to see more people." />
        </div>
      ) : (
        <>
          <div className="grid grid-cards" style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.15s" }}>
            {data.builders.map((b) => (
              <BuilderCard key={b.id} builder={b} onConnect={() => setConnectTarget(b)}
                compare={{ selected: compare.some((x) => x.id === b.id), full: compare.length >= 2, onToggle: () => toggleCompare(b) }} />
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => update({ page: String(page) })} />
        </>
      )}

      <AnimatePresence>
        {compare.length > 0 && view === "grid" && (
          <motion.div className="compare-tray" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={spring}>
            <div className="row" style={{ gap: 8 }}>
              {compare.map((b) => (
                <button key={b.id} className="tray-person" onClick={() => toggleCompare(b)} title={`Remove ${b.name}`}><Avatar user={b} size={30} /><span className="small strong">{b.name.split(" ")[0]}</span><X /></button>
              ))}
              {compare.length < 2 && <span className="small muted">Pick one more to compare</span>}
            </div>
            <div className="row">
              <Button variant="ghost" size="sm" onClick={() => setCompare([])}>Clear</Button>
              <Button variant="primary" size="sm" icon={Scale} disabled={compare.length < 2} onClick={() => setComparing(true)}>Compare</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {connectTarget && <ConnectModal builder={connectTarget} onClose={() => setConnectTarget(null)} onSent={(res) => markConnected(connectTarget, res)} />}
      {comparing && compare.length === 2 && <CompareModal people={compare} onClose={() => setComparing(false)} onConnect={(b) => { setComparing(false); setConnectTarget(b); }} />}
    </>
  );
}
