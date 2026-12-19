import { NavLink } from "react-router-dom";
import useAuth from "../auth/useAuth";
import Logo from "./Logo";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/calendar", label: "Calendar" },
  { to: "/courses", label: "Courses" },
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand">
          <Logo />
          <span>Attendance Tracker</span>
        </NavLink>

        <div className="navbar-links">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="navbar-user">
          {user?.name && <span className="navbar-name" title={user.email}>{user.name}</span>}
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}
