import { useSelector } from "react-redux";
import CampaignSliderCard from "../cards/CampaignSliderCard";
import { formatApiError } from "../../utils/formatError";
import { getCampaignImage } from "../../utils/media";
import "../../style/Slider.css";

export default function Slider() {
  const { campaigns, loading, error } = useSelector((state) => state.campaigns);

  if (loading && campaigns.length === 0) {
    return (
      <div className="text-center my-5">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading campaigns...</span>
        </div>
      </div>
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

  return (
    <div id="slider-section" className="slider-container py-5">
      <div className="container">
        <div className="card-carousel border-0 shadow-none">
          <div id="cardSlider" className="carousel slide" data-bs-ride="carousel">
            {/* Carousel Controls */}
            <div className="carousel-controls d-flex justify-content-between align-items-center border-0 gap-3 my-3">
              <h4 className="gidole-regular text-dark mb-0">
                Discover fundraisers inspired by what you care about
              </h4>
              <div className="d-flex gap-2">
                <button
                  className="custom-carousel-btn"
                  type="button"
                  data-bs-target="#cardSlider"
                  data-bs-slide="prev"
                  aria-label="Previous campaign slide"
                >
                  <i className="fas fa-chevron-left" aria-hidden="true"></i>
                </button>
                <button
                  className="custom-carousel-btn"
                  type="button"
                  data-bs-target="#cardSlider"
                  data-bs-slide="next"
                  aria-label="Next campaign slide"
                >
                  <i className="fas fa-chevron-right" aria-hidden="true"></i>
                </button>
              </div>
            </div>

            {/* Carousel Indicators */}
            <div className="carousel-indicators">
              {campaigns.map((campaign, index) => (
                <button
                  type="button"
                  data-bs-target="#cardSlider"
                  data-bs-slide-to={index}
                  className={index === 0 ? "active" : ""}
                  aria-current={index === 0 ? "true" : undefined}
                  aria-label={`Slide ${index + 1}`}
                  key={campaign.id}
                ></button>
              ))}
            </div>

            {/* Carousel Items */}
            <div className="carousel-inner">
              {campaigns.map((campaign, index) => (
                <div
                  className={`carousel-item ${index === 0 ? "active" : ""}`}
                  key={campaign.id}
                >
                  <div className="carousel-card">
                    <div className="row justify-content-center">
                      <CampaignSliderCard
                        id={campaign.id}
                        title={campaign.title}
                        text={campaign.description}
                        imgSrc={getCampaignImage(campaign)}
                        totalAmount={campaign.goal_amount}
                        currentAmount={campaign.raised_amount}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
