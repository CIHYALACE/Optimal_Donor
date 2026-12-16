import { Link, NavLink, useNavigate } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { useSelector } from "react-redux";
import { useState } from "react";
import { useTheme } from "../ui/ThemeProvider";

export default function Header() {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    closeMenu();
    if (trimmed) {
      navigate(`/campaigns?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/campaigns");
    }
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <Navbar
      expand="lg"
      expanded={menuOpen}
      onToggle={setMenuOpen}
      className="od-navbar sticky-top"
    >
      <Container>
        <Navbar.Brand
          as={Link}
          to="/"
          onClick={closeMenu}
          className="d-flex align-items-center gap-2 text-decoration-none me-2 me-lg-4"
        >
          <span className="od-brand-icon" aria-hidden="true">
            <img
              alt=""
              src="/donate.png"
              width="28"
              height="28"
              className="object-fit-contain"
            />
          </span>
          <span className="fw-bold fs-5 display-font" style={{ color: "var(--text-primary)" }}>
            Optimal<span style={{ color: "var(--brand-500)" }}>Donor</span>
          </span>
        </Navbar.Brand>

        <div className="d-flex align-items-center gap-2 d-lg-none">
          <button
            type="button"
            onClick={toggleTheme}
            className="od-search-icon-btn border"
            style={{ width: "36px", height: "36px", borderColor: "var(--border-subtle)" }}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <i className={isDark ? "fa-solid fa-sun text-warning" : "fa-solid fa-moon"} aria-hidden="true"></i>
          </button>
          <Link
            to={isAuthenticated ? "/profile" : "/login"}
            onClick={closeMenu}
            className="btn btn-sm btn-outline-success px-3"
            aria-label={isAuthenticated ? "View profile" : "Sign in"}
          >
            {isAuthenticated ? userInitial : "Sign in"}
          </Link>
          <Navbar.Toggle aria-controls="main-navbar-nav" aria-label="Toggle navigation" />
        </div>

        <Navbar.Collapse id="main-navbar-nav">
          <Nav className="me-auto align-items-lg-center gap-1 mt-3 mt-lg-0">
            <Nav.Link as={NavLink} to="/" end className="od-nav-link" onClick={closeMenu}>
              Home
            </Nav.Link>
            <Nav.Link as={NavLink} to="/campaigns" className="od-nav-link" onClick={closeMenu}>
              Explore
            </Nav.Link>
            <Nav.Link as={NavLink} to="/about" className="od-nav-link" onClick={closeMenu}>
              About
            </Nav.Link>
            {user?.is_staff && (
              <Nav.Link as={NavLink} to="/admin-panel" className="od-nav-link" onClick={closeMenu}>
                <i className="fa-solid fa-shield-halved me-1" aria-hidden="true"></i>
                Moderation
              </Nav.Link>
            )}
          </Nav>

          <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 mt-3 mt-lg-0 pb-2 pb-lg-0">
            <form className="od-search-pill" onSubmit={handleSearch} role="search">
              <button
                type="submit"
                className="od-search-icon-btn me-1"
                aria-label="Submit search"
              >
                <i className="fa-solid fa-magnifying-glass" style={{ fontSize: "0.85rem" }} aria-hidden="true"></i>
              </button>
              <input
                type="text"
                placeholder="Search fundraisers..."
                aria-label="Search campaigns"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-grow-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="od-search-icon-btn"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  <i className="fa-solid fa-xmark" style={{ fontSize: "0.8rem" }} aria-hidden="true"></i>
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={toggleTheme}
              className="od-search-icon-btn d-none d-lg-inline-flex border"
              style={{ width: "36px", height: "36px", borderColor: "var(--border-subtle)" }}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              <i className={isDark ? "fa-solid fa-sun text-warning" : "fa-solid fa-moon"} aria-hidden="true"></i>
            </button>

            <Link
              to="/campaigns/create"
              onClick={closeMenu}
              className="btn btn-success btn-sm px-3 py-2 text-center"
            >
              <i className="fa-solid fa-plus me-1" aria-hidden="true"></i>
              Start a Campaign
            </Link>

            {isAuthenticated ? (
              <Link
                to="/profile"
                onClick={closeMenu}
                className="d-none d-lg-inline-flex align-items-center gap-2 text-decoration-none ps-1 pe-3 py-1 rounded-pill border"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                }}
                aria-label="View profile"
              >
                <span className="od-avatar-circle" style={{ width: "32px", height: "32px" }}>
                  {userInitial}
                </span>
                <span className="small fw-semibold">
                  {user?.name?.split(" ")[0] || "Profile"}
                </span>
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={closeMenu}
                className="btn btn-outline-success btn-sm px-3 py-2 d-none d-lg-inline-flex align-items-center"
              >
                Sign In
              </Link>
            )}
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
