import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="od-auth-bg d-flex align-items-center py-5">
      <div className="container">
        <div className="od-card p-5 text-center mx-auto" style={{ maxWidth: "520px" }}>
          <div className="display-1 fw-bold od-gradient-text mb-2">404</div>
          <h1 className="h3 fw-bold mb-2">Page Not Found</h1>
          <p className="text-muted mb-4">
            The page you are looking for doesn&apos;t exist or may have been moved.
          </p>
          <div className="d-flex justify-content-center gap-3">
            <Link to="/" className="btn btn-success px-4">
              Go Home
            </Link>
            <Link to="/campaigns" className="btn btn-outline-success px-4">
              Browse Campaigns
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
