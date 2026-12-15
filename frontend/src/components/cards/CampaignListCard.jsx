import { Link } from "react-router-dom";
import ProgressBar from "../ui/ProgressBar";
import { getMediaUrl } from "../../utils/media";

export default function CampaignListCard({
  image,
  title,
  totalAmount,
  currentAmount,
  link,
  category,
  status,
  rating,
}) {
  return (
    <Link
      to={link}
      className="card h-100 text-decoration-none text-dark shadow-sm border-0 hover-lift"
    >
      <div className="position-relative" style={{ width: "100%", height: "200px", overflow: "hidden" }}>
        <img
          src={getMediaUrl(image)}
          alt={title}
          className="card-img-top"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        {status && (
          <span
            className={`badge position-absolute top-0 end-0 m-2 ${
              status === "active"
                ? "bg-success"
                : status === "completed"
                ? "bg-primary"
                : "bg-secondary"
            }`}
          >
            {status}
          </span>
        )}
      </div>
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h5 className="card-title mb-0">{title}</h5>
          {category && <span className="badge bg-light text-success border border-success">{category}</span>}
        </div>
        <div className="mt-auto">
          <ProgressBar currentAmount={currentAmount} totalAmount={totalAmount} />
          <div className="d-flex justify-content-between align-items-center mt-2 small">
            <span className="fw-semibold text-success">
              ${Number(currentAmount || 0).toLocaleString()} raised
            </span>
            <span className="text-muted">
              of ${Number(totalAmount || 0).toLocaleString()}
            </span>
          </div>
          {rating > 0 && (
            <div className="small text-warning mt-1">
              <i className="fa-solid fa-star me-1" aria-hidden="true"></i>
              {Number(rating).toFixed(1)} / 5
            </div>
          )}
          <div className="d-grid mt-3">
            <span className="btn btn-success btn-sm">
              <i className="fa-solid fa-hand-holding-heart me-1" aria-hidden="true"></i>
              Donate Now
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
