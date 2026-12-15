import { Link } from "react-router-dom";
import ProgressBar from "../ui/ProgressBar";
import { getMediaUrl } from "../../utils/media";

export default function CampaignListCard({
  image,
  title,
  description,
  totalAmount,
  currentAmount,
  link,
  category,
  status,
  rating,
}) {
  const raised = Number(currentAmount || 0);
  const goal = Number(totalAmount || 0);
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

  return (
    <Link to={link} className="od-card card h-100 text-decoration-none text-dark hover-lift">
      <div className="od-card-img-wrap" style={{ height: "210px" }}>
        <img
          src={getMediaUrl(image)}
          alt={title}
          className="w-100 h-100 object-fit-cover"
        />
        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between align-items-start">
          {category ? (
            <span className="od-glass-pill-light text-capitalize">{category}</span>
          ) : (
            <span />
          )}
          {status && (
            <span
              className="od-glass-pill text-capitalize"
              style={{
                background:
                  status === "completed"
                    ? "rgba(5, 150, 105, 0.85)"
                    : status === "failed"
                    ? "rgba(100, 116, 139, 0.85)"
                    : "rgba(15, 23, 42, 0.65)",
              }}
            >
              {status}
            </span>
          )}
        </div>
      </div>

      <div className="card-body p-4 d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h3 className="h5 fw-bold mb-0 line-clamp-2">{title}</h3>
          {rating > 0 && (
            <span
              className="badge rounded-pill d-inline-flex align-items-center gap-1 flex-shrink-0"
              style={{ background: "#fef3c7", color: "#b45309", fontSize: "0.75rem" }}
            >
              <i className="fa-solid fa-star" aria-hidden="true"></i>
              {Number(rating).toFixed(1)}
            </span>
          )}
        </div>

        {description && (
          <p className="small text-muted line-clamp-2 mb-3">{description}</p>
        )}

        <div className="mt-auto">
          <div className="d-flex justify-content-between align-items-baseline mb-1">
            <span className="fw-bold" style={{ color: "var(--brand-700)" }}>
              ${raised.toLocaleString()}
              <span className="fw-normal text-muted small"> raised</span>
            </span>
            <span className="small fw-semibold text-muted">{pct}%</span>
          </div>

          <ProgressBar currentAmount={raised} totalAmount={goal} />

          <div className="d-flex justify-content-between align-items-center mt-2 mb-3 small text-muted">
            <span>Goal: ${goal.toLocaleString()}</span>
          </div>

          <div className="d-grid">
            <span className="btn btn-success btn-sm py-2">
              <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
              Donate Now
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
