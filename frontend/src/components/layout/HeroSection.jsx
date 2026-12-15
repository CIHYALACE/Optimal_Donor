import { Link } from "react-router-dom";

const HERO_CATEGORIES = [
  { label: "Medical", img: "/hero_midical.jpg", to: "/campaigns?search=Medical" },
  { label: "Emergency", img: "/hero_emergency.jpg", to: "/campaigns?search=Emergency" },
  { label: "Education", img: "/hero_education.jpg", to: "/campaigns?search=Education" },
  { label: "Animals", img: "/hero_animal.jpg", to: "/campaigns?search=Animal" },
  { label: "Business", img: "/hero_business.jpg", to: "/campaigns?search=Business" },
  { label: "Your Cause", img: "/hero_your_cause.jpg", to: "/campaigns/create" },
];

export default function HeroSection() {
  return (
    <div className="min-vh-100 d-flex align-items-center bg-light">
      <div className="container py-5">
        <div className="row align-items-center mb-5">
          <div className="col-lg-6 text-center text-lg-start mb-4 mb-lg-0">
            <div className="badge bg-success bg-opacity-10 text-success px-3 py-2 mb-3 fw-semibold">
              #1 Crowdfunding Platform
            </div>
            <h1 className="display-4 fw-bold mb-4 text-dark">
              Alone we can do so little; Together we can do so much.
            </h1>
            <p className="lead text-muted mb-4">
              Join thousands of people making a difference. Start your campaign today and bring your
              cause to life.
            </p>
            <div className="d-flex flex-wrap gap-3 justify-content-center justify-content-lg-start">
              <a
                href="#slider-section"
                className="btn btn-success btn-lg px-5 py-3 shadow-sm"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("slider-section")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Explore Campaigns
              </a>
              <Link to="/campaigns/create" className="btn btn-outline-success btn-lg px-4 py-3">
                Start a Campaign
              </Link>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="position-relative">
              <img
                src="/hero_midical.jpg"
                alt="Community medical support fundraiser"
                className="img-fluid rounded-4 shadow-lg"
                style={{ maxHeight: "400px", width: "100%", objectFit: "cover" }}
              />
            </div>
          </div>
        </div>

        {/* Category Cards */}
        <div className="row g-4 mt-4">
          <div className="col-12 text-center mb-3">
            <h3 className="fw-semibold text-dark">Choose Your Category</h3>
          </div>

          {HERO_CATEGORIES.map((item) => (
            <div className="col-6 col-md-4 col-lg-2" key={item.label}>
              <Link to={item.to} className="text-decoration-none">
                <div className="card border-0 shadow-sm h-100 hover-lift">
                  <div className="card-body text-center p-3">
                    <div
                      className="rounded-circle overflow-hidden mb-3 mx-auto"
                      style={{ width: "80px", height: "80px" }}
                    >
                      <img
                        src={item.img}
                        alt={item.label}
                        className="w-100 h-100 object-fit-cover"
                      />
                    </div>
                    <h6 className="mb-0 fw-semibold text-dark">{item.label}</h6>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
