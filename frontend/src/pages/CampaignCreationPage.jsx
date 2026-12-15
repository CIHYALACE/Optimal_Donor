import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  createCampaign,
  updateCampaign,
  fetchCampaignById,
  uploadCampaignImage,
  clearCampaignError,
} from "../store/slices/campaignsSlice";
import { fetchCategories } from "../store/slices/categoriesSlice";
import { fetchTags, createTag } from "../store/slices/tagsSlice";
import { formatApiError } from "../utils/formatError";
import Swal from "sweetalert2";

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export default function CampaignCreationPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const navigate = useNavigate();
  const dispatch = useDispatch();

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
        Swal.fire("Unauthorized", "You can only edit your own campaigns.", "error");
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
  }, [isEditMode, currentCampaign, id, user, navigate]);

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
      Swal.fire("Tag Error", formatApiError(err, "Could not create tag."), "error");
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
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
    setFormData((prev) => ({ ...prev, images: files }));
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

      Swal.fire(
        isEditMode ? "Campaign Updated" : "Campaign Created",
        isEditMode
          ? "Your changes have been saved."
          : "Your campaign is live and ready for donations!",
        "success"
      );
      navigate(`/campaigns/${savedCampaign.id}`);
    } catch (err) {
      setFormErrors({ submit: formatApiError(err, "Failed to save campaign.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-8">
          <div className="mb-3">
            <Link
              to={isEditMode ? `/campaigns/${id}` : "/campaigns"}
              className="btn btn-outline-success btn-sm"
            >
              <i className="fa-solid fa-arrow-left me-2" aria-hidden="true"></i>
              {isEditMode ? "Back to Campaign" : "Back to Campaigns"}
            </Link>
          </div>

          <div className="card border-0 shadow-sm border-top border-success border-2">
            <div className="card-body p-4">
              <h2 className="text-center perfect-font mb-4">
                {isEditMode ? "Edit Campaign" : "Create Your Campaign"}
              </h2>

              {(formErrors.submit || error) && (
                <div className="alert alert-danger" role="alert">
                  {formErrors.submit || formatApiError(error, "Something went wrong.")}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="campaignTitle" className="form-label">
                    Campaign Title
                  </label>
                  <input
                    id="campaignTitle"
                    type="text"
                    className={`form-control ${formErrors.title ? "is-invalid" : ""}`}
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                  />
                  {formErrors.title && <div className="invalid-feedback">{formErrors.title}</div>}
                </div>

                <div className="mb-3">
                  <label htmlFor="campaignCategory" className="form-label">
                    Category
                  </label>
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
                  {formErrors.category && (
                    <div className="invalid-feedback">{formErrors.category}</div>
                  )}
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label htmlFor="campaignGoal" className="form-label">
                      Goal Amount ($)
                    </label>
                    <input
                      id="campaignGoal"
                      type="number"
                      step="0.01"
                      className={`form-control ${formErrors.goal_amount ? "is-invalid" : ""}`}
                      name="goal_amount"
                      value={formData.goal_amount}
                      onChange={handleChange}
                      min="1"
                    />
                    {formErrors.goal_amount && (
                      <div className="invalid-feedback">{formErrors.goal_amount}</div>
                    )}
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="campaignEndDate" className="form-label">
                      End Date
                    </label>
                    <input
                      id="campaignEndDate"
                      type="date"
                      className={`form-control ${formErrors.end_date ? "is-invalid" : ""}`}
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleChange}
                      min={new Date().toISOString().split("T")[0]}
                    />
                    {formErrors.end_date && (
                      <div className="invalid-feedback">{formErrors.end_date}</div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="campaignDescription" className="form-label">
                    Campaign Description
                  </label>
                  <textarea
                    id="campaignDescription"
                    className={`form-control ${formErrors.description ? "is-invalid" : ""}`}
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="5"
                  ></textarea>
                  {formErrors.description && (
                    <div className="invalid-feedback">{formErrors.description}</div>
                  )}
                </div>

                {/* Tags Selection */}
                <div className="mb-3">
                  <label className="form-label d-block">Tags</label>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    {tags.map((tag) => {
                      const selected = formData.tag_ids.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => handleTagToggle(tag.id)}
                          className={`btn btn-sm ${
                            selected ? "btn-success" : "btn-outline-secondary"
                          }`}
                        >
                          #{tag.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="input-group input-group-sm" style={{ maxWidth: "320px" }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add new tag..."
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
                      className="btn btn-outline-success"
                      onClick={handleAddTag}
                    >
                      + Add Tag
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <label htmlFor="campaignImages" className="form-label">
                    {isEditMode ? "Add More Campaign Images" : "Campaign Images"}
                  </label>
                  <input
                    id="campaignImages"
                    type="file"
                    className={`form-control ${formErrors.images ? "is-invalid" : ""}`}
                    multiple
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  {formErrors.images && (
                    <div className="invalid-feedback">{formErrors.images}</div>
                  )}
                  <small className="text-muted">
                    Select one or more images (up to 5 MB each).
                  </small>
                </div>

                <div className="d-grid">
                  <button
                    type="submit"
                    className="btn btn-success btn-lg"
                    disabled={loading || submitting}
                  >
                    {loading || submitting ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        {isEditMode ? "Saving Changes..." : "Creating Campaign..."}
                      </>
                    ) : isEditMode ? (
                      "Save Changes"
                    ) : (
                      "Create Campaign"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
