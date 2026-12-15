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
}) {
  return (
    <Link
      to={`/campaigns/${id}`}
      className="card bg-inherit border-0 flex-md-nowrap text-white text-decoration-none m-md-0 mb-3 col-12 col-md-4 hover-lift"
    >
      <img
        src={getMediaUrl(imgSrc)}
        className="card-img"
        alt={title}
        style={{ height: "320px", objectFit: "cover" }}
      />
      <div
        className="card-img-overlay d-flex flex-column justify-content-end align-items-start"
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.15) 60%, transparent 100%)",
        }}
      >
        <h5 className="card-title fw-bold">{title}</h5>
        <p className="d-none d-md-block card-text small">
          {text && text.length > 100 ? `${text.slice(0, 100)}...` : text}
        </p>
        <div className="w-75 mb-1">
          <ProgressBar currentAmount={currentAmount} totalAmount={totalAmount} />
        </div>
        <p className="card-text mb-0">
          <small>
            ${Number(currentAmount || 0).toLocaleString()} / ${Number(totalAmount || 0).toLocaleString()}
          </small>
        </p>
      </div>
    </Link>
  );
}
