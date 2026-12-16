import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import FeaturedCampaignCard from "../cards/FeaturedCampaignCard";
import { getCampaignImage } from "../../utils/media";

export default function TopicsSection() {
  const navigate = useNavigate();
  const { campaigns, loading } = useSelector((state) => state.campaigns);

  const featuredCampaigns = campaigns.filter((campaign) => campaign.is_featured === true);

  if (!loading && featuredCampaigns.length === 0) {
    return null;
  }

  return (
    <section className="py-5" style={{ background: "var(--bg-subtle)" }}>
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="od-section-kicker d-block">Spotlight</span>
            <h2 className="h2 fw-bold mb-1">Featured Campaigns</h2>
            <p className="text-muted mb-0">
              High-impact causes highlighted by our community moderators.
            </p>
          </div>
          <Link
            to="/campaigns"
            className="text-decoration-none fw-semibold small"
            style={{ color: "var(--brand-700)" }}
          >
            View all campaigns <i className="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
          </Link>
        </div>

        {loading && campaigns.length === 0 ? (
          <div className="text-center py-4">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading featured campaigns...</span>
            </div>
          </div>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3 g-md-4 od-mobile-snap-row">
            {featuredCampaigns.map((campaign) => (
              <div className="col od-mobile-snap-col" key={campaign.id}>
                <FeaturedCampaignCard
                  title={campaign.title}
                  text={campaign.description}
                  imgSrc={getCampaignImage(campaign)}
                  category={campaign.category?.name}
                  raisedAmount={campaign.raised_amount}
                  goalAmount={campaign.goal_amount}
                  action="Donate Now"
                  onActionClick={() => navigate(`/campaigns/${campaign.id}`)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
