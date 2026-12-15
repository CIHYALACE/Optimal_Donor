import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="container py-5 my-5 text-center">
      <h1 className="display-1 fw-bold text-success">404</h1>
      <h2 className="mb-3">Page Not Found</h2>
      <p className="text-muted mb-4">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="d-flex justify-content-center gap-3">
        <Link to="/" className="btn btn-success">
          Go Home
        </Link>
        <Link to="/campaigns" className="btn btn-outline-success">
          Browse Campaigns
        </Link>
      </div>
    </div>
  );
}
