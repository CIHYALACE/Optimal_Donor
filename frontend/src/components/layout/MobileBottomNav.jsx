import { NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  // Hide on campaign detail pages where the sticky Donate CTA occupies the bottom edge
  const isCampaignDetail =
    /^\/campaigns\/[^/]+$/.test(pathname) && pathname !== "/campaigns/create";
  if (isCampaignDetail) {
    return null;
  }

  return (
    <nav className="od-bottom-nav d-lg-none" aria-label="Mobile navigation">
      <NavLink
        to="/"
        end
        className={({ isActive }) => `od-bottom-nav-item ${isActive ? "active" : ""}`}
      >
        <i className="fa-solid fa-house" aria-hidden="true"></i>
        <span>Home</span>
      </NavLink>

      <NavLink
        to="/campaigns"
        end
        className={({ isActive }) => `od-bottom-nav-item ${isActive ? "active" : ""}`}
      >
        <i className="fa-solid fa-compass" aria-hidden="true"></i>
        <span>Explore</span>
      </NavLink>

      <NavLink
        to="/campaigns/create"
        className={({ isActive }) => `od-bottom-nav-fab ${isActive ? "active" : ""}`}
        aria-label="Start a campaign"
      >
        <span className="od-bottom-nav-fab-circle">
          <i className="fa-solid fa-plus" aria-hidden="true"></i>
        </span>
        <span>Start</span>
      </NavLink>

      <NavLink
        to={user?.is_staff ? "/admin-panel" : "/about"}
        className={({ isActive }) => `od-bottom-nav-item ${isActive ? "active" : ""}`}
      >
        <i
          className={user?.is_staff ? "fa-solid fa-shield-halved" : "fa-solid fa-circle-info"}
          aria-hidden="true"
        ></i>
        <span>{user?.is_staff ? "Mod" : "About"}</span>
      </NavLink>

      <NavLink
        to={isAuthenticated ? "/profile" : "/login"}
        className={({ isActive }) => `od-bottom-nav-item ${isActive ? "active" : ""}`}
      >
        <i
          className={isAuthenticated ? "fa-solid fa-user" : "fa-solid fa-right-to-bracket"}
          aria-hidden="true"
        ></i>
        <span>{isAuthenticated ? "Profile" : "Sign in"}</span>
      </NavLink>
    </nav>
  );
}
