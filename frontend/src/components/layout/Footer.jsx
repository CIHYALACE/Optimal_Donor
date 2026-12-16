import { Link } from "react-router-dom";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer id="contact-section" className="od-footer pt-5 pb-4 mt-5">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom" style={{ borderColor: "rgba(255,255,255,0.08) !important" }}>
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="od-brand-icon" aria-hidden="true">
                <img alt="" src="/donate.png" width="26" height="26" />
              </span>
              <span className="fw-bold fs-5 text-white display-font">
                Optimal<span style={{ color: "var(--brand-400)" }}>Donor</span>
              </span>
            </div>
            <p className="small mb-4" style={{ color: "#94a3b8", maxWidth: "320px", lineHeight: 1.7 }}>
              Empowering communities to fund meaningful causes with full transparency, trust, and
              speed.
            </p>
            <div className="d-flex gap-2">
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="od-social-btn"
              >
                <i className="fab fa-facebook-f" aria-hidden="true"></i>
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="od-social-btn"
              >
                <i className="fa-brands fa-x-twitter" aria-hidden="true"></i>
              </a>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="od-social-btn"
              >
                <i className="fab fa-instagram" aria-hidden="true"></i>
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="od-social-btn"
              >
                <i className="fab fa-linkedin-in" aria-hidden="true"></i>
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="od-social-btn"
              >
                <i className="fab fa-github" aria-hidden="true"></i>
              </a>
            </div>
          </div>

          <div className="col-6 col-lg-2 col-md-3">
            <h2 className="h6 text-white fw-semibold mb-3">Platform</h2>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/campaigns" className="od-footer-link">
                  Browse Campaigns
                </Link>
              </li>
              <li>
                <Link to="/campaigns/create" className="od-footer-link">
                  Start a Campaign
                </Link>
              </li>
              <li>
                <Link to="/about" className="od-footer-link">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-6 col-lg-2 col-md-3">
            <h2 className="h6 text-white fw-semibold mb-3">Account</h2>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/login" className="od-footer-link">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="od-footer-link">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/profile" className="od-footer-link">
                  My Profile
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-4 col-md-12">
            <h2 className="h6 text-white fw-semibold mb-3">Get in Touch</h2>
            <ul className="list-unstyled d-flex flex-column gap-2 small mb-0" style={{ color: "#94a3b8" }}>
              <li>
                <i className="fas fa-location-dot me-2" style={{ color: "var(--brand-400)" }} aria-hidden="true"></i>
                New Cairo, 10012, Egypt
              </li>
              <li>
                <i className="fas fa-envelope me-2" style={{ color: "var(--brand-400)" }} aria-hidden="true"></i>
                <a href="mailto:support@optimaldonor.com" className="od-footer-link">
                  support@optimaldonor.com
                </a>
              </li>
              <li>
                <i className="fas fa-phone me-2" style={{ color: "var(--brand-400)" }} aria-hidden="true"></i>
                +20 10 2798 3379
              </li>
            </ul>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-4 gap-2 small" style={{ color: "#64748b" }}>
          <span>© {year} Optimal Donor. All rights reserved.</span>
          <span>Built with care for community-powered giving.</span>
        </div>
      </div>
    </footer>
  );
}
