import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../auth/useAuth";
import Navbar from "./Navbar";
import { FullPageSpinner } from "./ui";

/** Layout for signed-in pages. Redirects to /login when there is no session. */
export function ProtectedLayout() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageSpinner />;
  if (status !== "authenticated") return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="page">
        <Outlet />
      </main>
      <footer className="app-footer">Attendance Tracker</footer>
    </div>
  );
}

/** Login / register: send signed-in users to the dashboard. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageSpinner />;
  if (status === "authenticated") return <Navigate to={location.state?.from || "/"} replace />;
  return <Outlet />;
}
