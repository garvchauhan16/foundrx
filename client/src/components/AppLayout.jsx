import { Suspense, useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  LayoutDashboard, Users, Rocket, Send, UserPlus, MessageSquare, UsersRound, FolderKanban,
  ListChecks, BarChart3, Bell, Search, Moon, Sun, Menu as MenuIcon, LogOut, Settings, User, Plus, Heart, Wrench, CircleHelp,
} from "lucide-react";
import { motion } from "motion/react";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { api } from "../lib/api.js";
import { useInterval } from "../hooks/index.js";
import { Avatar, IconButton, Loader, Menu, ProgressBar } from "./ui.jsx";
import { LogoMark } from "./Logo.jsx";
import CommandPalette from "./CommandPalette.jsx";
import Tour from "./Tour.jsx";
import { SavedProvider, useSaved } from "../context/SavedContext.jsx";
import { profileCompleteness } from "../lib/gamify.js";
import { easeOut, spring } from "./motion.jsx";

const NAV = [
  { section: null, items: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ] },
  { section: "Discover", items: [
    { to: "/builders", label: "Builders", icon: Users },
    { to: "/startups", label: "Startups", icon: Rocket },
    { to: "/saved", label: "Saved", icon: Heart, badge: "saved" },
  ] },
  { section: "Network", items: [
    { to: "/connections", label: "Connections", icon: UserPlus },
    { to: "/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
    { to: "/applications", label: "Applications", icon: Send },
    { to: "/team", label: "My Teams", icon: UsersRound },
  ] },
  { section: "Build", items: [
    { to: "/projects", label: "Projects", icon: FolderKanban },
    { to: "/milestones", label: "Milestones", icon: ListChecks },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/toolkit", label: "Toolkit", icon: Wrench },
  ] },
];

const tourKey = (id) => `foundrx-tour-${id}`;

export default function AppLayout() {
  return (
    <SavedProvider>
      <Shell />
    </SavedProvider>
  );
}

function Shell() {
  const saved = useSaved();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  // ⌘K / Ctrl+K opens the command palette from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const finishTour = useCallback(() => {
    setTourOpen(false);
    try { localStorage.setItem(tourKey(user.id), "1"); } catch { /* private mode */ }
  }, [user.id]);
  const startTour = useCallback(() => {
    navigate("/dashboard");
    setTimeout(() => setTourOpen(true), 450);
  }, [navigate]);

  // First visit to the dashboard: offer the tour once.
  useEffect(() => {
    if (location.pathname !== "/dashboard") return undefined;
    let seen = true;
    try { seen = localStorage.getItem(tourKey(user.id)) === "1"; } catch { /* private mode */ }
    if (seen) return undefined;
    const t = setTimeout(() => setTourOpen(true), 1600);
    return () => clearTimeout(t);
  }, [location.pathname, user.id]);

  const loadCounts = useCallback(() => {
    api.get("/notifications/summary").then(setCounts).catch(() => {});
  }, []);
  // Refresh badges on navigation and every 15 seconds.
  useEffect(() => { loadCounts(); setSidebarOpen(false); }, [location.pathname, loadCounts]);
  useInterval(loadCounts, 15000);

  const completeness = profileCompleteness(user);

  return (
    <div className="shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <Link to="/dashboard" className="brand"><LogoMark /><span className="brand-name">FOUNDR<em>X</em></span></Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((group) => (
            <div key={group.section ?? "main"}>
              {group.section && <div className="nav-label">{group.section}</div>}
              {group.items.map(({ to, label, icon: Icon, badge }) => (
                <NavLink key={to} to={to} data-tour={`nav-${to.slice(1)}`} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  {({ isActive }) => (
                    <>
                      <span className="nav-hover" />
                      {isActive && <motion.span layoutId="nav-pill" className="nav-pill" transition={spring} />}
                      <Icon /> <span>{label}</span>
                      {badge === "saved" ? (saved?.count > 0 && <span className="nav-count">{saved.count}</span>) : (badge && counts[badge] > 0 && <span className="nav-count">{counts[badge]}</span>)}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {completeness < 100 && (
          <div className="sidebar-card">
            <div className="between small"><span className="strong">Profile strength</span><span className="muted">{completeness}%</span></div>
            <ProgressBar value={completeness} />
            <Link to="/profile" className="small strong">Complete your profile →</Link>
          </div>
        )}
      </aside>

      <div className="main">
        <header className="topbar">
          <IconButton className="menu-toggle" label="Open menu" icon={MenuIcon} onClick={() => setSidebarOpen(true)} />
          <button className="topbar-search search-trigger" data-tour="search" onClick={() => setPaletteOpen(true)} aria-label="Search or jump to (Command K)">
            <Search />
            <span className="grow">Search builders, startups, pages…</span>
            <kbd>⌘K</kbd>
          </button>
          <div className="topbar-actions">
            <Link to="/startups/new" className="btn btn-primary btn-sm" style={{ marginRight: 6 }}><Plus /> New startup</Link>
            <IconButton label="Take the product tour" icon={CircleHelp} onClick={startTour} />
            <IconButton label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} icon={theme === "dark" ? Sun : Moon} onClick={toggleTheme} />
            <div style={{ position: "relative" }}>
              <IconButton label="Notifications" icon={Bell} onClick={() => navigate("/notifications")} />
              {counts.notifications > 0 && <span className="dot-badge">{counts.notifications > 9 ? "9+" : counts.notifications}</span>}
            </div>
            <Menu trigger={({ toggle }) => (
              <button className="user-btn" onClick={toggle} aria-label="Account menu"><Avatar user={user} size={32} /></button>
            )}>
              <div style={{ padding: "8px 10px 10px" }}>
                <div className="strong truncate">{user.name}</div>
                <div className="small muted truncate">{user.email}</div>
              </div>
              <div className="menu-sep" />
              <Link className="menu-item" to="/profile"><User /> My profile</Link>
              <Link className="menu-item" to="/settings"><Settings /> Settings</Link>
              <div className="menu-sep" />
              <button className="menu-item danger" onClick={async () => { await logout(); navigate("/"); }}><LogOut /> Sign out</button>
            </Menu>
          </div>
        </header>
        <motion.main className="content" key={location.pathname}
          // No filter here: even blur(0px) would make position: fixed children (like the compare tray) relative to the page.
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: easeOut }}>
          {/* Pages are code-split: the sidebar and header stay put while a page's code loads. */}
          <Suspense fallback={<Loader />}>
            <Outlet context={{ refreshCounts: loadCounts, startTour, openPalette: () => setPaletteOpen(true) }} />
          </Suspense>
        </motion.main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onTour={startTour} />
      <Tour open={tourOpen} onClose={finishTour} />
    </div>
  );
}
