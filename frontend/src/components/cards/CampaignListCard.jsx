import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import ProgressBar from "../ui/ProgressBar";
import { getMediaUrl } from "../../utils/media";
import { toggleCampaignBookmark } from "../../store/slices/campaignsSlice";
import { useFeedback } from "../ui/FeedbackProvider";

export default function CampaignListCard({
  id,
  image,
  title,
  description,
  totalAmount,
  currentAmount,
  link,
  category,
  status,
  rating,
  isBookmarked = false,
}) {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { toast } = useFeedback();

  const raised = Number(currentAmount || 0);
  const goal = Number(totalAmount || 0);
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

  const handleBookmarkClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Sign in required", "Please sign in to save campaigns.");
      return;
    }
    try {
      const res = await dispatch(toggleCampaignBookmark(id)).unwrap();
      toast.success(res.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch {
      toast.error("Error", "Could not update bookmark.");
    }
  };

  return (
    <Link
      to={link}
      className="od-card card h-100 text-decoration-none hover-lift"
      style={{ color: "var(--text-primary)" }}
    >
      <div className="od-card-img-wrap" style={{ height: "210px" }}>
        <img
          src={getMediaUrl(image)}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-100 h-100 object-fit-cover"
        />
        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between align-items-start gap-2">
          {category ? (
            <span className="od-glass-pill-light text-capitalize">{category}</span>
          ) : (
            <span />
          )}
          <div className="d-flex align-items-center gap-2">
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
            {id && (
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={isBookmarked ? "Remove bookmark" : "Save campaign"}
                className="border-0 rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{
                  width: "32px",
                  height: "32px",
                  background: isBookmarked ? "var(--brand-600)" : "rgba(15, 23, 42, 0.55)",
                  color: "#ffffff",
                  backdropFilter: "blur(6px)",
                }}
              >
                <i
                  className={isBookmarked ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"}
                  style={{ fontSize: "0.78rem" }}
                  aria-hidden="true"
                ></i>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="card-body p-4 d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h3 className="h5 fw-bold mb-0 line-clamp-2">{title}</h3>
          {rating > 0 && (
            <span className="badge rounded-pill d-inline-flex align-items-center gap-1 flex-shrink-0 od-rating-badge">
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
            <span className="fw-bold" style={{ color: "var(--brand-600)" }}>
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
