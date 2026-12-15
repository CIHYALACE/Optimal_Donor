import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCampaignById,
  donateToCampaign,
  cancelCampaign,
  clearCurrentCampaign,
} from "../store/slices/campaignsSlice";
import ProgressBar from "../components/ui/ProgressBar";
import { formatApiError } from "../utils/formatError";
import { getCampaignImage } from "../utils/media";
import Swal from "sweetalert2";

export default function CampaignDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useDispatch();
  const { currentCampaign, loading, donating, error } = useSelector((state) => state.campaigns);
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [donationAmount, setDonationAmount] = useState("");

  useEffect(() => {
    if (id) {
      dispatch(fetchCampaignById(id));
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

  const handleDonateClick = () => {
    if (!isAuthenticated) {
      Swal.fire({
        icon: "info",
        title: "Sign in required",
        text: "Please sign in to donate to this campaign.",
        confirmButtonText: "Go to Sign In",
        showCancelButton: true,
      }).then((result) => {
        if (result.isConfirmed) {
          navigate("/login", { state: { from: { pathname: `/campaigns/${id}` } } });
        }
      });
      return;
    }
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
      Swal.fire("Invalid Amount", "Please enter a valid positive donation amount.", "warning");
      return;
    }

    try {
      await dispatch(
        donateToCampaign({ campaignId: currentCampaign.id, amount: numericAmount })
      ).unwrap();

      dispatch(fetchCampaignById(currentCampaign.id));
      handleFormClose();

      Swal.fire({
        icon: "success",
        title: "Thank you!",
        text: "Your donation has been successfully processed.",
      });
    } catch (err) {
      Swal.fire("Donation Failed", formatApiError(err, "Failed to process donation."), "error");
    }
  };

  const handleCancelCampaign = async () => {
    const confirm = await Swal.fire({
      title: "Cancel this campaign?",
      text: "This will mark the campaign as failed and stop accepting donations.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, cancel campaign",
      cancelButtonText: "Keep Active",
    });

    if (!confirm.isConfirmed) return;

    try {
      await dispatch(cancelCampaign(currentCampaign.id)).unwrap();
      Swal.fire("Cancelled", "The campaign has been cancelled.", "success");
    } catch (err) {
      Swal.fire("Error", formatApiError(err, "Failed to cancel campaign."), "error");
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <div className="mb-4">
        <Link to="/campaigns" className="btn btn-outline-success">
          <i className="fa-solid fa-arrow-left me-2" aria-hidden="true"></i>
          Back to Campaigns
        </Link>
      </div>

      {loading && !currentCampaign && (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading campaign...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {formatApiError(error, "Failed to load campaign.")}
        </div>
      )}

      {currentCampaign && (
        <div className="row">
          <div className="col-12 col-lg-7 mb-4">
            <div className="card border-0 shadow-sm border-top border-success border-2">
              <img
                src={getCampaignImage(currentCampaign)}
                className="card-img-top img-fluid border-bottom border-success border-2"
                alt={currentCampaign.title}
                style={{ maxHeight: "420px", objectFit: "cover" }}
              />
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <h1 className="card-title fs-2 fw-bold gidole-regular mb-0">
                    {currentCampaign.title}
                  </h1>
                  <div className="d-flex gap-2 flex-shrink-0">
                    {currentCampaign.category && (
                      <span className="badge bg-success">{currentCampaign.category.name}</span>
                    )}
                    <span
                      className={`badge ${
                        currentCampaign.status === "active"
                          ? "bg-primary"
                          : currentCampaign.status === "completed"
                          ? "bg-success"
                          : "bg-secondary"
                      }`}
                    >
                      {currentCampaign.status}
                    </span>
                  </div>
                </div>

                <div className="mb-4">
                  <ProgressBar
                    currentAmount={currentCampaign.raised_amount}
                    totalAmount={currentCampaign.goal_amount}
                  />
                  <div className="d-flex justify-content-between mt-2">
                    <span className="fw-bold text-success">
                      ${Number(currentCampaign.raised_amount || 0).toLocaleString()} raised
                    </span>
                    <span className="text-muted">
                      Goal: ${Number(currentCampaign.goal_amount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="d-grid gap-2 mt-3">
                  <button
                    className="btn btn-success btn-lg"
                    onClick={handleDonateClick}
                    disabled={!isActiveCampaign}
                  >
                    <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
                    {donateButtonLabel}
                  </button>

                  {canCancel && (
                    <button
                      className="btn btn-outline-danger"
                      onClick={handleCancelCampaign}
                      disabled={loading}
                    >
                      <i className="fa-solid fa-ban me-2" aria-hidden="true"></i>
                      Cancel Campaign
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="fs-4 fw-bold mb-3 text-success">Campaign Details</h2>
                <p className="mb-3" style={{ whiteSpace: "pre-line" }}>
                  {currentCampaign.description}
                </p>
                <hr />
                <div className="small text-muted d-flex flex-column gap-1">
                  <div>
                    <strong>Organizer:</strong> {currentCampaign.owner || "Anonymous"}
                  </div>
                  {currentCampaign.end_date && (
                    <div>
                      <strong>Ends:</strong>{" "}
                      {new Date(currentCampaign.end_date).toLocaleDateString()}
                    </div>
                  )}
                </div>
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
              <div className="modal-content">
                <form onSubmit={handleDonationSubmit}>
                  <div className="modal-header">
                    <h5 className="modal-title">Donate to {currentCampaign.title}</h5>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Close"
                      onClick={handleFormClose}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <p className="mb-3">
                      You are donating to: <strong>{currentCampaign.title}</strong>
                    </p>
                    <div className="mb-3">
                      <label htmlFor="donationAmount" className="form-label">
                        Donation Amount ($)
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        id="donationAmount"
                        value={donationAmount}
                        onChange={(e) => setDonationAmount(e.target.value)}
                        min="1"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleFormClose}
                      disabled={donating}
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="btn btn-success"
                      disabled={!donationAmount || donating}
                    >
                      {donating ? "Processing..." : "Donate"}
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
