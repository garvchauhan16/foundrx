import { Navigate, Route, Routes, useLocation } from "react-router";
import { useAuth } from "./context/AuthContext.jsx";
import AppLayout from "./components/AppLayout.jsx";
import { Loader } from "./components/ui.jsx";

import Landing from "./pages/Landing.jsx";
import { Login, Register } from "./pages/Auth.jsx";
import Onboarding from "./pages/Onboarding.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Builders from "./pages/Builders.jsx";
import BuilderProfile from "./pages/BuilderProfile.jsx";
import Startups from "./pages/Startups.jsx";
import StartupDetails from "./pages/StartupDetails.jsx";
import StartupForm from "./pages/StartupForm.jsx";
import Applications from "./pages/Applications.jsx";
import Connections from "./pages/Connections.jsx";
import Messages from "./pages/Messages.jsx";
import Team from "./pages/Team.jsx";
import Projects from "./pages/Projects.jsx";
import ProjectDetails from "./pages/ProjectDetails.jsx";
import Milestones from "./pages/Milestones.jsx";
import Analytics from "./pages/Analytics.jsx";
import Saved from "./pages/Saved.jsx";
import Toolkit from "./pages/Toolkit.jsx";
import Notifications from "./pages/Notifications.jsx";
import Profile from "./pages/Profile.jsx";
import Settings from "./pages/Settings.jsx";
import NotFound from "./pages/NotFound.jsx";

/** Signed-in users only; new users are sent through onboarding first. */
function RequireAuth({ children, allowIncomplete = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div style={{ minHeight: "100vh", display: "grid" }}><Loader /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!allowIncomplete && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return children;
}

/** Login/register pages: signed-in users go to the dashboard. */
function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ minHeight: "100vh", display: "grid" }}><Loader /></div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
      <Route path="/onboarding" element={<RequireAuth allowIncomplete><Onboarding /></RequireAuth>} />

      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/builders" element={<Builders />} />
        <Route path="/builders/:id" element={<BuilderProfile />} />
        <Route path="/startups" element={<Startups />} />
        <Route path="/startups/new" element={<StartupForm />} />
        <Route path="/startups/:id" element={<StartupDetails />} />
        <Route path="/startups/:id/edit" element={<StartupForm />} />
        <Route path="/applications" element={<Applications />} />
        <Route path="/connections" element={<Connections />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/messages/:userId" element={<Messages />} />
        <Route path="/team" element={<Team />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetails />} />
        <Route path="/milestones" element={<Milestones />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/toolkit" element={<Toolkit />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
