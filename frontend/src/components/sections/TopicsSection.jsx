import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import FeaturedCampaignCard from "../cards/FeaturedCampaignCard";
import { getCampaignImage } from "../../utils/media";

export default function TopicsSection() {
  const navigate = useNavigate();
  const { campaigns, loading } = useSelector((state) => state.campaigns);

  const featuredCampaigns = campaigns.filter((campaign) => campaign.is_featured === true);

  const handleDonateNow = (campaignId) => {
    navigate(`/campaigns/${campaignId}`);
  };

  return (
    <div className="container mb-5 mt-5 mt-md-0">
      <div className="row">
        <h2 className="text-start">Featured Topics</h2>
        <p className="text-start text-muted">Find your cause and support a featured campaign</p>
      </div>
      <div className="row d-flex justify-content-center align-items-center gap-0 flex-wrap">
        {loading && campaigns.length === 0 ? (
          <div className="text-center py-4">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading featured campaigns...</span>
            </div>
          </div>
        ) : featuredCampaigns.length === 0 ? (
          <p className="text-muted text-center py-3">No featured campaigns yet.</p>
        ) : (
          featuredCampaigns.map((campaign) => (
            <FeaturedCampaignCard
              key={campaign.id}
              title={campaign.title}
              text={campaign.description}
              imgSrc={getCampaignImage(campaign)}
              action="Donate Now"
              onActionClick={() => handleDonateNow(campaign.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
