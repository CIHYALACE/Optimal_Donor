import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchLatestCampaigns } from "../../store/slices/latestCampaignsSlice";
import FeaturedCampaignCard from "../cards/FeaturedCampaignCard";
import { formatApiError } from "../../utils/formatError";
import { getCampaignImage } from "../../utils/media";

export default function LatestCampaigns() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { latestCampaigns, loading, error } = useSelector((state) => state.latestCampaigns);

  useEffect(() => {
    dispatch(fetchLatestCampaigns());
  }, [dispatch]);

  if (loading && latestCampaigns.length === 0) {
    return (
      <div className="container text-center my-5">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading latest campaigns...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container my-4">
        <div className="alert alert-danger">
          {formatApiError(error, "Failed to load latest campaigns.")}
        </div>
      </div>
    );
  }

  return (
    <div className="container mb-5 mt-5 mt-md-0">
      <div className="row">
        <h2 className="text-start">Latest Campaigns</h2>
        <p className="text-start text-muted">Explore recently launched fundraisers</p>
      </div>
      <div className="row d-flex justify-content-center align-items-center gap-0 flex-wrap">
        {latestCampaigns.length === 0 ? (
          <p className="text-muted text-center py-3">No campaigns available yet.</p>
        ) : (
          latestCampaigns.map((campaign) => (
            <FeaturedCampaignCard
              key={campaign.id}
              title={campaign.title}
              text={campaign.description}
              imgSrc={getCampaignImage(campaign)}
              action="Donate Now"
              onActionClick={() => navigate(`/campaigns/${campaign.id}`)}
            />
          ))
        )}
      </div>
    </div>
  );
}
