import { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchMyProfile,
  updateMyProfile,
  deleteUserAccount,
  clearUserProfile,
} from "../store/slices/usersSlice";
import { logoutUser, loadUser } from "../store/slices/authSlice";
import { fetchUserDonations } from "../store/slices/donationsSlice";
import {
  fetchBookmarkedCampaigns,
  toggleCampaignBookmark,
} from "../store/slices/campaignsSlice";
import { Container, Row, Col, Button } from "react-bootstrap";
import { useFeedback } from "../components/ui/FeedbackProvider";
import { ProfileSkeleton } from "../components/ui/SkeletonLoaders";
import { formatApiError } from "../utils/formatError";
import {
  FALLBACK_AVATAR_IMAGE,
  getCampaignImage,
  getMediaUrl,
} from "../utils/media";
import ProgressBar from "../components/ui/ProgressBar";

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
const BIO_MAX_LENGTH = 300;

export default function UserProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { toast, confirm } = useFeedback();

  const { userProfile, loading, saving, error } = useSelector((state) => state.users);
  const { userDonations, loading: donationsLoading } = useSelector((state) => state.donations);
  const { bookmarks } = useSelector((state) => state.campaigns);

  const [activeTab, setActiveTab] = useState("campaigns");
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    location: "",
    date_of_birth: "",
    picture: null,
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [formError, setFormError] = useState(null);
  const [draggingPhoto, setDraggingPhoto] = useState(false);

  useEffect(() => {
    dispatch(fetchMyProfile());
    dispatch(fetchUserDonations());
    dispatch(fetchBookmarkedCampaigns());
  }, [dispatch]);

  useEffect(() => {
    if (userProfile) {
      setFormData({
        name: userProfile?.user?.name || "",
        bio: userProfile?.bio || "",
        location: userProfile?.location || "",
        date_of_birth: userProfile?.date_of_birth || "",
        picture: null,
      });
    }
  }, [userProfile]);

  useEffect(() => {
    if (!formData.picture) {
      setPreviewUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(formData.picture);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [formData.picture]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearUserProfile());
    navigate("/");
  };

  const applySelectedFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setFormError("Profile image must be smaller than 5 MB.");
      return;
    }
    setFormError(null);
    setFormData((prev) => ({ ...prev, picture: file }));
  };

  const handlePictureChange = (e) => {
    applySelectedFile(e.target.files?.[0]);
  };

  const handlePhotoDrop = (e) => {
    e.preventDefault();
    setDraggingPhoto(false);
    applySelectedFile(e.dataTransfer.files?.[0]);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!formData.name.trim()) {
      setFormError("Full name is required.");
      return;
    }

    const payload = new FormData();
    payload.append("name", formData.name.trim());
    payload.append("bio", formData.bio || "");
    payload.append("location", formData.location || "");
    if (formData.date_of_birth) {
      payload.append("date_of_birth", formData.date_of_birth);
    }
    if (formData.picture) {
      payload.append("picture", formData.picture);
    }

    try {
      await dispatch(updateMyProfile(payload)).unwrap();
      dispatch(loadUser());
      toast.success("Profile updated", "Your profile changes have been saved.");
    } catch (err) {
      setFormError(formatApiError(err, "Failed to update profile."));
    }
  };

  const handleDeleteAccount = async () => {
    const userId = userProfile?.user?.id;
    if (!userId) return;

    const ok = await confirm({
      title: "Delete your account?",
      message: "This will permanently delete your account and all associated data. This cannot be undone.",
      confirmText: "Delete Forever",
      cancelText: "Keep Account",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await dispatch(deleteUserAccount(userId)).unwrap();
      await dispatch(logoutUser());
      dispatch(clearUserProfile());
      toast.success("Account deleted", "Your account has been permanently removed.");
      navigate("/");
    } catch (err) {
      toast.error("Delete failed", formatApiError(err, "Failed to delete account."));
    }
  };

  if (loading && !userProfile) {
    return <ProfileSkeleton />;
  }

  if (error && !userProfile) {
    return (
      <Container
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "65vh" }}
      >
        <div className="od-card p-5 text-center" style={{ maxWidth: "460px" }}>
          <h4 className="fw-bold mb-2">Unable to load profile</h4>
          <p className="text-muted small mb-4">
            {formatApiError(error, "Something went wrong while loading your profile.")}
          </p>
          <Button variant="success" onClick={() => dispatch(fetchMyProfile())}>
            Retry
          </Button>
        </div>
      </Container>
    );
  }

  const createdCampaigns = userProfile?.created_campaigns || [];
  const donatedCampaigns = userProfile?.donated_campaigns || [];
  const totalRaised = createdCampaigns.reduce(
    (sum, c) => sum + Number(c.raised_amount || 0),
    0
  );
  const activeCount = createdCampaigns.filter((c) => c.status === "active").length;
  const avatarSrc = getMediaUrl(userProfile?.picture, FALLBACK_AVATAR_IMAGE);

  return (
    <div className="pb-5">
      {/* Sleek Deep-Forest Cover Banner */}
      <div
        className="od-banner-mesh position-relative"
        style={{ height: "210px" }}
      >
        <Container className="h-100 d-flex justify-content-end align-items-start pt-4">
          <div className="d-flex gap-2">
            <Link to="/campaigns/create" className="btn btn-success btn-sm px-3 py-2">
              <i className="fa-solid fa-plus me-1" aria-hidden="true"></i>
              New Campaign
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-sm px-3 py-2 text-white"
              style={{
                background: "rgba(255,255,255,0.14)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255,255,255,0.22)",
              }}
            >
              <i className="fa-solid fa-right-from-bracket me-1" aria-hidden="true"></i>
              Sign Out
            </button>
          </div>
        </Container>
      </div>

      <Container>
        {/* Overlapping Profile Identity Card */}
        <div className="od-card p-4 p-md-4 mb-4" style={{ marginTop: "-72px", position: "relative", zIndex: 2 }}>
          <div className="d-flex flex-column flex-md-row align-items-center align-items-md-end justify-content-between gap-4">
            <div className="d-flex flex-column flex-md-row align-items-center gap-4 text-center text-md-start">
              <div
                className="position-relative flex-shrink-0"
                style={{
                  width: "116px",
                  height: "116px",
                  marginTop: "-44px",
                  borderRadius: "28px",
                  overflow: "hidden",
                  border: "4px solid var(--bg-surface)",
                  boxShadow: "var(--shadow-md)",
                  background: "var(--bg-surface)",
                }}
              >
                <img
                  src={previewUrl || avatarSrc}
                  alt={userProfile?.user?.name || "Profile"}
                  className="w-100 h-100 object-fit-cover"
                />
                <button
                  type="button"
                  aria-label="Change profile photo"
                  onClick={() => {
                    setActiveTab("settings");
                    setTimeout(() => fileInputRef.current?.click(), 50);
                  }}
                  className="position-absolute bottom-0 end-0 m-1 border-0 rounded-circle d-flex align-items-center justify-content-center"
                  style={{
                    width: "32px",
                    height: "32px",
                    background: "var(--brand-600)",
                    color: "#ffffff",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <i className="fa-solid fa-camera" style={{ fontSize: "0.78rem" }} aria-hidden="true"></i>
                </button>
              </div>

              <div>
                <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 mb-1">
                  <h1 className="h3 fw-bold mb-0">
                    {userProfile?.user?.name || "Optimal Donor Member"}
                  </h1>
                  <span
                    className="badge rounded-pill px-2 py-1"
                    style={{ background: "var(--brand-50)", color: "var(--brand-700)", fontSize: "0.74rem" }}
                  >
                    <i className="fa-solid fa-circle-check me-1" aria-hidden="true"></i>
                    Verified Member
                  </span>
                </div>

                <div className="d-flex flex-wrap justify-content-center justify-content-md-start gap-3 small text-muted mb-2">
                  <span>
                    <i className="fa-regular fa-envelope me-1" aria-hidden="true"></i>
                    {userProfile?.user?.email}
                  </span>
                  {userProfile?.location && (
                    <span>
                      <i className="fa-solid fa-location-dot me-1" aria-hidden="true"></i>
                      {userProfile.location}
                    </span>
                  )}
                  {userProfile?.date_of_birth && (
                    <span>
                      <i className="fa-regular fa-calendar me-1" aria-hidden="true"></i>
                      {new Date(userProfile.date_of_birth).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <p className="small mb-0" style={{ color: "var(--text-secondary)", maxWidth: "560px" }}>
                  {userProfile?.bio || "Add a short bio in Settings to introduce yourself to supporters."}
                </p>
              </div>
            </div>

            <div className="d-flex gap-2 flex-shrink-0">
              <button
                type="button"
                className="btn btn-outline-success btn-sm px-3 py-2"
                onClick={() => setActiveTab("settings")}
              >
                <i className="fa-solid fa-sliders me-1" aria-hidden="true"></i>
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        {/* 4-Card KPI Metrics Row */}
        <Row className="g-3 mb-4">
          <Col xs={6} lg={3}>
            <div className="od-kpi-card h-100 d-flex align-items-center gap-3">
              <span className="od-kpi-icon od-kpi-emerald">
                <i className="fa-solid fa-hand-holding-dollar" aria-hidden="true"></i>
              </span>
              <div>
                <div className="small text-muted">Total Donated</div>
                <div className="h4 fw-bold mb-0">
                  ${Number(userProfile?.total_donations || 0).toLocaleString()}
                </div>
              </div>
            </div>
          </Col>

          <Col xs={6} lg={3}>
            <div className="od-kpi-card h-100 d-flex align-items-center gap-3">
              <span className="od-kpi-icon od-kpi-blue">
                <i className="fa-solid fa-bullhorn" aria-hidden="true"></i>
              </span>
              <div>
                <div className="small text-muted">My Campaigns</div>
                <div className="h4 fw-bold mb-0">
                  {createdCampaigns.length}
                  <span className="small fw-normal text-muted ms-1">({activeCount} active)</span>
                </div>
              </div>
            </div>
          </Col>

          <Col xs={6} lg={3}>
            <div className="od-kpi-card h-100 d-flex align-items-center gap-3">
              <span className="od-kpi-icon od-kpi-amber">
                <i className="fa-solid fa-chart-line" aria-hidden="true"></i>
              </span>
              <div>
                <div className="small text-muted">Raised Together</div>
                <div className="h4 fw-bold mb-0">${totalRaised.toLocaleString()}</div>
              </div>
            </div>
          </Col>

          <Col xs={6} lg={3}>
            <div className="od-kpi-card h-100 d-flex align-items-center gap-3">
              <span className="od-kpi-icon od-kpi-purple">
                <i className="fa-solid fa-heart" aria-hidden="true"></i>
              </span>
              <div>
                <div className="small text-muted">Causes Backed</div>
                <div className="h4 fw-bold mb-0">{donatedCampaigns.length}</div>
              </div>
            </div>
          </Col>
        </Row>

        {/* Segmented Dashboard Tabs */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div className="od-segmented" role="tablist" aria-label="Profile sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "campaigns"}
              className={`od-segmented-btn ${activeTab === "campaigns" ? "active" : ""}`}
              onClick={() => setActiveTab("campaigns")}
            >
              <i className="fa-solid fa-layer-group" aria-hidden="true"></i>
              <span>My Campaigns</span>
              <span className="od-tab-count">{createdCampaigns.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "donations"}
              className={`od-segmented-btn ${activeTab === "donations" ? "active" : ""}`}
              onClick={() => setActiveTab("donations")}
            >
              <i className="fa-solid fa-receipt" aria-hidden="true"></i>
              <span>Donation History</span>
              <span className="od-tab-count">{userDonations.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "saved"}
              className={`od-segmented-btn ${activeTab === "saved" ? "active" : ""}`}
              onClick={() => setActiveTab("saved")}
            >
              <i className="fa-solid fa-bookmark" aria-hidden="true"></i>
              <span>Saved Causes</span>
              <span className="od-tab-count">{bookmarks.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "settings"}
              className={`od-segmented-btn ${activeTab === "settings" ? "active" : ""}`}
              onClick={() => setActiveTab("settings")}
            >
              <i className="fa-solid fa-gear" aria-hidden="true"></i>
              <span>Account Settings</span>
            </button>
          </div>
        </div>

        {/* TAB 1: My Campaigns */}
        {activeTab === "campaigns" && (
          <div>
            {createdCampaigns.length > 0 ? (
              <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                {createdCampaigns.map((campaign) => {
                  const raised = Number(campaign.raised_amount || 0);
                  const goal = Number(campaign.goal_amount || 0);
                  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

                  return (
                    <div key={campaign.id} className="col">
                      <div className="od-card card h-100 hover-lift">
                        <div className="od-card-img-wrap" style={{ height: "185px" }}>
                          <img
                            src={getCampaignImage(campaign)}
                            alt={campaign.title}
                            className="w-100 h-100 object-fit-cover"
                          />
                          <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between">
                            {campaign.category?.name ? (
                              <span className="od-glass-pill-light text-capitalize">
                                {campaign.category.name}
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="od-glass-pill text-capitalize">
                              {campaign.status || "active"}
                            </span>
                          </div>
                        </div>

                        <div className="card-body p-4 d-flex flex-column">
                          <h3 className="h5 fw-bold mb-2 line-clamp-2">{campaign.title}</h3>
                          <p className="small text-muted line-clamp-2 mb-3">
                            {campaign.description || "No description provided."}
                          </p>

                          <div className="mt-auto">
                            <div className="d-flex justify-content-between small mb-1">
                              <span className="fw-bold" style={{ color: "var(--brand-700)" }}>
                                ${raised.toLocaleString()} raised
                              </span>
                              <span className="text-muted fw-semibold">{pct}%</span>
                            </div>
                            <ProgressBar currentAmount={raised} totalAmount={goal} />
                            <div className="small text-muted mt-1 mb-3">
                              Goal: ${goal.toLocaleString()}
                            </div>

                            <div className="d-flex gap-2">
                              <Link
                                to={`/campaigns/${campaign.id}`}
                                className="btn btn-success btn-sm flex-grow-1 py-2"
                              >
                                View
                              </Link>
                              <Link
                                to={`/campaigns/${campaign.id}/edit`}
                                className="btn btn-outline-secondary btn-sm flex-grow-1 py-2"
                              >
                                <i className="fa-solid fa-pen me-1" aria-hidden="true"></i>
                                Edit
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="od-card p-5 text-center">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "64px", height: "64px", background: "var(--brand-50)", color: "var(--brand-600)" }}
                >
                  <i className="fa-solid fa-rocket fs-4" aria-hidden="true"></i>
                </div>
                <h3 className="h5 fw-bold mb-2">Launch your first fundraiser</h3>
                <p className="text-muted small mb-4">
                  Share your story and rally your community around a meaningful goal.
                </p>
                <Link to="/campaigns/create" className="btn btn-success px-4">
                  <i className="fa-solid fa-plus me-2" aria-hidden="true"></i>
                  Create Campaign
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Donation History */}
        {activeTab === "donations" && (
          <div className="od-card p-4 p-md-5">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
              <div>
                <h2 className="h5 fw-bold mb-1">Donation Activity</h2>
                <p className="text-muted small mb-0">
                  Every contribution you have made across Optimal Donor.
                </p>
              </div>
              <span
                className="fw-bold px-3 py-2 rounded-pill small"
                style={{ background: "var(--brand-50)", color: "var(--brand-700)" }}
              >
                Lifetime Total: ${Number(userProfile?.total_donations || 0).toLocaleString()}
              </span>
            </div>

            {donationsLoading && userDonations.length === 0 ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status">
                  <span className="visually-hidden">Loading donations...</span>
                </div>
              </div>
            ) : userDonations.length > 0 ? (
              <div className="d-flex flex-column gap-3">
                {userDonations.map((donation) => (
                  <div
                    key={donation.id}
                    className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3 p-3 rounded-4 border"
                    style={{ borderColor: "var(--border-subtle)", background: "var(--bg-page)" }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <span
                        className="od-kpi-icon"
                        style={{ background: "var(--brand-50)", color: "var(--brand-600)" }}
                      >
                        <i className="fa-solid fa-hand-holding-heart" aria-hidden="true"></i>
                      </span>
                      <div>
                        {donation.campaign_id ? (
                          <Link
                            to={`/campaigns/${donation.campaign_id}`}
                            className="fw-bold text-decoration-none d-block"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {donation.campaign}
                          </Link>
                        ) : (
                          <span className="fw-bold d-block">{donation.campaign}</span>
                        )}
                        <small className="text-muted">
                          <i className="fa-regular fa-clock me-1" aria-hidden="true"></i>
                          {donation.created_at
                            ? new Date(donation.created_at).toLocaleString()
                            : "Completed"}
                        </small>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-3 ms-auto">
                      <span
                        className="fw-bold px-3 py-1 rounded-pill"
                        style={{ background: "var(--brand-100)", color: "var(--brand-900)" }}
                      >
                        +${Number(donation.amount).toLocaleString()}
                      </span>
                      {donation.campaign_id && (
                        <Link
                          to={`/campaigns/${donation.campaign_id}`}
                          className="btn btn-outline-success btn-sm"
                        >
                          View Cause
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-5">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "60px", height: "60px", background: "var(--brand-50)", color: "var(--brand-600)" }}
                >
                  <i className="fa-solid fa-heart fs-4" aria-hidden="true"></i>
                </div>
                <h5 className="fw-bold mb-2">No donations yet</h5>
                <p className="text-muted small mb-4">
                  Explore active fundraisers and make your first impact today.
                </p>
                <Link to="/campaigns" className="btn btn-success px-4">
                  Explore Campaigns
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Saved / Bookmarked Causes */}
        {activeTab === "saved" && (
          <div>
            {bookmarks.length > 0 ? (
              <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                {bookmarks.map(({ id: bookmarkId, campaign }) => {
                  if (!campaign) return null;
                  const raised = Number(campaign.raised_amount || 0);
                  const goal = Number(campaign.goal_amount || 0);
                  return (
                    <div key={bookmarkId} className="col">
                      <div className="od-card card h-100 hover-lift">
                        <div className="od-card-img-wrap" style={{ height: "180px" }}>
                          <img
                            src={getCampaignImage(campaign)}
                            alt={campaign.title}
                            className="w-100 h-100 object-fit-cover"
                          />
                          {campaign.category?.name && (
                            <span className="od-glass-pill-light text-capitalize position-absolute top-0 start-0 m-3">
                              {campaign.category.name}
                            </span>
                          )}
                        </div>
                        <div className="card-body p-4 d-flex flex-column">
                          <h3 className="h5 fw-bold mb-2 line-clamp-2">{campaign.title}</h3>
                          <p className="small text-muted line-clamp-2 mb-3">
                            {campaign.description}
                          </p>
                          <div className="mt-auto">
                            <ProgressBar currentAmount={raised} totalAmount={goal} />
                            <div className="d-flex justify-content-between small text-muted mt-2 mb-3">
                              <span className="fw-semibold" style={{ color: "var(--brand-600)" }}>
                                ${raised.toLocaleString()} raised
                              </span>
                              <span>Goal ${goal.toLocaleString()}</span>
                            </div>
                            <div className="d-flex gap-2">
                              <Link
                                to={`/campaigns/${campaign.id}`}
                                className="btn btn-success btn-sm flex-grow-1 py-2"
                              >
                                Donate Now
                              </Link>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm px-3"
                                aria-label="Remove bookmark"
                                onClick={async () => {
                                  await dispatch(toggleCampaignBookmark(campaign.id));
                                  toast.info("Removed from saved causes");
                                }}
                              >
                                <i className="fa-solid fa-bookmark" aria-hidden="true"></i>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="od-card p-5 text-center">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "60px", height: "60px", background: "var(--brand-50)", color: "var(--brand-600)" }}
                >
                  <i className="fa-regular fa-bookmark fs-4" aria-hidden="true"></i>
                </div>
                <h5 className="fw-bold mb-2">No saved campaigns yet</h5>
                <p className="text-muted small mb-4">
                  Bookmark campaigns you want to follow or support later.
                </p>
                <Link to="/campaigns" className="btn btn-success px-4">
                  Browse Campaigns
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Inline Modern Profile Settings + Danger Zone */}
        {activeTab === "settings" && (
          <Row className="g-4">
            <Col lg={8}>
              <div className="od-card p-4 p-md-5">
                <h2 className="h5 fw-bold mb-1">Profile Settings</h2>
                <p className="text-muted small mb-4">
                  Update your public profile details and avatar photo.
                </p>

                {formError && (
                  <div className="alert alert-danger rounded-3 small" role="alert">
                    {formError}
                  </div>
                )}

                <form onSubmit={handleSaveProfile}>
                  {/* Photo Dropzone */}
                  <div className="mb-4">
                    <span className="form-label d-block">Profile Photo</span>
                    <label
                      htmlFor="profileAvatarUpload"
                      className={`od-dropzone d-flex flex-column flex-sm-row align-items-center gap-4 text-start mb-0 ${
                        draggingPhoto ? "dragging" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDraggingPhoto(true);
                      }}
                      onDragLeave={() => setDraggingPhoto(false)}
                      onDrop={handlePhotoDrop}
                    >
                      <img
                        src={previewUrl || avatarSrc}
                        alt="Avatar preview"
                        className="rounded-circle object-fit-cover flex-shrink-0"
                        style={{
                          width: "76px",
                          height: "76px",
                          border: "3px solid var(--bg-surface)",
                          boxShadow: "var(--shadow-sm)",
                        }}
                      />
                      <div>
                        <div className="fw-semibold small mb-1">
                          Drop a new photo here, or{" "}
                          <span style={{ color: "var(--brand-600)" }}>browse files</span>
                        </div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          PNG, JPG or WebP up to 5 MB.
                          {formData.picture ? ` Selected: ${formData.picture.name}` : ""}
                        </div>
                      </div>
                    </label>
                    <input
                      ref={fileInputRef}
                      id="profileAvatarUpload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        handlePictureChange(e);
                        e.target.value = "";
                      }}
                      className="visually-hidden"
                    />
                  </div>

                  <Row className="g-3 mb-3">
                    <Col md={12}>
                      <label htmlFor="settingsName" className="form-label">
                        Full Name
                      </label>
                      <div className="od-field-wrap">
                        <i className="fa-regular fa-user od-field-icon" aria-hidden="true"></i>
                        <input
                          id="settingsName"
                          type="text"
                          className="form-control"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Your full name"
                          required
                        />
                      </div>
                    </Col>

                    <Col md={6}>
                      <label htmlFor="settingsLocation" className="form-label">
                        Location
                      </label>
                      <div className="od-field-wrap">
                        <i className="fa-solid fa-location-dot od-field-icon" aria-hidden="true"></i>
                        <input
                          id="settingsLocation"
                          type="text"
                          className="form-control"
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                          placeholder="Cairo, Egypt"
                        />
                      </div>
                    </Col>

                    <Col md={6}>
                      <label htmlFor="settingsDob" className="form-label">
                        Date of Birth
                      </label>
                      <div className="od-field-wrap">
                        <i className="fa-regular fa-calendar od-field-icon" aria-hidden="true"></i>
                        <input
                          id="settingsDob"
                          type="date"
                          className="form-control"
                          value={formData.date_of_birth}
                          onChange={(e) =>
                            setFormData({ ...formData, date_of_birth: e.target.value })
                          }
                        />
                      </div>
                    </Col>

                    <Col md={12}>
                      <div className="d-flex justify-content-between align-items-center">
                        <label htmlFor="settingsBio" className="form-label">
                          Bio
                        </label>
                        <small className="text-muted">
                          {(formData.bio || "").length}/{BIO_MAX_LENGTH}
                        </small>
                      </div>
                      <textarea
                        id="settingsBio"
                        className="form-control"
                        rows="4"
                        maxLength={BIO_MAX_LENGTH}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        placeholder="Share what causes inspire you..."
                      />
                    </Col>
                  </Row>

                  <div className="d-flex justify-content-end gap-2 pt-2">
                    <button
                      type="submit"
                      className="btn btn-success px-4 py-2"
                      disabled={saving}
                    >
                      {saving ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          ></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check me-2" aria-hidden="true"></i>
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </Col>

            <Col lg={4}>
              <div className="od-card p-4 mb-4">
                <h3 className="h6 fw-bold mb-2">Account Security</h3>
                <p className="small text-muted mb-3">
                  Your account email is <strong>{userProfile?.user?.email}</strong>. Need to update
                  your password?
                </p>
                <Link to="/reset-password" className="btn btn-outline-success btn-sm w-100">
                  <i className="fa-solid fa-key me-2" aria-hidden="true"></i>
                  Reset Password
                </Link>
              </div>

              <div className="od-card od-danger-card p-4">
                <h3 className="h6 fw-bold text-danger mb-2">Danger Zone</h3>
                <p className="small text-muted mb-3">
                  Permanently remove your account, campaigns, and profile data. This cannot be
                  undone.
                </p>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm w-100"
                  onClick={handleDeleteAccount}
                >
                  <i className="fa-solid fa-trash me-2" aria-hidden="true"></i>
                  Delete Account
                </button>
              </div>
            </Col>
          </Row>
        )}
      </Container>
    </div>
  );
}
