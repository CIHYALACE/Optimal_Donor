import CampaignListCard from "../cards/CampaignListCard";
import { getCampaignImage } from "../../utils/media";

export default function CampaignsSection({ name, campaigns = [] }) {
  if (campaigns.length === 0) {
    return (
      <div className="my-4">
        {name && <h2 className="fs-3 fw-bold gidole-regular">{name}</h2>}
        <p className="text-muted">No campaigns available in this category.</p>
      </div>
    );
  }

  return (
    <div className="my-4">
      {name && <h2 className="fs-3 fw-bold gidole-regular mb-3">{name}</h2>}
      <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
        {campaigns.map((campaign) => (
          <div className="col" key={campaign.id}>
            <CampaignListCard
              image={getCampaignImage(campaign)}
              title={campaign.title}
              totalAmount={campaign.goal_amount}
              currentAmount={campaign.raised_amount}
              link={`/campaigns/${campaign.id}`}
              category={campaign.category?.name}
              status={campaign.status}
              rating={campaign.average_rating}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
