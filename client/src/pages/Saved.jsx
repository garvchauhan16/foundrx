import { useState } from "react";
import { Heart } from "lucide-react";
import { api } from "../lib/api.js";
import { useFetch } from "../hooks/index.js";
import { useSaved } from "../context/SavedContext.jsx";
import { ButtonLink, EmptyState, ErrorState, PageHeader, SkeletonCards, Tabs } from "../components/ui.jsx";
import { BuilderCard, StartupCard } from "../components/cards.jsx";
import { Stagger, StaggerItem } from "../components/motion.jsx";
import ConnectModal from "../components/ConnectModal.jsx";

export default function Saved() {
  const saved = useSaved();
  const [tab, setTab] = useState("builders");
  const [target, setTarget] = useState(null);
  const { data, error, loading, reload, setData } = useFetch(() => api.get("/bookmarks"));

  if (error) return <ErrorState error={error} onRetry={reload} />;
  // Hide items you've just un-saved without refetching.
  const builders = data?.builders.filter((b) => saved.isSaved("builder", b.id)) ?? [];
  const startups = data?.startups.filter((s) => saved.isSaved("startup", s.id)) ?? [];

  return (
    <>
      <PageHeader title="Saved" description="Your shortlist. Come back when you're ready to reach out." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "builders", label: "Builders", count: builders.length }, { value: "startups", label: "Startups", count: startups.length }]} />
      {loading && !data ? <SkeletonCards count={3} /> : tab === "builders" ? (
        builders.length ? (
          <Stagger className="grid grid-cards" inView={false}>
            {builders.map((b) => <StaggerItem key={b.id}><BuilderCard builder={b} onConnect={() => setTarget(b)} /></StaggerItem>)}
          </Stagger>
        ) : (
          <div className="card"><EmptyState icon={Heart} title="No saved builders" action={<ButtonLink to="/builders">Discover builders</ButtonLink>}>Tap the heart on a builder to keep them here.</EmptyState></div>
        )
      ) : startups.length ? (
        <Stagger className="grid grid-cards" inView={false}>
          {startups.map((s) => <StaggerItem key={s.id}><StartupCard startup={s} /></StaggerItem>)}
        </Stagger>
      ) : (
        <div className="card"><EmptyState icon={Heart} title="No saved startups" action={<ButtonLink to="/startups">Browse startups</ButtonLink>}>Tap the heart on a startup to keep it here.</EmptyState></div>
      )}
      {target && <ConnectModal builder={target} onClose={() => setTarget(null)} onSent={(res) => { setData((d) => ({ ...d, builders: d.builders.map((x) => (x.id === target.id ? { ...x, connection: res } : x)) })); setTarget(null); }} />}
    </>
  );
}
