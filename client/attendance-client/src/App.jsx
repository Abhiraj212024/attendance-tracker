import { createBrowserRouter, Navigate, RouterProvider, useRouteError, Link } from "react-router-dom";
import { ProtectedLayout, PublicOnlyRoute } from "./components/routes";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CalendarPage from "./pages/Calendar";

function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <div className="full-page-center">
      <div className="empty-state">
        <h3>Something went wrong</h3>
        <p>An unexpected error occurred. Please reload the page.</p>
        <Link className="btn btn-primary" to="/" reloadDocument>
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/register", element: <Register /> },
        ],
      },
      {
        element: <ProtectedLayout />,
        children: [
          { path: "/", element: <Dashboard /> },
          { path: "/calendar", element: <CalendarPage /> },
          { path: "/courses", element: <Courses /> },
          { path: "/attendance", element: <Navigate to="/calendar" replace /> },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
