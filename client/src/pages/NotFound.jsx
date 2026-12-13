import { Link } from "react-router";
import { Compass } from "lucide-react";
import { EmptyState } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <EmptyState
        icon={Compass}
        title="Page not found"
        action={<Link to={user ? "/dashboard" : "/"} className="btn btn-primary">{user ? "Back to dashboard" : "Go home"}</Link>}
      >
        The page you're looking for doesn't exist or has moved.
      </EmptyState>
    </div>
  );
}
