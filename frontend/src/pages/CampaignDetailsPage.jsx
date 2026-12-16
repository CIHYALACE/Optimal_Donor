import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import apiClient from "../api/client";
import { ENDPOINTS } from "../api/constants";
import {
  fetchCampaignById,
  donateToCampaign,
  cancelCampaign,
  fetchCampaignDonors,
  fetchRecentDonations,
  fetchCampaignUpdates,
  createCampaignUpdate,
  deleteCampaignUpdate,
  toggleCampaignBookmark,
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
import { CampaignDetailsSkeleton } from "../components/ui/SkeletonLoaders";
import { formatApiError } from "../utils/formatError";
import { getCampaignImage, getMediaUrl } from "../utils/media";
import { useFeedback } from "../components/ui/FeedbackProvider";

const PRESET_AMOUNTS = [10, 25, 50, 100];

export default function CampaignDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { toast, confirm } = useFeedback();

  const {
    currentCampaign,
    donors,
    recentDonations,
    updates,
    loading,
    donating,
    error,
  } = useSelector((state) => state.campaigns);
  const { comments, loading: commentsLoading } = useSelector((state) => state.comments);
  const { campaignRatings } = useSelector((state) => state.ratings);
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const galleryTouchX = useRef(null);

  const [showDonationForm, setShowDonationForm] = useState(false);
  const [donationAmount, setDonationAmount] = useState("");
  const [donationMessage, setDonationMessage] = useState("");
  const [donateAnonymously, setDonateAnonymously] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateContent, setUpdateContent] = useState("");
  const [updateImage, setUpdateImage] = useState(null);
  const [postingUpdate, setPostingUpdate] = useState(false);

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
      dispatch(fetchRecentDonations(id));
      dispatch(fetchCampaignUpdates(id));
    }
    return () => {
      dispatch(clearCurrentCampaign());
    };
  }, [dispatch, id]);

  // Handle Stripe Checkout return
  useEffect(() => {
    const sessionId = searchParams.get("checkout_session_id");
    const cancelled = searchParams.get("checkout_cancelled");
    if (cancelled) {
      toast.info("Checkout cancelled", "No payment was charged.");
      setSearchParams({}, { replace: true });
      return;
    }
    if (sessionId && id && isAuthenticated) {
      apiClient
        .post(`${ENDPOINTS.CAMPAIGNS}/${id}/confirm-checkout/`, { session_id: sessionId })
        .then(() => {
          toast.success("Donation confirmed!", "Thank you for supporting this fundraiser.");
          dispatch(fetchCampaignById(id));
          dispatch(fetchCampaignDonors(id));
          dispatch(fetchRecentDonations(id));
        })
        .catch((err) => {
          toast.error("Confirmation error", formatApiError(err.response?.data, "Unable to verify payment."));
        })
        .finally(() => {
          setSearchParams({}, { replace: true });
        });
    }
  }, [searchParams, setSearchParams, id, isAuthenticated, dispatch, toast]);

  // Lightbox keyboard navigation
  const images = currentCampaign?.images || [];
  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && images.length > 1) {
        setSelectedImageIdx((prev) => (prev + 1) % images.length);
      }
      if (e.key === "ArrowLeft" && images.length > 1) {
        setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, images.length]);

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
  const remainingAmount = currentCampaign
    ? Math.max(
        0,
        Number(
          (
            Number(currentCampaign.goal_amount || 0) -
            Number(currentCampaign.raised_amount || 0)
          ).toFixed(2)
        )
      )
    : 0;
  const isActiveCampaign =
    currentCampaign?.status === "active" && !isExpired && remainingAmount > 0;
  const donateButtonLabel = isActiveCampaign
    ? "Donate Now"
    : currentCampaign?.status === "completed" || remainingAmount <= 0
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

  const handleBookmarkToggle = async () => {
    if (!(await requireAuth("save this campaign"))) return;
    try {
      const res = await dispatch(toggleCampaignBookmark(currentCampaign.id)).unwrap();
      toast.success(res.bookmarked ? "Campaign saved" : "Removed from saved");
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not update bookmark."));
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied!", "Share it with friends and family.");
    } catch {
      toast.info("Share URL", shareUrl);
    }
  };

  const handleDonateClick = async (presetAmount = "") => {
    if (!(await requireAuth("donate to this campaign"))) return;
    if (presetAmount) setDonationAmount(String(presetAmount));
    setShowDonationForm(true);
  };

  const handleFormClose = () => {
    setShowDonationForm(false);
    setDonationAmount("");
    setDonationMessage("");
    setDonateAnonymously(false);
  };

  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(donationAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.warning("Invalid amount", "Please enter a valid positive donation amount.");
      return;
    }
    if (numericAmount > remainingAmount) {
      toast.warning(
        "Amount exceeds remaining goal",
        `Only $${remainingAmount.toLocaleString()} is left to reach the $${Number(
          currentCampaign.goal_amount
        ).toLocaleString()} goal.`
      );
      return;
    }

    setCheckingOut(true);
    try {
      // Check if Stripe Checkout is enabled on the backend; otherwise process directly
      const { data: checkout } = await apiClient.post(
        `${ENDPOINTS.CAMPAIGNS}/${currentCampaign.id}/create-checkout-session/`,
        {
          amount: numericAmount,
          message: donationMessage.trim(),
          is_anonymous: donateAnonymously,
        }
      );

      if (checkout.mode === "stripe" && checkout.checkout_url) {
        window.location.href = checkout.checkout_url;
        return;
      }

      await dispatch(
        donateToCampaign({
          campaignId: currentCampaign.id,
          amount: numericAmount,
          message: donationMessage.trim(),
          is_anonymous: donateAnonymously,
        })
      ).unwrap();

      dispatch(fetchCampaignById(currentCampaign.id));
      dispatch(fetchCampaignDonors(currentCampaign.id));
      dispatch(fetchRecentDonations(currentCampaign.id));
      handleFormClose();

      toast.success(
        "Thank you for donating!",
        `Your $${numericAmount.toLocaleString()} contribution has been recorded.`
      );
    } catch (err) {
      toast.error(
        "Donation failed",
        formatApiError(err?.response?.data || err, "Failed to process donation.")
      );
    } finally {
      setCheckingOut(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!updateTitle.trim() || !updateContent.trim()) return;

    const payload = new FormData();
    payload.append("campaign_id", currentCampaign.id);
    payload.append("title", updateTitle.trim());
    payload.append("content", updateContent.trim());
    if (updateImage) {
      payload.append("image", updateImage);
    }

    setPostingUpdate(true);
    try {
      await dispatch(createCampaignUpdate(payload)).unwrap();
      setUpdateTitle("");
      setUpdateContent("");
      setUpdateImage(null);
      setShowUpdateForm(false);
      toast.success("Update published", "Supporters can now see your progress milestone.");
    } catch (err) {
      toast.error("Update failed", formatApiError(err, "Could not publish update."));
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleDeleteUpdate = async (updateId) => {
    const ok = await confirm({
      title: "Delete this update?",
      message: "This milestone update will be removed from the campaign.",
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await dispatch(deleteCampaignUpdate(updateId)).unwrap();
      toast.info("Update deleted");
    } catch (err) {
      toast.error("Delete failed", formatApiError(err, "Could not delete update."));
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

  const mainImageSrc =
    images.length > 0
      ? getMediaUrl(images[selectedImageIdx]?.image)
      : getCampaignImage(currentCampaign);

  const shareText = encodeURIComponent(
    `Support "${currentCampaign?.title || "this cause"}" on Optimal Donor!`
  );
  const shareUrl = encodeURIComponent(window.location.href);

  const initials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?";

  return (
    <div className="container py-4 py-md-5 od-has-mobile-bar">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <Link to="/campaigns" className="btn btn-outline-secondary btn-sm px-3">
          <i className="fa-solid fa-arrow-left me-2" aria-hidden="true"></i>
          All Campaigns
        </Link>
        {currentCampaign && (
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className={`btn btn-sm px-3 ${
                currentCampaign.is_bookmarked ? "btn-success" : "btn-outline-secondary"
              }`}
              onClick={handleBookmarkToggle}
            >
              <i
                className={`${
                  currentCampaign.is_bookmarked ? "fa-solid" : "fa-regular"
                } fa-bookmark me-1`}
                aria-hidden="true"
              ></i>
              {currentCampaign.is_bookmarked ? "Saved" : "Save"}
            </button>
            {!isOwner && (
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
        )}
      </div>

      {loading && !currentCampaign && <CampaignDetailsSkeleton />}

      {error && (
        <div className="alert alert-danger rounded-4" role="alert">
          {formatApiError(error, "Failed to load campaign.")}
        </div>
      )}

      {currentCampaign && (
        <div className="row g-4 align-items-start">
          {/* Left column - Gallery, Story, Updates, Comments */}
          <div className="col-12 col-lg-7">
            <div className="od-card overflow-hidden mb-4">
              <div
                className="position-relative"
                style={{ cursor: "zoom-in", touchAction: "pan-y" }}
                onClick={() => setLightboxOpen(true)}
                onTouchStart={(e) => {
                  galleryTouchX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (galleryTouchX.current === null || images.length <= 1) return;
                  const delta = galleryTouchX.current - e.changedTouches[0].clientX;
                  galleryTouchX.current = null;
                  if (Math.abs(delta) > 40) {
                    setSelectedImageIdx((prev) =>
                      delta > 0
                        ? (prev + 1) % images.length
                        : (prev - 1 + images.length) % images.length
                    );
                  }
                }}
                title="Click to view fullscreen"
              >
                <img
                  src={mainImageSrc}
                  className="w-100 object-fit-cover od-detail-photo"
                  alt={currentCampaign.title}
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
                {images.length > 1 && (
                  <span
                    className="od-glass-pill position-absolute bottom-0 start-0 m-3"
                    style={{ fontSize: "0.74rem" }}
                  >
                    <i className="fa-regular fa-images me-1" aria-hidden="true"></i>
                    {selectedImageIdx + 1} / {images.length}
                  </span>
                )}
                <span
                  className="od-glass-pill position-absolute bottom-0 end-0 m-3"
                  style={{ fontSize: "0.74rem" }}
                >
                  <i className="fa-solid fa-expand me-1" aria-hidden="true"></i>
                  View full
                </span>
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

            {/* Campaign Updates / Milestones */}
            <div className="od-card p-4 p-md-5 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h4 fw-bold mb-0">
                  Progress Updates <span className="text-muted fw-normal">({updates.length})</span>
                </h2>
                {isOwner && (
                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm px-3"
                    onClick={() => setShowUpdateForm((prev) => !prev)}
                  >
                    <i className="fa-solid fa-plus me-1" aria-hidden="true"></i>
                    {showUpdateForm ? "Close" : "Post Update"}
                  </button>
                )}
              </div>

              {isOwner && showUpdateForm && (
                <form
                  onSubmit={handlePostUpdate}
                  className="p-3 rounded-4 mb-4 border"
                  style={{ background: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                >
                  <div className="mb-2">
                    <label htmlFor="updateTitle" className="form-label">
                      Milestone Title
                    </label>
                    <input
                      id="updateTitle"
                      type="text"
                      className="form-control"
                      placeholder="e.g., First medical shipment delivered!"
                      value={updateTitle}
                      onChange={(e) => setUpdateTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label htmlFor="updateContent" className="form-label">
                      Details
                    </label>
                    <textarea
                      id="updateContent"
                      className="form-control"
                      rows="3"
                      placeholder="Share your latest progress with donors..."
                      value={updateContent}
                      onChange={(e) => setUpdateContent(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="updatePhoto" className="form-label">
                      Photo <span className="text-muted fw-normal">(Optional)</span>
                    </label>
                    <input
                      id="updatePhoto"
                      type="file"
                      accept="image/*"
                      className="form-control form-control-sm"
                      onChange={(e) => setUpdateImage(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => setShowUpdateForm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-success btn-sm px-4"
                      disabled={postingUpdate}
                    >
                      {postingUpdate ? "Publishing..." : "Publish Update"}
                    </button>
                  </div>
                </form>
              )}

              {updates.length === 0 ? (
                <p className="text-muted small mb-0">
                  No organizer updates posted yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {updates.map((upd) => (
                    <div
                      key={upd.id}
                      className="p-3 rounded-4 border"
                      style={{ background: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <h3 className="h6 fw-bold mb-0">{upd.title}</h3>
                          <small className="text-muted">
                            {upd.author} · {new Date(upd.created_at).toLocaleDateString()}
                          </small>
                        </div>
                        {isOwner && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
                            onClick={() => handleDeleteUpdate(upd.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="small mb-2" style={{ color: "var(--text-secondary)", whiteSpace: "pre-line" }}>
                        {upd.content}
                      </p>
                      {upd.image && (
                        <img
                          src={getMediaUrl(upd.image)}
                          alt={upd.title}
                          className="img-fluid rounded-3 mt-1"
                          style={{ maxHeight: "240px", objectFit: "cover" }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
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
                <div className="mb-1">
                  <span className="display-6 fw-bold display-font" style={{ color: "var(--text-primary)" }}>
                    ${Number(currentCampaign.raised_amount || 0).toLocaleString()}
                  </span>
                  <span className="text-muted small ms-2">
                    raised of ${Number(currentCampaign.goal_amount || 0).toLocaleString()}
                  </span>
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
                      <div className="fw-bold">{recentDonations.length || donors.length}</div>
                      <small className="text-muted">Donations</small>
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
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="small text-muted fw-medium">Quick donate:</span>
                      <span className="small fw-semibold" style={{ color: "var(--brand-700)" }}>
                        ${remainingAmount.toLocaleString()} left to goal
                      </span>
                    </div>
                    <div className="d-flex gap-2 flex-wrap">
                      {PRESET_AMOUNTS.filter((amt) => amt <= remainingAmount).map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          className="btn btn-outline-success btn-sm flex-grow-1"
                          onClick={() => handleDonateClick(amt)}
                        >
                          ${amt}
                        </button>
                      ))}
                      {remainingAmount > 0 && remainingAmount < 10 && (
                        <button
                          type="button"
                          className="btn btn-outline-success btn-sm flex-grow-1"
                          onClick={() => handleDonateClick(remainingAmount)}
                        >
                          Complete Goal (${remainingAmount.toLocaleString()})
                        </button>
                      )}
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

                  {/* Share Actions */}
                  <div className="d-flex gap-2 pt-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm flex-grow-1"
                      onClick={handleCopyLink}
                    >
                      <i className="fa-solid fa-link me-1" aria-hidden="true"></i>
                      Copy Link
                    </button>
                    <a
                      href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-secondary btn-sm px-3"
                      aria-label="Share on WhatsApp"
                    >
                      <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-secondary btn-sm px-3"
                      aria-label="Share on X"
                    >
                      <i className="fa-brands fa-x-twitter" aria-hidden="true"></i>
                    </a>
                  </div>

                  {isOwner && (
                    <div className="d-flex gap-2 mt-1 pt-2 border-top">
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
                  <span className="badge rounded-pill px-2 py-1 od-rating-badge">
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

              {/* Recent Donations Feed (with messages & anonymity) */}
              <div className="od-card p-4">
                <h3 className="h6 fw-bold mb-3">
                  Recent Donations ({recentDonations.length})
                </h3>
                {recentDonations.length === 0 ? (
                  <p className="text-muted small mb-0">
                    No donations yet. Be the first to support this cause!
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {recentDonations.slice(0, 6).map((item) => (
                      <div key={item.id} className="d-flex gap-2 align-items-start">
                        <span className="od-avatar-circle">
                          {item.is_anonymous ? (
                            <i className="fa-solid fa-user-secret" aria-hidden="true"></i>
                          ) : (
                            initials(item.donor_name)
                          )}
                        </span>
                        <div className="flex-grow-1 min-w-0">
                          <div className="d-flex justify-content-between align-items-center gap-2">
                            <span className="fw-semibold small text-truncate">
                              {item.donor_name}
                            </span>
                            <span
                              className="fw-bold small px-2 py-1 rounded-pill flex-shrink-0"
                              style={{ background: "var(--brand-50)", color: "var(--brand-600)" }}
                            >
                              ${Number(item.amount).toLocaleString()}
                            </span>
                          </div>
                          {item.message && (
                            <p className="small text-muted mb-0 mt-1" style={{ fontStyle: "italic" }}>
                              &ldquo;{item.message}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && currentCampaign && (
        <div
          className="od-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Campaign image viewer"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="od-lightbox-btn"
            style={{ top: "1.5rem", right: "1.5rem" }}
            aria-label="Close image viewer"
            onClick={() => setLightboxOpen(false)}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>

          {images.length > 1 && (
            <button
              type="button"
              className="od-lightbox-btn od-lightbox-prev"
              style={{ left: "1.5rem", top: "50%", transform: "translateY(-50%)" }}
              aria-label="Previous image"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length);
              }}
            >
              <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
            </button>
          )}

          <img
            src={mainImageSrc}
            alt={currentCampaign.title}
            className="od-lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />

          {images.length > 1 && (
            <button
              type="button"
              className="od-lightbox-btn od-lightbox-next"
              style={{ right: "1.5rem", top: "50%", transform: "translateY(-50%)" }}
              aria-label="Next image"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImageIdx((prev) => (prev + 1) % images.length);
              }}
            >
              <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
            </button>
          )}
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
                    <div
                      className="d-flex justify-content-between align-items-center px-3 py-2 rounded-3 mb-3 small"
                      style={{ background: "var(--brand-50)", color: "var(--brand-700)" }}
                    >
                      <span>
                        Amount left to reach goal:{" "}
                        <strong>${remainingAmount.toLocaleString()}</strong>
                      </span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                        style={{ color: "var(--brand-700)" }}
                        onClick={() => setDonationAmount(String(remainingAmount))}
                      >
                        Fill remaining
                      </button>
                    </div>

                    <div className="d-flex gap-2 mb-3 flex-wrap">
                      {PRESET_AMOUNTS.filter((amt) => amt <= remainingAmount).map((amt) => (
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

                    <div className="mb-3">
                      <label htmlFor="donationAmount" className="form-label">
                        Donation Amount ($)
                      </label>
                      <div className="od-field-wrap">
                        <i className="fa-solid fa-dollar-sign od-field-icon" aria-hidden="true"></i>
                        <input
                          type="number"
                          className={`form-control form-control-lg ${
                            Number(donationAmount) > remainingAmount ? "is-invalid" : ""
                          }`}
                          id="donationAmount"
                          placeholder={`Max $${remainingAmount.toLocaleString()}`}
                          value={donationAmount}
                          onChange={(e) => setDonationAmount(e.target.value)}
                          min="1"
                          max={remainingAmount}
                          step="0.01"
                          required
                        />
                      </div>
                      {Number(donationAmount) > remainingAmount && (
                        <div className="text-danger small mt-1">
                          Exceeds remaining goal — maximum you can donate is $
                          {remainingAmount.toLocaleString()}.
                        </div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label htmlFor="donationMessage" className="form-label">
                        Words of Encouragement <span className="text-muted fw-normal">(Optional)</span>
                      </label>
                      <textarea
                        id="donationMessage"
                        className="form-control"
                        rows="2"
                        maxLength={280}
                        placeholder="Add a short supportive note..."
                        value={donationMessage}
                        onChange={(e) => setDonationMessage(e.target.value)}
                      />
                    </div>

                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="donateAnon"
                        checked={donateAnonymously}
                        onChange={(e) => setDonateAnonymously(e.target.checked)}
                      />
                      <label className="form-check-label small" htmlFor="donateAnon">
                        Hide my name publicly (donate as Anonymous Donor)
                      </label>
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-1">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={handleFormClose}
                      disabled={donating || checkingOut}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-success px-4"
                      disabled={
                        !donationAmount ||
                        Number(donationAmount) <= 0 ||
                        Number(donationAmount) > remainingAmount ||
                        donating ||
                        checkingOut
                      }
                    >
                      {donating || checkingOut
                        ? "Processing..."
                        : `Donate $${donationAmount || ""}`}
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
      {/* Mobile & Tablet Sticky Bottom Donate Bar */}
      {currentCampaign && !showDonationForm && !lightboxOpen && !reportTarget && (
        <div className="od-mobile-donate-bar">
          <div className="min-w-0">
            <div className="fw-bold small text-truncate" style={{ color: "var(--text-primary)" }}>
              ${Number(currentCampaign.raised_amount || 0).toLocaleString()}{" "}
              <span className="fw-normal text-muted">
                of ${Number(currentCampaign.goal_amount || 0).toLocaleString()}
              </span>
            </div>
            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
              {isActiveCampaign
                ? `$${remainingAmount.toLocaleString()} left to goal`
                : donateButtonLabel}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-success px-4 py-2 flex-shrink-0"
            onClick={() => handleDonateClick()}
            disabled={!isActiveCampaign}
          >
            <i className="fa-solid fa-hand-holding-heart me-1" aria-hidden="true"></i>
            {isActiveCampaign ? "Donate" : donateButtonLabel}
          </button>
        </div>
      )}
    </div>
  );
}
