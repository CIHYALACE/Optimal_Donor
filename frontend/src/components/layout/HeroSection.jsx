import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { fetchPlatformStats } from "../../store/slices/campaignsSlice";

const HERO_CATEGORIES = [
  { label: "Medical", icon: "fa-solid fa-heart-pulse", img: "/hero_midical.jpg", to: "/campaigns?search=Medical" },
  { label: "Emergency", icon: "fa-solid fa-kit-medical", img: "/hero_emergency.jpg", to: "/campaigns?search=Emergency" },
  { label: "Education", icon: "fa-solid fa-graduation-cap", img: "/hero_education.jpg", to: "/campaigns?search=Education" },
  { label: "Animals", icon: "fa-solid fa-paw", img: "/hero_animal.jpg", to: "/campaigns?search=Animal" },
  { label: "Business", icon: "fa-solid fa-briefcase", img: "/hero_business.jpg", to: "/campaigns?search=Business" },
  { label: "Your Cause", icon: "fa-solid fa-sparkles", img: "/hero_your_cause.jpg", to: "/campaigns/create" },
];

export default function HeroSection() {
  const dispatch = useDispatch();
  const { platformStats } = useSelector((state) => state.campaigns);

  useEffect(() => {
    if (!platformStats) {
      dispatch(fetchPlatformStats());
    }
  }, [dispatch, platformStats]);

  const totalRaised = platformStats
    ? `$${Math.round(Number(platformStats.total_raised || 0)).toLocaleString()}`
    : "—";
  const totalCampaigns = platformStats ? platformStats.total_campaigns.toLocaleString() : "—";
  const totalDonors = platformStats ? platformStats.total_donors.toLocaleString() : "—";
  return (
    <section className="od-hero">
      <div className="container">
        <div className="row align-items-center g-5 mb-5">
          <div className="col-lg-6 text-center text-lg-start">
            <div className="od-eyebrow mb-4">
              <span className="od-eyebrow-dot" aria-hidden="true"></span>
              Trusted Community Crowdfunding
            </div>

            <h1 className="display-4 fw-bold mb-4" style={{ lineHeight: 1.1 }}>
              Fund causes that{" "}
              <span className="od-gradient-text">change lives</span> together.
            </h1>

            <p className="lead mb-4" style={{ color: "var(--text-secondary)", lineHeight: 1.7 }}>
              Back verified fundraisers for medical care, education, emergency relief, and local
              innovation—or launch your own campaign in minutes.
            </p>

            <div className="od-hero-actions d-flex flex-wrap gap-2 gap-sm-3 justify-content-center justify-content-lg-start mb-4 mb-lg-5">
              <Link to="/campaigns" className="btn btn-success btn-lg px-4 py-3">
                <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
                Explore Fundraisers
              </Link>
              <Link to="/campaigns/create" className="btn btn-outline-success btn-lg px-4 py-3">
                Start a Campaign
              </Link>
            </div>

            <div className="od-hero-stats row g-2 g-sm-3 text-center text-lg-start pt-3 border-top" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="col-4">
                <div className="od-hero-stat-val fs-4 fw-bold display-font" style={{ color: "var(--text-primary)" }}>
                  {totalRaised}
                </div>
                <small className="text-muted">Funds raised</small>
              </div>
              <div className="col-4">
                <div className="od-hero-stat-val fs-4 fw-bold display-font" style={{ color: "var(--text-primary)" }}>
                  {totalCampaigns}
                </div>
                <small className="text-muted">Causes</small>
              </div>
              <div className="col-4">
                <div className="od-hero-stat-val fs-4 fw-bold display-font" style={{ color: "var(--text-primary)" }}>
                  {totalDonors}
                </div>
                <small className="text-muted">Donors</small>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="od-hero-visual">
              <div className="od-hero-img-frame">
                <img
                  src="/hero_midical.jpg"
                  alt="Community members supporting medical crowdfunding"
                  width="640"
                  height="430"
                  fetchPriority="high"
                  decoding="sync"
                  className="img-fluid w-100 object-fit-cover od-hero-photo"
                />
              </div>

              <div
                className="od-floating-glass p-3 d-none d-sm-flex align-items-center gap-3 position-absolute"
                style={{ bottom: "-18px", left: "24px", maxWidth: "290px" }}
              >
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: "46px",
                    height: "46px",
                    background: "var(--brand-100)",
                    color: "var(--brand-700)",
                  }}
                >
                  <i className="fa-solid fa-shield-heart fs-5" aria-hidden="true"></i>
                </div>
                <div>
                  <div className="fw-bold small" style={{ color: "var(--text-primary)" }}>
                    100% Transparent Tracking
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                    Real-time goals, updates &amp; donor community
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Quick-Explore Strip */}
        <div className="pt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <span className="od-section-kicker d-block">Categories</span>
              <h2 className="h4 fw-bold mb-0">Browse by what matters to you</h2>
            </div>
            <Link
              to="/campaigns"
              className="text-decoration-none fw-semibold small text-nowrap flex-shrink-0 ms-2"
              style={{ color: "var(--brand-700)" }}
            >
              All categories <i className="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
            </Link>
          </div>

          <div className="row g-3 od-mobile-cat-rail">
            {HERO_CATEGORIES.map((item) => (
              <div className="col-6 col-md-4 col-lg-2 od-mobile-cat-item" key={item.label}>
                <Link to={item.to} className="text-decoration-none">
                  <div className="od-card od-cat-card h-100 p-3 text-center hover-lift">
                    <div
                      className="rounded-circle overflow-hidden mx-auto mb-2 position-relative"
                      style={{
                        width: "68px",
                        height: "68px",
                        border: "3px solid var(--brand-50)",
                      }}
                    >
                      <img
                        src={item.img}
                        alt=""
                        width="68"
                        height="68"
                        loading="lazy"
                        decoding="async"
                        className="w-100 h-100 object-fit-cover"
                      />
                    </div>
                    <div className="fw-semibold small" style={{ color: "var(--text-primary)" }}>
                      {item.label}
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
