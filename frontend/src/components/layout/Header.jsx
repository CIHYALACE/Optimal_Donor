import { Link, NavLink, useNavigate } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { useSelector } from "react-redux";
import { useState } from "react";

export default function Header() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/campaigns?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/campaigns");
    }
  };

  return (
    <Navbar expand="lg" className="bg-dark position-sticky top-0 z-1">
      <Container>
        <Navbar.Toggle
          aria-controls="basic-navbar-nav"
          aria-label="Toggle navigation"
          style={{ backgroundColor: "white" }}
        />
        <Navbar.Brand
          as={Link}
          to="/"
          className="font-weight-bold fs-md-3 fw-bold big-shoulders d-flex align-items-center flex-row gap-2"
        >
          <img
            alt="Optimal Donor logo"
            src="/donate.png"
            width="45"
            height="45"
            className="d-inline-block align-top"
          />{" "}
          <span className="fw-bold fs-4 text-success">Optimal Donor</span>
        </Navbar.Brand>
        <NavLink
          className="nav-link d-inline d-lg-none"
          to={isAuthenticated ? "/profile" : "/login"}
          aria-label={isAuthenticated ? "View profile" : "Sign in"}
        >
          <i className="fa-solid fa-user fs-5 px-2 text-success" aria-hidden="true"></i>
        </NavLink>
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto fw-bold align-items-lg-center">
            <Nav.Link as={NavLink} to="/" end className="nav-link text-light">
              Home
            </Nav.Link>
            <Nav.Link as={NavLink} to="/about" className="nav-link text-light">
              About
            </Nav.Link>
            <Nav.Link as={NavLink} to="/campaigns" className="nav-link text-light">
              Campaigns
            </Nav.Link>
            {isAuthenticated && (
              <Nav.Link as={NavLink} to="/campaigns/create" className="nav-link text-success">
                + Start Campaign
              </Nav.Link>
            )}
            <Nav.Link className="nav-link text-light me-2" href="#contact-section">
              Contact
            </Nav.Link>
            <form className="d-flex my-2 my-lg-0" onSubmit={handleSearch} role="search">
              <input
                type="search"
                className="form-control me-2"
                placeholder="Search campaigns..."
                aria-label="Search campaigns"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="btn btn-success" type="submit" aria-label="Submit search">
                <i className="fa-solid fa-search" aria-hidden="true"></i>
              </button>
            </form>
            <NavLink
              className="nav-link d-none d-lg-inline"
              to={isAuthenticated ? "/profile" : "/login"}
              aria-label={isAuthenticated ? "View profile" : "Sign in"}
            >
              <i className="fa-solid fa-user fs-5 px-2 text-success" aria-hidden="true"></i>
            </NavLink>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
