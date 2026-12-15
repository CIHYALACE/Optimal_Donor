import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCampaignById,
  donateToCampaign,
  cancelCampaign,
  fetchCampaignDonors,
  clearCurrentCampaign,
} from "../store/slices/campaignsSlice";
import {
  fetchComments,
  createComment,
  deleteComment,
} from "../store/slices/commentsSlice";
import {
  fetchCampaignRatings,
  createRating,
} from "../store/slices/ratingsSlice";
import { createReport } from "../store/slices/reportsSlice";
import ProgressBar from "../components/ui/ProgressBar";
import { formatApiError } from "../utils/formatError";
import { getCampaignImage, getMediaUrl } from "../utils/media";
import { useFeedback } from "../components/ui/FeedbackProvider";

const PRESET_AMOUNTS = [10, 25, 50, 100];

export default function CampaignDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useDispatch();
  const { toast, confirm } = useFeedback();

  const { currentCampaign, donors, loading, donating, error } = useSelector(
    (state) => state.campaigns
  );
  const { comments, loading: commentsLoading } = useSelector((state) => state.comments);
  const { campaignRatings } = useSelector((state) => state.ratings);
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [donationAmount, setDonationAmount] = useState("");

  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const [hoverRating, setHoverRating] = useState(0);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (id) {
      setSelectedImageIdx(0);
      dispatch(fetchCampaignById(id));
      dispatch(fetchComments(id));
      dispatch(fetchCampaignRatings(id));
      dispatch(fetchCampaignDonors(id));
    }
    return () => {
      dispatch(clearCurrentCampaign());
    };
  }, [dispatch, id]);

  const isOwner = Boolean(
    isAuthenticated && user && currentCampaign && user.id === currentCampaign.owner_id
  );
  const canCancel = Boolean(
    isOwner &&
      currentCampaign.status === "active" &&
      Number(currentCampaign.raised_amount) < 0.25 * Number(currentCampaign.goal_amount)
  );
  const isExpired = Boolean(
    currentCampaign?.end_date && new Date(currentCampaign.end_date) <= new Date()
  );
  const isActiveCampaign = currentCampaign?.status === "active" && !isExpired;
  const donateButtonLabel = isActiveCampaign
    ? "Donate Now"
    : currentCampaign?.status === "completed"
    ? "Campaign Funded"
    : currentCampaign?.status === "failed"
    ? "Campaign Cancelled"
    : "Campaign Ended";

  const daysRemaining = currentCampaign?.end_date
    ? Math.max(
        0,
        Math.ceil((new Date(currentCampaign.end_date) - new Date()) / (1000 * 60 * 60 * 24))
      )
    : null;

  const userRating =
    isAuthenticated && user
      ? campaignRatings.find((r) => r.user_id === user.id)?.value || 0
      : 0;

  const averageRating =
    campaignRatings.length > 0
      ? campaignRatings.reduce((sum, r) => sum + Number(r.value), 0) / campaignRatings.length
      : Number(currentCampaign?.average_rating || 0);

  const requireAuth = async (actionLabel) => {
    if (isAuthenticated) return true;
    const goLogin = await confirm({
      title: "Sign in required",
      message: `Please sign in to ${actionLabel}.`,
      confirmText: "Go to Sign In",
      cancelText: "Not Now",
      variant: "primary",
    });
    if (goLogin) {
      navigate("/login", { state: { from: { pathname: `/campaigns/${id}` } } });
    }
    return false;
  };

  const handleDonateClick = async (presetAmount = "") => {
    if (!(await requireAuth("donate to this campaign"))) return;
    if (presetAmount) setDonationAmount(String(presetAmount));
    setShowDonationForm(true);
  };

  const handleFormClose = () => {
    setShowDonationForm(false);
    setDonationAmount("");
  };

  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(donationAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.warning("Invalid amount", "Please enter a valid positive donation amount.");
      return;
    }

    try {
      await dispatch(
        donateToCampaign({ campaignId: currentCampaign.id, amount: numericAmount })
      ).unwrap();

      dispatch(fetchCampaignById(currentCampaign.id));
      dispatch(fetchCampaignDonors(currentCampaign.id));
      handleFormClose();

      toast.success(
        "Thank you for donating!",
        `Your $${numericAmount.toLocaleString()} contribution has been recorded.`
      );
    } catch (err) {
      toast.error("Donation failed", formatApiError(err, "Failed to process donation."));
    }
  };

  const handleCancelCampaign = async () => {
    const ok = await confirm({
      title: "Cancel this campaign?",
      message: "This will mark the campaign as failed and stop accepting donations.",
      confirmText: "Yes, cancel campaign",
      cancelText: "Keep Active",
      variant: "danger",
    });

    if (!ok) return;

    try {
      await dispatch(cancelCampaign(currentCampaign.id)).unwrap();
      toast.success("Campaign cancelled", "The campaign is no longer accepting donations.");
    } catch (err) {
      toast.error("Cancel failed", formatApiError(err, "Failed to cancel campaign."));
    }
  };

  const handleRateCampaign = async (value) => {
    if (!(await requireAuth("rate this campaign"))) return;
    try {
      await dispatch(createRating({ campaign_id: currentCampaign.id, value })).unwrap();
      dispatch(fetchCampaignRatings(currentCampaign.id));
      toast.success(`Rated ${value}/5 stars`, "Thanks for sharing your feedback.");
    } catch (err) {
      toast.error("Rating error", formatApiError(err, "Could not submit rating."));
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!(await requireAuth("post a comment"))) return;
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmittingComment(true);
    try {
      await dispatch(
        createComment({ campaign_id: currentCampaign.id, text: trimmed })
      ).unwrap();
      setCommentText("");
      toast.success("Comment posted");
    } catch (err) {
      toast.error("Comment error", formatApiError(err, "Could not post comment."));
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    const ok = await confirm({
      title: "Delete comment?",
      message: "This comment will be permanently removed.",
      confirmText: "Delete",
      cancelText: "Cancel",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await dispatch(deleteComment(commentId)).unwrap();
      toast.info("Comment deleted");
    } catch (err) {
      toast.error("Delete failed", formatApiError(err, "Could not delete comment."));
    }
  };

  const openReportModal = async (type, targetId) => {
    if (!(await requireAuth("submit a report"))) return;
    setReportTarget({ type, id: targetId });
    setReportReason("");
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;

    const payload =
      reportTarget.type === "project"
        ? { report_type: "project", project: reportTarget.id, reason: reportReason.trim() }
        : { report_type: "comment", comment: reportTarget.id, reason: reportReason.trim() };

    setSubmittingReport(true);
    try {
      await dispatch(createReport(payload)).unwrap();
      setReportTarget(null);
      setReportReason("");
      toast.success("Report submitted", "Thank you. Our moderation team will review it.");
    } catch (err) {
      toast.error("Report error", formatApiError(err, "Could not submit report."));
    } finally {
      setSubmittingReport(false);
    }
  };

  const images = currentCampaign?.images || [];
  const mainImageSrc =
    images.length > 0
      ? getMediaUrl(images[selectedImageIdx]?.image)
      : getCampaignImage(currentCampaign);

  const initials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?";

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <Link to="/campaigns" className="btn btn-outline-secondary btn-sm px-3">
          <i className="fa-solid fa-arrow-left me-2" aria-hidden="true"></i>
          All Campaigns
        </Link>
        {currentCampaign && !isOwner && (
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm px-3"
            onClick={() => openReportModal("project", currentCampaign.id)}
          >
            <i className="fa-solid fa-flag me-1" aria-hidden="true"></i>
            Report
          </button>
        )}
      </div>

      {loading && !currentCampaign && (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading campaign...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger rounded-4" role="alert">
          {formatApiError(error, "Failed to load campaign.")}
        </div>
      )}

      {currentCampaign && (
        <div className="row g-4 align-items-start">
          {/* Left column - Gallery, Story, Comments */}
          <div className="col-12 col-lg-7">
            <div className="od-card overflow-hidden mb-4">
              <div className="position-relative">
                <img
                  src={mainImageSrc}
                  className="w-100 object-fit-cover"
                  alt={currentCampaign.title}
                  style={{ height: "420px" }}
                />
                <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between">
                  {currentCampaign.category ? (
                    <span className="od-glass-pill-light text-capitalize">
                      {currentCampaign.category.name}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="od-glass-pill text-capitalize">{currentCampaign.status}</span>
                </div>
              </div>

              {images.length > 1 && (
                <div className="d-flex gap-2 p-3 bg-light overflow-auto border-top">
                  {images.map((img, idx) => (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className="p-0 overflow-hidden flex-shrink-0"
                      style={{
                        width: "80px",
                        height: "58px",
                        borderRadius: "10px",
                        border:
                          idx === selectedImageIdx
                            ? "2.5px solid var(--brand-600)"
                            : "2px solid transparent",
                      }}
                    >
                      <img
                        src={getMediaUrl(img.image)}
                        alt={`${currentCampaign.title} ${idx + 1}`}
                        className="w-100 h-100 object-fit-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 p-md-5">
                <h1 className="h2 fw-bold mb-3">{currentCampaign.title}</h1>

                <div className="d-flex flex-wrap align-items-center gap-3 pb-4 mb-4 border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    <span className="od-avatar-circle">{initials(currentCampaign.owner)}</span>
                    <div>
                      <div className="small text-muted">Organized by</div>
                      <div className="fw-semibold small">
                        {currentCampaign.owner || "Anonymous"}
                      </div>
                    </div>
                  </div>

                  {currentCampaign.end_date && (
                    <div className="ms-sm-auto small text-muted">
                      <i className="fa-regular fa-calendar me-1" aria-hidden="true"></i>
                      Ends {new Date(currentCampaign.end_date).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <h2 className="h5 fw-bold mb-3">About this fundraiser</h2>
                <p
                  className="mb-4"
                  style={{ color: "var(--text-secondary)", lineHeight: 1.8, whiteSpace: "pre-line" }}
                >
                  {currentCampaign.description}
                </p>

                {currentCampaign.tags?.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 pt-2">
                    {currentCampaign.tags.map((tag) => (
                      <Link
                        key={tag.id}
                        to={`/campaigns?tags=${tag.id}`}
                        className="text-decoration-none px-3 py-1 rounded-pill small fw-semibold"
                        style={{ background: "var(--brand-50)", color: "var(--brand-700)" }}
                      >
                        #{tag.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Comments Section */}
            <div className="od-card p-4 p-md-5">
              <h2 className="h4 fw-bold mb-4">
                Words of Support <span className="text-muted fw-normal">({comments.length})</span>
              </h2>

              <form onSubmit={handleCommentSubmit} className="mb-4">
                <label htmlFor="commentInput" className="visually-hidden">
                  Write a comment
                </label>
                <textarea
                  id="commentInput"
                  className="form-control mb-3"
                  rows="3"
                  placeholder={
                    isAuthenticated
                      ? "Leave an encouraging message or ask a question..."
                      : "Sign in to join the conversation..."
                  }
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <div className="d-flex justify-content-end">
                  <button
                    type="submit"
                    className="btn btn-success px-4"
                    disabled={submittingComment || !commentText.trim()}
                  >
                    {submittingComment ? "Posting..." : "Post Comment"}
                  </button>
                </div>
              </form>

              {commentsLoading && comments.length === 0 ? (
                <p className="text-muted small">Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className="text-muted small text-center py-3 mb-0">
                  No comments yet. Be the first to share words of support!
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="d-flex gap-3 p-3 rounded-4"
                      style={{ background: "var(--bg-page)" }}
                    >
                      <span className="od-avatar-circle">{initials(comment.user)}</span>
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <div>
                            <strong className="small me-2">{comment.user || "Supporter"}</strong>
                            <small className="text-muted">
                              {comment.created_at
                                ? new Date(comment.created_at).toLocaleDateString()
                                : ""}
                            </small>
                          </div>
                          <div>
                            {isAuthenticated && user && comment.user_id === user.id ? (
                              <button
                                type="button"
                                className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
                                onClick={() => handleDeleteComment(comment.id)}
                              >
                                Delete
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                                onClick={() => openReportModal("comment", comment.id)}
                              >
                                Report
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="small mb-0" style={{ color: "var(--text-secondary)" }}>
                          {comment.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column - Sticky Donation Sidebar */}
          <div className="col-12 col-lg-5">
            <div className="od-sticky-sidebar d-flex flex-column gap-4">
              {/* Primary Fundraising Card */}
              <div className="od-card p-4">
                <div className="d-flex align-items-baseline justify-content-between mb-1">
                  <div>
                    <span className="display-6 fw-bold display-font" style={{ color: "var(--brand-950)" }}>
                      ${Number(currentCampaign.raised_amount || 0).toLocaleString()}
                    </span>
                    <span className="text-muted small ms-2">
                      raised of ${Number(currentCampaign.goal_amount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="my-3">
                  <ProgressBar
                    currentAmount={currentCampaign.raised_amount}
                    totalAmount={currentCampaign.goal_amount}
                    showPercent
                  />
                </div>

                <div className="row g-2 mb-4 text-center">
                  <div className="col-6">
                    <div className="p-2 rounded-3" style={{ background: "var(--bg-subtle)" }}>
                      <div className="fw-bold">{donors.length}</div>
                      <small className="text-muted">Supporters</small>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 rounded-3" style={{ background: "var(--bg-subtle)" }}>
                      <div className="fw-bold">
                        {daysRemaining === null ? "—" : daysRemaining === 0 ? "Ended" : `${daysRemaining}d`}
                      </div>
                      <small className="text-muted">Time Left</small>
                    </div>
                  </div>
                </div>

                {isActiveCampaign && (
                  <div className="mb-3">
                    <div className="small text-muted fw-medium mb-2">Quick donate:</div>
                    <div className="d-flex gap-2 flex-wrap">
                      {PRESET_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          className="btn btn-outline-success btn-sm flex-grow-1"
                          onClick={() => handleDonateClick(amt)}
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="d-grid gap-2">
                  <button
                    className="btn btn-success btn-lg py-3"
                    onClick={() => handleDonateClick()}
                    disabled={!isActiveCampaign}
                  >
                    <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
                    {donateButtonLabel}
                  </button>

                  {isOwner && (
                    <div className="d-flex gap-2 mt-1">
                      <Link
                        to={`/campaigns/${currentCampaign.id}/edit`}
                        className="btn btn-outline-success flex-grow-1"
                      >
                        <i className="fa-solid fa-pen-to-square me-1" aria-hidden="true"></i>
                        Edit
                      </Link>
                      {canCancel && (
                        <button
                          className="btn btn-outline-danger flex-grow-1"
                          onClick={handleCancelCampaign}
                          disabled={loading}
                        >
                          <i className="fa-solid fa-ban me-1" aria-hidden="true"></i>
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Community Rating Card */}
              <div className="od-card p-4">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <h3 className="h6 fw-bold mb-0">Community Rating</h3>
                  <span
                    className="badge rounded-pill px-2 py-1"
                    style={{ background: "#fef3c7", color: "#b45309" }}
                  >
                    <i className="fa-solid fa-star me-1" aria-hidden="true"></i>
                    {averageRating.toFixed(1)} ({campaignRatings.length})
                  </span>
                </div>
                <p className="small text-muted mb-2">
                  {userRating
                    ? `You rated ${userRating}/5 — click a star to update`
                    : "Click a star to rate this campaign"}
                </p>
                <div className="d-flex gap-1" role="group" aria-label="Rate campaign from 1 to 5 stars">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= (hoverRating || userRating);
                    return (
                      <button
                        key={star}
                        type="button"
                        className="btn btn-link p-1 fs-4"
                        style={{ color: "var(--accent-amber)" }}
                        aria-label={`Rate ${star} out of 5`}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => handleRateCampaign(star)}
                      >
                        <i
                          className={filled ? "fa-solid fa-star" : "fa-regular fa-star"}
                          aria-hidden="true"
                        ></i>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Top Supporters Card */}
              <div className="od-card p-4">
                <h3 className="h6 fw-bold mb-3">Recent Supporters ({donors.length})</h3>
                {donors.length === 0 ? (
                  <p className="text-muted small mb-0">
                    No donations yet. Be the first to support this cause!
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {donors.slice(0, 6).map((donor) => (
                      <div
                        key={donor.id}
                        className="d-flex justify-content-between align-items-center"
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span className="od-avatar-circle">{initials(donor.name)}</span>
                          <div>
                            <div className="fw-semibold small">{donor.name}</div>
                            <small className="text-muted">
                              {donor.donations_count} donation
                              {donor.donations_count === 1 ? "" : "s"}
                            </small>
                          </div>
                        </div>
                        <span
                          className="fw-bold small px-3 py-1 rounded-pill"
                          style={{ background: "var(--brand-50)", color: "var(--brand-700)" }}
                        >
                          ${Number(donor.total_donated).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Donation Form Modal */}
      {showDonationForm && currentCampaign && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div className="modal show d-block" tabIndex="-1" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content p-2">
                <form onSubmit={handleDonationSubmit}>
                  <div className="modal-header border-0 pb-1">
                    <h5 className="modal-title fw-bold">Support {currentCampaign.title}</h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Close"
                      onClick={handleFormClose}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <div className="d-flex gap-2 mb-3">
                      {PRESET_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDonationAmount(String(amt))}
                          className={`btn btn-sm flex-grow-1 ${
                            Number(donationAmount) === amt
                              ? "btn-success"
                              : "btn-outline-success"
                          }`}
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>
                    <div className="mb-2">
                      <label htmlFor="donationAmount" className="form-label">
                        Custom Amount ($)
                      </label>
                      <input
                        type="number"
                        className="form-control form-control-lg"
                        id="donationAmount"
                        placeholder="Enter amount"
                        value={donationAmount}
                        onChange={(e) => setDonationAmount(e.target.value)}
                        min="1"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-1">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={handleFormClose}
                      disabled={donating}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-success px-4"
                      disabled={!donationAmount || donating}
                    >
                      {donating ? "Processing..." : `Donate $${donationAmount || ""}`}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div className="modal show d-block" tabIndex="-1" role="dialog" aria-modal="true">
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content p-2">
                <form onSubmit={handleReportSubmit}>
                  <div className="modal-header border-0 pb-1">
                    <h5 className="modal-title fw-bold">
                      Report {reportTarget.type === "project" ? "Campaign" : "Comment"}
                    </h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Close"
                      onClick={() => setReportTarget(null)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <label htmlFor="reportReason" className="form-label">
                      Reason for reporting
                    </label>
                    <textarea
                      id="reportReason"
                      className="form-control"
                      rows="4"
                      placeholder="Describe why this violates platform guidelines..."
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      required
                    />
                  </div>
                  <div className="modal-footer border-0 pt-1">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setReportTarget(null)}
                      disabled={submittingReport}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-danger px-4"
                      disabled={submittingReport || !reportReason.trim()}
                    >
                      {submittingReport ? "Submitting..." : "Submit Report"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
