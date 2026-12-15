import { useEffect, useState } from "react";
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
  Card,
  Button,
  Container,
  Modal,
  Form,
  Row,
  Col,
  Badge,
  Tabs,
  Tab,
  Table,
} from "react-bootstrap";
import {
  FaEdit,
  FaSignOutAlt,
  FaTrash,
  FaUser,
  FaDollarSign,
  FaCalendarAlt,
  FaGift,
} from "react-icons/fa";
import { FaLocationDot } from "react-icons/fa6";
import Swal from "sweetalert2";
import { formatApiError } from "../utils/formatError";
import {
  FALLBACK_AVATAR_IMAGE,
  getCampaignImage,
  getMediaUrl,
} from "../utils/media";
import ProgressBar from "../components/ui/ProgressBar";

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

export default function UserProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userProfile, loading, saving, error } = useSelector((state) => state.users);
  const { userDonations, loading: donationsLoading } = useSelector((state) => state.donations);

  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    location: "",
    date_of_birth: "",
    picture: null,
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [formError, setFormError] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    dispatch(fetchMyProfile());
    dispatch(fetchUserDonations());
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

  const handleEditProfile = () => {
    setFormError(null);
    setShowEditModal(true);
  };

  const handlePictureChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setFormError("Profile image must be smaller than 5 MB.");
      return;
    }
    setFormError(null);
    setFormData((prev) => ({ ...prev, picture: file }));
  };

  const handleSaveProfile = async () => {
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
      setShowEditModal(false);
      Swal.fire("Saved", "Your profile has been updated.", "success");
    } catch (err) {
      setFormError(formatApiError(err, "Failed to update profile."));
    }
  };

  const handleDeleteAccount = async () => {
    const userId = userProfile?.user?.id;
    if (!userId) return;

    try {
      await dispatch(deleteUserAccount(userId)).unwrap();
      await dispatch(logoutUser());
      dispatch(clearUserProfile());
      setShowDeleteConfirm(false);
      Swal.fire("Account Deleted", "Your account has been permanently removed.", "success");
      navigate("/");
    } catch (err) {
      Swal.fire("Error", formatApiError(err, "Failed to delete account."), "error");
    }
  };

  if (loading && !userProfile) {
    return (
      <Container
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "60vh" }}
      >
        <div className="text-center">
          <div
            className="spinner-border text-success"
            role="status"
            style={{ width: "3rem", height: "3rem" }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3 text-muted">Loading your profile...</p>
        </div>
      </Container>
    );
  }

  if (error && !userProfile) {
    return (
      <Container
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "60vh" }}
      >
        <div className="text-center">
          <div className="alert alert-danger">
            <h4>Error Loading Profile</h4>
            <p>{formatApiError(error, "Unable to load profile.")}</p>
            <Button variant="outline-danger" onClick={() => dispatch(fetchMyProfile())}>
              Try Again
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const avatarSrc = getMediaUrl(userProfile?.picture, FALLBACK_AVATAR_IMAGE);

  return (
    <Container fluid className="p-0">
      {/* Hero Banner Section */}
      <div
        className="position-relative"
        style={{
          background: "linear-gradient(135deg, #1e7b4a, #0f3668)",
          minHeight: "260px",
          overflow: "hidden",
        }}
      >
        <Container className="py-5 d-flex flex-column justify-content-end">
          <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
            <div
              className="position-relative flex-shrink-0"
              style={{
                width: "140px",
                height: "140px",
                borderRadius: "50%",
                overflow: "hidden",
                border: "5px solid white",
                boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
              }}
            >
              <img
                src={avatarSrc}
                alt={userProfile?.user?.name || "User profile"}
                className="w-100 h-100 object-fit-cover bg-white"
              />
              <button
                type="button"
                aria-label="Edit profile picture"
                className="position-absolute bottom-0 end-0 p-2 bg-success border-0 rounded-circle d-flex align-items-center justify-content-center"
                style={{ cursor: "pointer" }}
                onClick={handleEditProfile}
              >
                <FaEdit color="white" size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="text-white text-center text-sm-start">
              <h1 className="fw-bold mb-1">
                {userProfile?.user?.name || "Optimal Donor Member"}
              </h1>
              <div className="d-flex align-items-center justify-content-center justify-content-sm-start">
                <FaLocationDot className="me-1" aria-hidden="true" />
                {userProfile?.location || "Location not specified"}
              </div>
              <p className="mt-2 mb-0 text-light">
                {userProfile?.bio || "No bio provided yet."}
              </p>
            </div>
          </div>
        </Container>
      </div>

      {/* Main Content */}
      <Container className="py-5">
        <Row>
          {/* Left Column - User Info */}
          <Col lg={4}>
            <Card className="shadow-sm mb-4">
              <Card.Header className="bg-white border-bottom-0 pt-4">
                <h4 className="fw-bold text-center">Profile Information</h4>
              </Card.Header>
              <Card.Body>
                <div className="d-flex align-items-center mb-3">
                  <FaUser className="text-success me-3" size={18} aria-hidden="true" />
                  <div>
                    <small className="text-muted">Full Name</small>
                    <p className="mb-0 fw-bold">{userProfile?.user?.name || "—"}</p>
                  </div>
                </div>

                <div className="d-flex align-items-center mb-3">
                  <FaLocationDot className="me-3 text-success" aria-hidden="true" />
                  <div>
                    <small className="text-muted">Location</small>
                    <p className="mb-0">{userProfile?.location || "Not specified"}</p>
                  </div>
                </div>

                <div className="d-flex align-items-center mb-3">
                  <FaCalendarAlt className="text-success me-3" size={18} aria-hidden="true" />
                  <div>
                    <small className="text-muted">Email</small>
                    <p className="mb-0">{userProfile?.user?.email || "—"}</p>
                  </div>
                </div>

                <div className="d-flex align-items-center mb-3">
                  <FaGift className="text-success me-3" size={18} aria-hidden="true" />
                  <div>
                    <small className="text-muted">Date of Birth</small>
                    <p className="mb-0">
                      {userProfile?.date_of_birth
                        ? new Date(userProfile.date_of_birth).toLocaleDateString()
                        : "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="d-flex align-items-center">
                  <FaDollarSign className="text-success me-3" size={18} aria-hidden="true" />
                  <div>
                    <small className="text-muted">Total Donations</small>
                    <p className="mb-0 fw-bold">
                      ${Number(userProfile?.total_donations || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              </Card.Body>
              <Card.Footer className="bg-white border-top-0 pb-4">
                <div className="d-grid gap-2">
                  <Button
                    variant="outline-success"
                    className="d-flex align-items-center justify-content-center"
                    onClick={handleEditProfile}
                  >
                    <FaEdit className="me-2" aria-hidden="true" /> Edit Profile
                  </Button>
                  <Button
                    variant="outline-danger"
                    className="d-flex align-items-center justify-content-center"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <FaTrash className="me-2" aria-hidden="true" /> Delete Account
                  </Button>
                  <Button
                    variant="danger"
                    className="d-flex align-items-center justify-content-center"
                    onClick={handleLogout}
                  >
                    <FaSignOutAlt className="me-2" aria-hidden="true" /> Logout
                  </Button>
                </div>
              </Card.Footer>
            </Card>
          </Col>

          {/* Right Column - Campaigns & Donation History */}
          <Col lg={8}>
            <Card className="shadow-sm">
              <Card.Body style={{ minHeight: "400px" }}>
                <Tabs defaultActiveKey="campaigns" id="profile-activity-tabs" className="mb-4">
                  <Tab
                    eventKey="campaigns"
                    title={`My Campaigns (${userProfile?.created_campaigns?.length || 0})`}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <h5 className="mb-0">Campaigns Created</h5>
                      <Button variant="success" size="sm" onClick={() => navigate("/campaigns/create")}>
                        + New Campaign
                      </Button>
                    </div>

                    {userProfile?.created_campaigns?.length > 0 ? (
                      <div className="row row-cols-1 row-cols-md-2 g-4">
                        {userProfile.created_campaigns.map((campaign) => (
                          <div key={campaign.id} className="col">
                            <Card className="h-100">
                              <div className="position-relative">
                                <Card.Img
                                  variant="top"
                                  src={getCampaignImage(campaign)}
                                  alt={campaign.title}
                                  style={{ height: "150px", objectFit: "cover" }}
                                />
                                <Badge
                                  bg={
                                    campaign.status === "active"
                                      ? "success"
                                      : campaign.status === "completed"
                                      ? "primary"
                                      : "secondary"
                                  }
                                  className="position-absolute top-0 end-0 m-2"
                                >
                                  {campaign.status || "active"}
                                </Badge>
                              </div>

                              <Card.Body>
                                <Card.Title>{campaign.title}</Card.Title>
                                <Card.Text className="text-muted small">
                                  {(campaign.description || "No description provided").substring(0, 80)}
                                  {(campaign.description || "").length > 80 ? "..." : ""}
                                </Card.Text>

                                <div className="mb-2">
                                  <ProgressBar
                                    currentAmount={campaign.raised_amount}
                                    totalAmount={campaign.goal_amount}
                                  />
                                </div>

                                <div className="d-flex justify-content-between small text-muted">
                                  <span>
                                    ${Number(campaign.raised_amount || 0).toLocaleString()} raised
                                  </span>
                                  <span>
                                    Goal: ${Number(campaign.goal_amount || 0).toLocaleString()}
                                  </span>
                                </div>
                              </Card.Body>

                              <Card.Footer className="bg-white border-top-0 d-flex gap-2">
                                <Link
                                  to={`/campaigns/${campaign.id}`}
                                  className="btn btn-outline-success btn-sm flex-grow-1"
                                >
                                  View
                                </Link>
                                <Link
                                  to={`/campaigns/${campaign.id}/edit`}
                                  className="btn btn-outline-secondary btn-sm flex-grow-1"
                                >
                                  Edit
                                </Link>
                              </Card.Footer>
                            </Card>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-5">
                        <img
                          src={FALLBACK_AVATAR_IMAGE}
                          alt="No campaigns"
                          style={{ width: "96px", opacity: 0.6 }}
                          className="rounded-circle mb-3"
                        />
                        <h5 className="text-muted">No campaigns created yet</h5>
                        <p className="text-muted">
                          Start making a difference by creating your first campaign.
                        </p>
                        <Button variant="success" onClick={() => navigate("/campaigns/create")}>
                          Create Campaign
                        </Button>
                      </div>
                    )}
                  </Tab>

                  <Tab
                    eventKey="donations"
                    title={`Donation History (${userDonations.length})`}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="mb-0">Your Donations</h5>
                      <span className="badge bg-success fs-6">
                        Total: ${Number(userProfile?.total_donations || 0).toLocaleString()}
                      </span>
                    </div>

                    {donationsLoading && userDonations.length === 0 ? (
                      <div className="text-center py-4">
                        <div className="spinner-border text-success" role="status">
                          <span className="visually-hidden">Loading donations...</span>
                        </div>
                      </div>
                    ) : userDonations.length > 0 ? (
                      <div className="table-responsive">
                        <Table hover className="align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Campaign</th>
                              <th>Amount</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {userDonations.map((donation) => (
                              <tr key={donation.id}>
                                <td>
                                  {donation.campaign_id ? (
                                    <Link
                                      to={`/campaigns/${donation.campaign_id}`}
                                      className="text-success fw-semibold text-decoration-none"
                                    >
                                      {donation.campaign}
                                    </Link>
                                  ) : (
                                    donation.campaign
                                  )}
                                </td>
                                <td className="fw-bold text-success">
                                  ${Number(donation.amount).toLocaleString()}
                                </td>
                                <td className="text-muted small">
                                  {donation.created_at
                                    ? new Date(donation.created_at).toLocaleDateString()
                                    : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    ) : (
                      <div className="text-center py-5">
                        <h5 className="text-muted">No donations yet</h5>
                        <p className="text-muted">
                          Explore active fundraisers and support a cause you care about.
                        </p>
                        <Link to="/campaigns" className="btn btn-success">
                          Browse Campaigns
                        </Link>
                      </div>
                    )}
                  </Tab>
                </Tabs>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Edit Profile Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-bottom-0 pb-0">
          <Modal.Title className="text-success">Edit Your Profile</Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-0">
          <p className="text-muted mb-3">
            Update your information to help others know you better.
          </p>
          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}
          <Form>
            <Row>
              <Col md={4} className="mb-4 d-flex flex-column align-items-center">
                <div
                  className="position-relative mb-3"
                  style={{
                    width: "140px",
                    height: "140px",
                    borderRadius: "50%",
                    overflow: "hidden",
                    border: "5px solid #f8f9fa",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
                  }}
                >
                  <img
                    src={previewUrl || avatarSrc}
                    alt="Profile Preview"
                    className="w-100 h-100 object-fit-cover bg-white"
                  />
                </div>
                <Form.Group>
                  <Form.Label className="btn btn-sm btn-outline-success">
                    <FaEdit className="me-2" aria-hidden="true" /> Change Picture
                    <Form.Control
                      type="file"
                      accept="image/*"
                      onChange={handlePictureChange}
                      className="d-none"
                    />
                  </Form.Label>
                </Form.Group>
              </Col>

              <Col md={8}>
                <Row>
                  <Col md={12} className="mb-3">
                    <Form.Group controlId="profileName">
                      <Form.Label>Full Name</Form.Label>
                      <Form.Control
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Your full name"
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6} className="mb-3">
                    <Form.Group controlId="profileLocation">
                      <Form.Label>Location</Form.Label>
                      <Form.Control
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="City, Country"
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6} className="mb-3">
                    <Form.Group controlId="profileDob">
                      <Form.Label>Date of Birth</Form.Label>
                      <Form.Control
                        type="date"
                        value={formData.date_of_birth}
                        onChange={(e) =>
                          setFormData({ ...formData, date_of_birth: e.target.value })
                        }
                      />
                    </Form.Group>
                  </Col>

                  <Col md={12}>
                    <Form.Group controlId="profileBio">
                      <Form.Label>Bio</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        placeholder="Tell others about yourself..."
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-top-0">
          <Button
            variant="outline-secondary"
            onClick={() => setShowEditModal(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button variant="success" onClick={handleSaveProfile} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteConfirm} onHide={() => setShowDeleteConfirm(false)} centered size="sm">
        <Modal.Header closeButton className="border-bottom-0">
          <Modal.Title className="text-danger">Delete Account</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="text-center mb-3">
            <div className="rounded-circle bg-danger bg-opacity-10 d-inline-flex p-4 mb-3">
              <FaTrash className="text-danger" size={32} aria-hidden="true" />
            </div>
            <h5>Are you sure?</h5>
            <p className="text-muted mb-0">
              This will permanently delete your account and all associated data. This action cannot
              be undone.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer className="border-top-0 justify-content-center">
          <Button variant="outline-secondary" onClick={() => setShowDeleteConfirm(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount}>
            Delete Account
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
