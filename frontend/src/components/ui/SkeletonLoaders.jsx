export function CampaignCardSkeleton() {
  return (
    <div className="od-card card h-100 overflow-hidden" aria-hidden="true">
      <div className="od-skeleton" style={{ height: "210px", borderRadius: 0 }} />
      <div className="card-body p-4 d-flex flex-column gap-2">
        <div className="od-skeleton" style={{ height: "22px", width: "78%" }} />
        <div className="od-skeleton" style={{ height: "14px", width: "95%" }} />
        <div className="od-skeleton mb-2" style={{ height: "14px", width: "65%" }} />
        <div className="od-skeleton" style={{ height: "8px", width: "100%" }} />
        <div className="d-flex justify-content-between mt-1 mb-2">
          <div className="od-skeleton" style={{ height: "14px", width: "35%" }} />
          <div className="od-skeleton" style={{ height: "14px", width: "25%" }} />
        </div>
        <div className="od-skeleton" style={{ height: "36px", width: "100%", borderRadius: "999px" }} />
      </div>
    </div>
  );
}

export function CampaignCardSkeletonGrid({ count = 3 }) {
  return (
    <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div className="col" key={idx}>
          <CampaignCardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function CampaignDetailsSkeleton() {
  return (
    <div className="row g-4" aria-hidden="true">
      <div className="col-12 col-lg-7">
        <div className="od-card overflow-hidden mb-4">
          <div className="od-skeleton" style={{ height: "420px", borderRadius: 0 }} />
          <div className="p-4 p-md-5 d-flex flex-column gap-3">
            <div className="od-skeleton" style={{ height: "32px", width: "70%" }} />
            <div className="od-skeleton" style={{ height: "16px", width: "40%" }} />
            <div className="od-skeleton" style={{ height: "14px", width: "100%" }} />
            <div className="od-skeleton" style={{ height: "14px", width: "92%" }} />
            <div className="od-skeleton" style={{ height: "14px", width: "80%" }} />
          </div>
        </div>
      </div>
      <div className="col-12 col-lg-5">
        <div className="od-card p-4 d-flex flex-column gap-3">
          <div className="od-skeleton" style={{ height: "38px", width: "55%" }} />
          <div className="od-skeleton" style={{ height: "10px", width: "100%" }} />
          <div className="row g-2">
            <div className="col-6">
              <div className="od-skeleton" style={{ height: "62px" }} />
            </div>
            <div className="col-6">
              <div className="od-skeleton" style={{ height: "62px" }} />
            </div>
          </div>
          <div className="od-skeleton" style={{ height: "48px", borderRadius: "999px" }} />
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="od-skeleton" style={{ height: "210px", borderRadius: 0 }} />
      <div className="container">
        <div className="od-card p-4 mb-4" style={{ marginTop: "-72px" }}>
          <div className="d-flex align-items-center gap-4">
            <div className="od-skeleton" style={{ width: "104px", height: "104px", borderRadius: "24px" }} />
            <div className="flex-grow-1 d-flex flex-column gap-2">
              <div className="od-skeleton" style={{ height: "26px", width: "220px" }} />
              <div className="od-skeleton" style={{ height: "14px", width: "320px", maxWidth: "100%" }} />
              <div className="od-skeleton" style={{ height: "14px", width: "260px", maxWidth: "100%" }} />
            </div>
          </div>
        </div>
        <div className="row g-3 mb-4">
          {[1, 2, 3, 4].map((i) => (
            <div className="col-6 col-lg-3" key={i}>
              <div className="od-skeleton" style={{ height: "86px", borderRadius: "16px" }} />
            </div>
          ))}
        </div>
        <CampaignCardSkeletonGrid count={3} />
      </div>
    </div>
  );
}
