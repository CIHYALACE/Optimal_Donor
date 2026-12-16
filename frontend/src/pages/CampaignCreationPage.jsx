import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  createCampaign,
  updateCampaign,
  fetchCampaignById,
  uploadCampaignImage,
  deleteCampaignImage,
  clearCampaignError,
} from "../store/slices/campaignsSlice";
import { fetchCategories } from "../store/slices/categoriesSlice";
import { fetchTags, createTag } from "../store/slices/tagsSlice";
import ProgressBar from "../components/ui/ProgressBar";
import { formatApiError } from "../utils/formatError";
import { FALLBACK_CAMPAIGN_IMAGE, getCampaignImage, getMediaUrl } from "../utils/media";
import { useFeedback } from "../components/ui/FeedbackProvider";

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const QUICK_GOALS = [500, 1000, 5000, 10000];

export default function CampaignCreationPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const fileInputRef = useRef(null);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { toast, confirm } = useFeedback();

  const { currentCampaign, loading, error } = useSelector((state) => state.campaigns);
  const { user } = useSelector((state) => state.auth);
  const { categories, loading: categoriesLoading } = useSelector((state) => state.categories);
  const { tags } = useSelector((state) => state.tags);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    goal_amount: "",
    end_date: "",
    tag_ids: [],
    images: [],
  });
  const [imagePreviews, setImagePreviews] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchTags());
    if (isEditMode) {
      dispatch(fetchCampaignById(id));
    }
    return () => {
      dispatch(clearCampaignError());
    };
  }, [dispatch, id, isEditMode]);

  useEffect(() => {
    if (isEditMode && currentCampaign && String(currentCampaign.id) === String(id)) {
      if (user && currentCampaign.owner_id && user.id !== currentCampaign.owner_id) {
        toast.error("Unauthorized", "You can only edit your own campaigns.");
        navigate(`/campaigns/${id}`);
        return;
      }
      setFormData((prev) => ({
        ...prev,
        title: currentCampaign.title || "",
        description: currentCampaign.description || "",
        category: currentCampaign.category?.id ? String(currentCampaign.category.id) : "",
        goal_amount: currentCampaign.goal_amount || "",
        end_date: currentCampaign.end_date
          ? new Date(currentCampaign.end_date).toISOString().split("T")[0]
          : "",
        tag_ids: (currentCampaign.tags || []).map((t) => t.id),
      }));
    }
  }, [isEditMode, currentCampaign, id, user, navigate, toast]);

  useEffect(() => {
    const urls = formData.images.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [formData.images]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleTagToggle = (tagId) => {
    setFormData((prev) => {
      const exists = prev.tag_ids.includes(tagId);
      return {
        ...prev,
        tag_ids: exists
          ? prev.tag_ids.filter((idItem) => idItem !== tagId)
          : [...prev.tag_ids, tagId],
      };
    });
  };

  const handleAddTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    try {
      const created = await dispatch(createTag({ name: trimmed })).unwrap();
      setFormData((prev) => ({
        ...prev,
        tag_ids: prev.tag_ids.includes(created.id) ? prev.tag_ids : [...prev.tag_ids, created.id],
      }));
      setNewTagName("");
    } catch (err) {
      toast.error("Tag Error", formatApiError(err, "Could not create tag."));
    }
  };

  const appendImages = (incomingFiles) => {
    const files = Array.from(incomingFiles || []);
    if (files.length === 0) return;
    const invalidFile = files.find(
      (f) => !f.type.startsWith("image/") || f.size > MAX_IMAGE_SIZE_BYTES
    );
    if (invalidFile) {
      setFormErrors((prev) => ({
        ...prev,
        images: "All files must be images smaller than 5 MB.",
      }));
      return;
    }
    setFormErrors((prev) => ({ ...prev, images: "" }));
    setFormData((prev) => ({ ...prev, images: [...prev.images, ...files] }));
  };

  const handleRemoveImage = (idxToRemove) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== idxToRemove),
    }));
  };

  const handleDeleteExistingImage = async (imageId) => {
    const ok = await confirm({
      title: "Remove campaign photo?",
      message: "This image will be permanently deleted from your campaign.",
      confirmText: "Remove",
      cancelText: "Keep",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await dispatch(deleteCampaignImage({ campaignId: id, imageId })).unwrap();
      toast.success("Photo removed");
    } catch (err) {
      toast.error("Delete failed", formatApiError(err, "Could not delete image."));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = "Title is required";
    if (!formData.description.trim()) errors.description = "Description is required";
    if (!formData.category) errors.category = "Category is required";
    if (!formData.goal_amount || Number(formData.goal_amount) <= 0) {
      errors.goal_amount = "Valid goal amount is required";
    }
    if (!formData.end_date) {
      errors.end_date = "End date is required";
    } else if (!isEditMode && new Date(`${formData.end_date}T23:59:59`) <= new Date()) {
      errors.end_date = "End date must be in the future";
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category_id: Number(formData.category),
      goal_amount: formData.goal_amount,
      end_date: `${formData.end_date}T23:59:59Z`,
      tag_ids: formData.tag_ids,
    };

    setSubmitting(true);
    try {
      let savedCampaign;
      if (isEditMode) {
        savedCampaign = await dispatch(
          updateCampaign({ campaignId: id, campaignData: payload })
        ).unwrap();
      } else {
        savedCampaign = await dispatch(createCampaign(payload)).unwrap();
      }

      if (formData.images.length > 0 && savedCampaign?.id) {
        for (const imageFile of formData.images) {
          await dispatch(
            uploadCampaignImage({ campaignId: savedCampaign.id, imageData: imageFile })
          ).unwrap();
        }
      }

      toast.success(
        isEditMode ? "Campaign updated" : "Campaign launched!",
        isEditMode
          ? "Your changes have been saved."
          : "Your fundraiser is now live and ready for donations."
      );
      navigate(`/campaigns/${savedCampaign.id}`);
    } catch (err) {
      setFormErrors({ submit: formatApiError(err, "Failed to save campaign.") });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryName =
    categories.find((c) => String(c.id) === String(formData.category))?.name || "Category";
  const previewCover =
    imagePreviews[0] ||
    (isEditMode && currentCampaign ? getCampaignImage(currentCampaign) : FALLBACK_CAMPAIGN_IMAGE);

  return (
    <div className="container py-5">
      <div className="mb-4">
        <Link
          to={isEditMode ? `/campaigns/${id}` : "/campaigns"}
          className="btn btn-outline-secondary btn-sm px-3"
        >
          <i className="fa-solid fa-arrow-left me-2" aria-hidden="true"></i>
          {isEditMode ? "Back to Campaign" : "Back to Campaigns"}
        </Link>
      </div>

      <div className="row g-4 align-items-start">
        {/* Left Form Column */}
        <div className="col-12 col-lg-7">
          <div className="od-card p-4 p-md-5">
            <div className="mb-4">
              <span className="od-section-kicker d-block mb-1">
                {isEditMode ? "Campaign Studio" : "Launch Fundraiser"}
              </span>
              <h1 className="h2 fw-bold mb-1">
                {isEditMode ? "Edit Your Campaign" : "Create a New Campaign"}
              </h1>
              <p className="text-muted small mb-0">
                Craft a compelling title, transparent goal, and photos to inspire donors.
              </p>
            </div>

            {(formErrors.submit || error) && (
              <div className="alert alert-danger rounded-3 small" role="alert">
                {formErrors.submit || formatApiError(error, "Something went wrong.")}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Basics */}
              <div className="mb-3">
                <label htmlFor="campaignTitle" className="form-label">
                  Campaign Title
                </label>
                <div className="od-field-wrap">
                  <i className="fa-solid fa-heading od-field-icon" aria-hidden="true"></i>
                  <input
                    id="campaignTitle"
                    type="text"
                    placeholder="e.g., Clean Water Well for Rural Village"
                    className={`form-control ${formErrors.title ? "is-invalid" : ""}`}
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                  />
                </div>
                {formErrors.title && <div className="text-danger small mt-1">{formErrors.title}</div>}
              </div>

              <div className="mb-3">
                <label htmlFor="campaignCategory" className="form-label">
                  Category
                </label>
                <div className="od-field-wrap">
                  <i className="fa-solid fa-folder-open od-field-icon" aria-hidden="true"></i>
                  <select
                    id="campaignCategory"
                    className={`form-select ${formErrors.category ? "is-invalid" : ""}`}
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    disabled={categoriesLoading}
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                {formErrors.category && (
                  <div className="text-danger small mt-1">{formErrors.category}</div>
                )}
              </div>

              {/* Goal & Timeline */}
              <div className="row g-3 mb-2">
                <div className="col-md-6">
                  <label htmlFor="campaignGoal" className="form-label">
                    Goal Amount ($)
                  </label>
                  <div className="od-field-wrap">
                    <i className="fa-solid fa-dollar-sign od-field-icon" aria-hidden="true"></i>
                    <input
                      id="campaignGoal"
                      type="number"
                      step="0.01"
                      placeholder="5000"
                      className={`form-control ${formErrors.goal_amount ? "is-invalid" : ""}`}
                      name="goal_amount"
                      value={formData.goal_amount}
                      onChange={handleChange}
                      min="1"
                    />
                  </div>
                  {formErrors.goal_amount && (
                    <div className="text-danger small mt-1">{formErrors.goal_amount}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label htmlFor="campaignEndDate" className="form-label">
                    End Date
                  </label>
                  <div className="od-field-wrap">
                    <i className="fa-regular fa-calendar od-field-icon" aria-hidden="true"></i>
                    <input
                      id="campaignEndDate"
                      type="date"
                      className={`form-control ${formErrors.end_date ? "is-invalid" : ""}`}
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleChange}
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                  {formErrors.end_date && (
                    <div className="text-danger small mt-1">{formErrors.end_date}</div>
                  )}
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 mb-4">
                {QUICK_GOALS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, goal_amount: String(amt) }))}
                    className={`category-chip py-1 px-3 ${
                      Number(formData.goal_amount) === amt ? "active" : ""
                    }`}
                    style={{ fontSize: "0.78rem" }}
                  >
                    ${amt.toLocaleString()}
                  </button>
                ))}
              </div>

              {/* Description */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center">
                  <label htmlFor="campaignDescription" className="form-label">
                    Campaign Story &amp; Details
                  </label>
                  <small className="text-muted">{formData.description.length} chars</small>
                </div>
                <textarea
                  id="campaignDescription"
                  className={`form-control ${formErrors.description ? "is-invalid" : ""}`}
                  name="description"
                  placeholder="Share who this fundraiser helps, how donations will be used, and why it matters..."
                  value={formData.description}
                  onChange={handleChange}
                  rows="5"
                ></textarea>
                {formErrors.description && (
                  <div className="text-danger small mt-1">{formErrors.description}</div>
                )}
              </div>

              {/* Tags */}
              <div className="mb-4 p-3 rounded-4" style={{ background: "var(--bg-page)" }}>
                <label className="form-label d-block mb-2">Tags</label>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {tags.map((tag) => {
                    const selected = formData.tag_ids.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleTagToggle(tag.id)}
                        className={`category-chip py-1 px-3 ${selected ? "active" : ""}`}
                        style={{ fontSize: "0.8rem" }}
                      >
                        #{tag.name}
                      </button>
                    );
                  })}
                </div>
                <div className="d-flex gap-2" style={{ maxWidth: "320px" }}>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Add custom tag..."
                    aria-label="New tag name"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm px-3 flex-shrink-0"
                    onClick={handleAddTag}
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* Existing Photos Management (Edit Mode) */}
              {isEditMode && currentCampaign?.images?.length > 0 && (
                <div className="mb-4">
                  <span className="form-label d-block mb-2">
                    Current Photos ({currentCampaign.images.length})
                  </span>
                  <div className="d-flex flex-wrap gap-2">
                    {currentCampaign.images.map((img, idx) => (
                      <div
                        key={img.id}
                        className="position-relative rounded-3 overflow-hidden border"
                        style={{ width: "96px", height: "72px" }}
                      >
                        <img
                          src={getMediaUrl(img.image)}
                          alt={`Campaign photo ${idx + 1}`}
                          className="w-100 h-100 object-fit-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Delete existing photo ${idx + 1}`}
                          onClick={() => handleDeleteExistingImage(img.id)}
                          className="position-absolute top-0 end-0 m-1 border-0 rounded-circle d-flex align-items-center justify-content-center"
                          style={{
                            width: "24px",
                            height: "24px",
                            background: "rgba(220,38,38,0.9)",
                            color: "#fff",
                            fontSize: "0.7rem",
                          }}
                        >
                          <i className="fa-solid fa-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Multi-Image Dropzone */}
              <div className="mb-4">
                <span className="form-label d-block">
                  {isEditMode ? "Add More Photos" : "Campaign Photos"}
                </span>
                <label
                  htmlFor="campaignImages"
                  className={`od-dropzone d-block mb-0 ${dragging ? "dragging" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    appendImages(e.dataTransfer.files);
                  }}
                >
                  <div
                    className="rounded-circle d-inline-flex align-items-center justify-content-center mb-2"
                    style={{ width: "48px", height: "48px", background: "var(--brand-50)", color: "var(--brand-600)" }}
                  >
                    <i className="fa-solid fa-cloud-arrow-up fs-5" aria-hidden="true"></i>
                  </div>
                  <div className="fw-semibold small mb-1">
                    Drag &amp; drop photos here, or{" "}
                    <span style={{ color: "var(--brand-600)" }}>browse files</span>
                  </div>
                  <div className="text-muted mb-2" style={{ fontSize: "0.78rem" }}>
                    PNG, JPG, WebP — up to 5 MB each
                  </div>
                  <span className="btn btn-outline-success btn-sm px-3">
                    <i className="fa-regular fa-image me-1" aria-hidden="true"></i>
                    Choose Photos
                  </span>
                </label>
                <input
                  ref={fileInputRef}
                  id="campaignImages"
                  type="file"
                  className="visually-hidden"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    appendImages(e.target.files);
                    e.target.value = "";
                  }}
                />
                {formErrors.images && (
                  <div className="text-danger small mt-1">{formErrors.images}</div>
                )}

                {imagePreviews.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-3">
                    {imagePreviews.map((url, idx) => (
                      <div
                        key={url}
                        className="position-relative rounded-3 overflow-hidden border"
                        style={{ width: "86px", height: "68px" }}
                      >
                        <img
                          src={url}
                          alt={`Selected upload ${idx + 1}`}
                          className="w-100 h-100 object-fit-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove photo ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveImage(idx);
                          }}
                          className="position-absolute top-0 end-0 m-1 border-0 rounded-circle d-flex align-items-center justify-content-center"
                          style={{
                            width: "22px",
                            height: "22px",
                            background: "rgba(15,23,42,0.75)",
                            color: "#fff",
                            fontSize: "0.7rem",
                          }}
                        >
                          <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="d-grid">
                <button
                  type="submit"
                  className="btn btn-success btn-lg py-3"
                  disabled={loading || submitting}
                >
                  {loading || submitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      {isEditMode ? "Saving Changes..." : "Publishing Campaign..."}
                    </>
                  ) : isEditMode ? (
                    "Save Changes"
                  ) : (
                    <>
                      <i className="fa-solid fa-rocket me-2" aria-hidden="true"></i>
                      Launch Campaign
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Live Preview Column */}
        <div className="col-12 col-lg-5">
          <div className="od-sticky-sidebar">
            <div className="mb-2 d-flex align-items-center justify-content-between">
              <span className="od-section-kicker">Live Card Preview</span>
              <span className="small text-muted">How donors see your campaign</span>
            </div>

            <div className="od-card card overflow-hidden">
              <div className="od-card-img-wrap" style={{ height: "220px" }}>
                <img
                  src={previewCover}
                  alt="Campaign preview"
                  className="w-100 h-100 object-fit-cover"
                />
                <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between">
                  <span className="od-glass-pill-light text-capitalize">
                    {selectedCategoryName}
                  </span>
                  <span className="od-glass-pill">active</span>
                </div>
              </div>

              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-2 line-clamp-2">
                  {formData.title.trim() || "Your Campaign Title"}
                </h2>
                <p className="small text-muted line-clamp-3 mb-3">
                  {formData.description.trim() ||
                    "Your campaign story will appear here so supporters immediately understand your impact."}
                </p>

                <div className="d-flex justify-content-between small mb-1">
                  <span className="fw-bold" style={{ color: "var(--brand-700)" }}>
                    ${isEditMode ? Number(currentCampaign?.raised_amount || 0).toLocaleString() : "0"}{" "}
                    <span className="fw-normal text-muted">raised</span>
                  </span>
                  <span className="text-muted fw-semibold">
                    Goal: ${Number(formData.goal_amount || 0).toLocaleString()}
                  </span>
                </div>

                <ProgressBar
                  currentAmount={isEditMode ? currentCampaign?.raised_amount || 0 : 0}
                  totalAmount={Number(formData.goal_amount || 100)}
                />

                <div className="d-grid mt-3">
                  <span className="btn btn-success btn-sm py-2 disabled">
                    <i className="fa-solid fa-hand-holding-heart me-2" aria-hidden="true"></i>
                    Donate Now
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
