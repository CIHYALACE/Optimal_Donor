import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { fetchLatestCampaigns } from "../../store/slices/latestCampaignsSlice";
import FeaturedCampaignCard from "../cards/FeaturedCampaignCard";
import { CampaignCardSkeletonGrid } from "../ui/SkeletonLoaders";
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
      <section className="py-5">
        <div className="container">
          <CampaignCardSkeletonGrid count={3} />
        </div>
      </section>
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
    <section className="py-5">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="od-section-kicker d-block">Freshly Launched</span>
            <h2 className="h2 fw-bold mb-1">Latest Campaigns</h2>
            <p className="text-muted mb-0">
              Be an early supporter of newly created fundraisers.
            </p>
          </div>
          <Link
            to="/campaigns"
            className="text-decoration-none fw-semibold small"
            style={{ color: "var(--brand-700)" }}
          >
            Explore all <i className="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
          </Link>
        </div>

        {latestCampaigns.length === 0 ? (
          <p className="text-muted text-center py-4">No campaigns available yet.</p>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3 g-md-4 od-mobile-snap-row">
            {latestCampaigns.map((campaign) => (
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
