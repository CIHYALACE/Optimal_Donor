import { Link, NavLink, useNavigate } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "../ui/ThemeProvider";
import { logoutUser } from "../../store/slices/authSlice";
import { clearUserProfile } from "../../store/slices/usersSlice";
import { useFeedback } from "../ui/FeedbackProvider";

const QUICK_SEARCH_TOPICS = ["Medical", "Education", "Emergency", "Animals", "Business"];

export default function Header() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { isDark, toggleTheme } = useTheme();
  const { toast } = useFeedback();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const mobileInputRef = useRef(null);
  const desktopMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e) => {
      const inDesktop = desktopMenuRef.current?.contains(e.target);
      const inMobile = mobileMenuRef.current?.contains(e.target);
      if (!inDesktop && !inMobile) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileSearchOpen(false);
    if (trimmed) {
      navigate(`/campaigns?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/campaigns");
    }
  };

  const handleQuickTopic = (topic) => {
    setSearchQuery(topic);
    setMobileSearchOpen(false);
    navigate(`/campaigns?search=${encodeURIComponent(topic)}`);
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileSearchOpen(false);
    await dispatch(logoutUser());
    dispatch(clearUserProfile());
    toast.info("Signed out", "See you again soon.");
    navigate("/");
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const renderUserDropdown = () => (
    <div className="od-user-menu" role="menu" aria-label="Account menu">
      <div className="od-user-menu-header">
        <div className="fw-semibold small text-truncate" style={{ color: "var(--text-primary)" }}>
          {user?.name || "Member"}
        </div>
        {user?.email && (
          <div className="text-muted text-truncate" style={{ fontSize: "0.76rem" }}>
            {user.email}
          </div>
        )}
      </div>

      <Link
        to="/profile"
        role="menuitem"
        className="od-user-menu-item"
        onClick={() => setUserMenuOpen(false)}
      >
        <i className="fa-regular fa-user" aria-hidden="true"></i>
        <span>My Profile</span>
      </Link>

      <Link
        to="/campaigns/create"
        role="menuitem"
        className="od-user-menu-item"
        onClick={() => setUserMenuOpen(false)}
      >
        <i className="fa-solid fa-plus" aria-hidden="true"></i>
        <span>Start a Campaign</span>
      </Link>

      {user?.is_staff && (
        <Link
          to="/admin-panel"
          role="menuitem"
          className="od-user-menu-item"
          onClick={() => setUserMenuOpen(false)}
        >
          <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <span>Moderation</span>
        </Link>
      )}

      <div className="od-user-menu-divider" role="separator" />

      <button
        type="button"
        role="menuitem"
        onClick={handleLogout}
        className="od-user-menu-item od-user-menu-danger"
      >
        <i className="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
        <span>Sign Out</span>
      </button>
    </div>
  );

  return (
    <div className="od-header-wrap sticky-top">
      <Navbar expand="lg" className="od-navbar">
        <Container>
          <Navbar.Brand
            as={Link}
            to="/"
            onClick={() => {
              setMobileSearchOpen(false);
              setUserMenuOpen(false);
            }}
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

          {/* Clean Native-App Mobile Header Actions */}
          <div className="d-flex align-items-center gap-2 d-lg-none flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                setMobileSearchOpen((prev) => !prev);
              }}
              className={`od-mobile-icon-btn ${mobileSearchOpen ? "active" : ""}`}
              aria-label={mobileSearchOpen ? "Close search" : "Search campaigns"}
              aria-expanded={mobileSearchOpen}
            >
              <i
                className={mobileSearchOpen ? "fa-solid fa-xmark" : "fa-solid fa-magnifying-glass"}
                aria-hidden="true"
              ></i>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="od-mobile-icon-btn"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              <i
                className={isDark ? "fa-solid fa-sun text-warning" : "fa-solid fa-moon"}
                aria-hidden="true"
              ></i>
            </button>

            {isAuthenticated && (
              <div className="position-relative" ref={mobileMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSearchOpen(false);
                    setUserMenuOpen((prev) => !prev);
                  }}
                  className="od-avatar-circle border-0 p-0"
                  style={{ width: "36px", height: "36px", cursor: "pointer" }}
                  aria-label="Account menu"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                >
                  {userInitial}
                </button>
                {userMenuOpen && renderUserDropdown()}
              </div>
            )}
          </div>

          {/* Desktop Navigation */}
          <Navbar.Collapse id="main-navbar-nav" className="d-none d-lg-flex">
            <Nav className="me-auto align-items-lg-center gap-1">
              <Nav.Link as={NavLink} to="/" end className="od-nav-link">
                Home
              </Nav.Link>
              <Nav.Link as={NavLink} to="/campaigns" className="od-nav-link">
                Explore
              </Nav.Link>
              <Nav.Link as={NavLink} to="/about" className="od-nav-link">
                About
              </Nav.Link>
              {user?.is_staff && (
                <Nav.Link as={NavLink} to="/admin-panel" className="od-nav-link">
                  <i className="fa-solid fa-shield-halved me-1" aria-hidden="true"></i>
                  Moderation
                </Nav.Link>
              )}
            </Nav>

            <div className="d-flex align-items-center gap-2">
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
                className="od-search-icon-btn border"
                style={{ width: "36px", height: "36px", borderColor: "var(--border-subtle)" }}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                <i className={isDark ? "fa-solid fa-sun text-warning" : "fa-solid fa-moon"} aria-hidden="true"></i>
              </button>

              <Link
                to="/campaigns/create"
                className="btn btn-success btn-sm px-3 py-2 text-center"
              >
                <i className="fa-solid fa-plus me-1" aria-hidden="true"></i>
                Start a Campaign
              </Link>

              {isAuthenticated ? (
                <div className="position-relative" ref={desktopMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="od-user-trigger d-inline-flex align-items-center gap-2 ps-1 pe-3 py-1 rounded-pill border"
                    aria-label="Account menu"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="menu"
                  >
                    <span className="od-avatar-circle" style={{ width: "32px", height: "32px" }}>
                      {userInitial}
                    </span>
                    <span className="small fw-semibold">
                      {user?.name?.split(" ")[0] || "Profile"}
                    </span>
                    <i
                      className={`fa-solid fa-chevron-down small text-muted ${userMenuOpen ? "od-chevron-open" : ""}`}
                      style={{ fontSize: "0.68rem", transition: "transform 0.2s ease" }}
                      aria-hidden="true"
                    ></i>
                  </button>
                  {userMenuOpen && renderUserDropdown()}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="btn btn-outline-success btn-sm px-3 py-2 d-inline-flex align-items-center"
                >
                  Sign In
                </Link>
              )}
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* Expandable Mobile Quick-Search Drawer */}
      {mobileSearchOpen && (
        <div className="od-mobile-search-sheet d-lg-none">
          <Container>
            <form className="od-search-pill mb-2" onSubmit={handleSearch} role="search">
              <button
                type="submit"
                className="od-search-icon-btn me-1"
                aria-label="Submit search"
              >
                <i className="fa-solid fa-magnifying-glass" style={{ fontSize: "0.9rem" }} aria-hidden="true"></i>
              </button>
              <input
                ref={mobileInputRef}
                type="search"
                placeholder="Search fundraisers, causes..."
                aria-label="Search campaigns"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setMobileSearchOpen(false);
                }}
                className="flex-grow-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="od-search-icon-btn"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
              )}
            </form>
            <div className="od-scroll-strip align-items-center">
              <span className="small text-muted fw-semibold me-1" style={{ fontSize: "0.75rem" }}>
                Popular:
              </span>
              {QUICK_SEARCH_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handleQuickTopic(topic)}
                  className="od-chip"
                  style={{ padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
                >
                  {topic}
                </button>
              ))}
            </div>
          </Container>
        </div>
      )}
    </div>
  );
}
