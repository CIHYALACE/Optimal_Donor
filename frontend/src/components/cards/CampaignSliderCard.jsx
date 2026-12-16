import { Link } from "react-router-dom";
import ProgressBar from "../ui/ProgressBar";
import { getMediaUrl } from "../../utils/media";

export default function CampaignSliderCard({
  id,
  title,
  text,
  imgSrc,
  totalAmount,
  currentAmount,
  category,
}) {
  const raised = Number(currentAmount || 0);
  const goal = Number(totalAmount || 0);
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

  return (
    <Link to={`/campaigns/${id}`} className="od-slider-card">
      <img src={getMediaUrl(imgSrc)} alt="" loading="lazy" decoding="async" />
      <div className="od-slider-card-overlay">
        <div className="d-flex justify-content-between align-items-center">
          {category ? (
            <span className="od-glass-pill-light text-capitalize">{category}</span>
          ) : (
            <span />
          )}
          <span className="od-glass-pill">{pct}% funded</span>
        </div>

        <div>
          <h3 className="h5 fw-bold text-white mb-2">{title}</h3>
          <p className="small text-white-50 line-clamp-2 mb-3">{text}</p>
          <ProgressBar currentAmount={raised} totalAmount={goal} />
          <div className="d-flex justify-content-between align-items-center mt-2 small">
            <span className="fw-semibold text-white">${raised.toLocaleString()} raised</span>
            <span className="text-white-50">Goal ${goal.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
