import ProgressBar from "../ui/ProgressBar";

export default function FeaturedCampaignCard({
  title,
  text,
  imgSrc,
  action,
  onActionClick,
  category,
  raisedAmount,
  goalAmount,
}) {
  const hasAmounts = goalAmount !== undefined && goalAmount !== null;

  return (
    <div className="od-card card h-100 overflow-hidden hover-lift">
      <div className="od-card-img-wrap" style={{ height: "200px" }}>
        <img
          src={imgSrc}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-100 h-100 object-fit-cover"
        />
        {category && (
          <span className="od-glass-pill-light text-capitalize position-absolute top-0 start-0 m-3">
            {category}
          </span>
        )}
      </div>

      <div className="card-body p-4 d-flex flex-column">
        <h3 className="h5 fw-bold mb-2 line-clamp-2">{title}</h3>
        <p className="small text-muted line-clamp-2 mb-3">{text}</p>

        <div className="mt-auto">
          {hasAmounts && (
            <div className="mb-3">
              <ProgressBar currentAmount={raisedAmount} totalAmount={goalAmount} />
              <div className="d-flex justify-content-between small mt-2">
                <span className="fw-bold" style={{ color: "var(--brand-700)" }}>
                  ${Number(raisedAmount || 0).toLocaleString()} raised
                </span>
                <span className="text-muted">
                  of ${Number(goalAmount || 0).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-success btn-sm w-100 py-2"
            onClick={onActionClick}
          >
            <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
            {action}
          </button>
        </div>
      </div>
    </div>
  );
}
