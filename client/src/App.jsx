import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { useAuth } from "./context/AuthContext.jsx";
import { Loader } from "./components/ui.jsx";

// First-visit pages stay in the main bundle so they paint immediately.
import Landing from "./pages/Landing.jsx";
import { Login, Register } from "./pages/Auth.jsx";

// Everything behind sign-in is loaded on demand, so visitors don't download the whole app up front.
const AppLayout = lazy(() => import("./components/AppLayout.jsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Builders = lazy(() => import("./pages/Builders.jsx"));
const BuilderProfile = lazy(() => import("./pages/BuilderProfile.jsx"));
const Startups = lazy(() => import("./pages/Startups.jsx"));
const StartupDetails = lazy(() => import("./pages/StartupDetails.jsx"));
const StartupForm = lazy(() => import("./pages/StartupForm.jsx"));
const Applications = lazy(() => import("./pages/Applications.jsx"));
const Connections = lazy(() => import("./pages/Connections.jsx"));
const Messages = lazy(() => import("./pages/Messages.jsx"));
const Team = lazy(() => import("./pages/Team.jsx"));
const Projects = lazy(() => import("./pages/Projects.jsx"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails.jsx"));
const Milestones = lazy(() => import("./pages/Milestones.jsx"));
const Analytics = lazy(() => import("./pages/Analytics.jsx"));
const Saved = lazy(() => import("./pages/Saved.jsx"));
const Toolkit = lazy(() => import("./pages/Toolkit.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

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
    <Suspense fallback={<div style={{ minHeight: "100vh", display: "grid" }}><Loader /></div>}>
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
    </Suspense>
  );
}
