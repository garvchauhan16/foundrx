import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  LayoutDashboard, Users, Rocket, Send, UserPlus, MessageSquare, UsersRound, FolderKanban,
  ListChecks, BarChart3, Bell, Search, Moon, Sun, Menu as MenuIcon, LogOut, Settings, User, Plus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { api } from "../lib/api.js";
import { useInterval } from "../hooks/index.js";
import { Avatar, IconButton, Menu, ProgressBar } from "./ui.jsx";
import { LogoMark } from "./Logo.jsx";

const NAV = [
  { section: null, items: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ] },
  { section: "Discover", items: [
    { to: "/builders", label: "Builders", icon: Users },
    { to: "/startups", label: "Startups", icon: Rocket },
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
  ] },
];

/** How complete the profile is, to nudge users to fill it in. */
function profileCompleteness(u) {
  const checks = [u.headline, u.college, u.location, u.bio, u.avatarUrl, u.skills?.length >= 3, u.interests?.length >= 2, u.goals?.length];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });
  const [search, setSearch] = useState("");

  const loadCounts = useCallback(() => {
    api.get("/notifications/summary").then(setCounts).catch(() => {});
  }, []);
  // Refresh badges on navigation and every 15 seconds.
  useEffect(() => { loadCounts(); setSidebarOpen(false); }, [location.pathname, loadCounts]);
  useInterval(loadCounts, 15000);

  const completeness = profileCompleteness(user);

  function submitSearch(e) {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/builders?search=${encodeURIComponent(q)}` : "/builders");
  }

  return (
    <div className="shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <Link to="/dashboard" className="brand"><LogoMark /><span className="brand-name">FOUNDRX</span></Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((group) => (
            <div key={group.section ?? "main"}>
              {group.section && <div className="nav-label">{group.section}</div>}
              {group.items.map(({ to, label, icon: Icon, badge }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                  <Icon /> {label}
                  {badge && counts[badge] > 0 && <span className="nav-count">{counts[badge]}</span>}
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
          <form className="topbar-search input-icon" onSubmit={submitSearch} role="search">
            <Search />
            <input className="input" placeholder="Search builders by name, role or college" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search builders" />
          </form>
          <div className="topbar-actions">
            <Link to="/startups/new" className="btn btn-primary btn-sm" style={{ marginRight: 6 }}><Plus /> New startup</Link>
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
        <main className="content" key={location.pathname}>
          <Outlet context={{ refreshCounts: loadCounts }} />
        </main>
      </div>
    </div>
  );
}
