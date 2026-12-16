import { useState } from "react";
import { useSelector } from "react-redux";
import CampaignSliderCard from "../cards/CampaignSliderCard";
import { CampaignCardSkeletonGrid } from "../ui/SkeletonLoaders";
import { formatApiError } from "../../utils/formatError";
import { getCampaignImage } from "../../utils/media";
import "../../style/Slider.css";

export default function Slider() {
  const { campaigns, loading, error } = useSelector((state) => state.campaigns);
  const [startIndex, setStartIndex] = useState(0);

  if (loading && campaigns.length === 0) {
    return (
      <section className="od-showcase-section">
        <div className="container">
          <CampaignCardSkeletonGrid count={3} />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <div className="container my-4">
        <div className="alert alert-danger text-center">
          {formatApiError(error, "Failed to load campaigns.")}
        </div>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return null;
  }

  const visibleCount = Math.min(3, campaigns.length);
  const maxStart = Math.max(0, campaigns.length - visibleCount);
  const safeStart = Math.min(startIndex, maxStart);
  const visibleCampaigns = campaigns.slice(safeStart, safeStart + visibleCount);

  const handlePrev = () => setStartIndex((prev) => (prev <= 0 ? maxStart : prev - 1));
  const handleNext = () => setStartIndex((prev) => (prev >= maxStart ? 0 : prev + 1));

  return (
    <section id="slider-section" className="od-showcase-section">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="od-section-kicker d-block">Trending Now</span>
            <h2 className="h2 fw-bold mb-1">Discover inspiring fundraisers</h2>
            <p className="text-muted mb-0">
              Hand-picked community initiatives making a real impact today.
            </p>
          </div>

          {campaigns.length > visibleCount && (
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="od-carousel-arrow"
                onClick={handlePrev}
                aria-label="Previous campaigns"
              >
                <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                className="od-carousel-arrow"
                onClick={handleNext}
                aria-label="Next campaigns"
              >
                <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
              </button>
            </div>
          )}
        </div>

        <div className="row g-4">
          {visibleCampaigns.map((campaign) => (
            <div className="col-12 col-md-6 col-lg-4" key={campaign.id}>
              <CampaignSliderCard
                id={campaign.id}
                title={campaign.title}
                text={campaign.description}
                imgSrc={getCampaignImage(campaign)}
                totalAmount={campaign.goal_amount}
                currentAmount={campaign.raised_amount}
                category={campaign.category?.name}
              />
            </div>
          ))}
        </div>

        {maxStart > 0 && (
          <div className="d-flex justify-content-center gap-2 mt-4">
            {Array.from({ length: maxStart + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`od-carousel-dot ${idx === safeStart ? "active" : ""}`}
                onClick={() => setStartIndex(idx)}
                aria-label={`View slide group ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
