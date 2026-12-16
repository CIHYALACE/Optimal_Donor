import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate } from "react-router-dom";
import apiClient from "../api/client";
import { ENDPOINTS } from "../api/constants";
import { fetchCampaigns, toggleCampaignFeatured } from "../store/slices/campaignsSlice";
import { fetchCategories, createCategory, deleteCategory } from "../store/slices/categoriesSlice";
import { fetchTags, createTag } from "../store/slices/tagsSlice";
import { useFeedback } from "../components/ui/FeedbackProvider";
import { formatApiError } from "../utils/formatError";

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const { toast, confirm } = useFeedback();

  const { user, loading: authLoading } = useSelector((state) => state.auth);
  const { campaigns } = useSelector((state) => state.campaigns);
  const { categories } = useSelector((state) => state.categories);
  const { tags } = useSelector((state) => state.tags);

  const [activeTab, setActiveTab] = useState("reports");
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportFilter, setReportFilter] = useState("open");

  const [newCategory, setNewCategory] = useState("");
  const [newTag, setNewTag] = useState("");

  const loadReports = async () => {
    setReportsLoading(true);
    try {
      const { data } = await apiClient.get(`${ENDPOINTS.REPORTS}/`);
      setReports(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      toast.error("Load failed", formatApiError(err, "Could not load reports."));
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.is_staff) return;
    loadReports();
    dispatch(fetchCampaigns({ page_size: 50 }));
    dispatch(fetchCategories());
    dispatch(fetchTags());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, user?.is_staff]);

  if (!authLoading && user && !user.is_staff) {
    return <Navigate to="/" replace />;
  }

  const handleToggleResolve = async (report) => {
    try {
      const { data } = await apiClient.patch(`${ENDPOINTS.REPORTS}/${report.id}/resolve/`, {
        is_resolved: !report.is_resolved,
      });
      setReports((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      toast.success(data.is_resolved ? "Report marked resolved" : "Report reopened");
    } catch (err) {
      toast.error("Action failed", formatApiError(err, "Could not update report."));
    }
  };

  const handleDeleteReport = async (reportId) => {
    const ok = await confirm({
      title: "Delete report?",
      message: "This will permanently remove this report record.",
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await apiClient.delete(`${ENDPOINTS.REPORTS}/${reportId}/`);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      toast.info("Report deleted");
    } catch (err) {
      toast.error("Delete failed", formatApiError(err, "Could not delete report."));
    }
  };

  const handleToggleFeatured = async (campaign) => {
    try {
      const updated = await dispatch(toggleCampaignFeatured(campaign.id)).unwrap();
      toast.success(
        updated.is_featured ? "Campaign featured" : "Removed from featured",
        updated.title
      );
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not update featured status."));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await dispatch(createCategory({ name: newCategory.trim() })).unwrap();
      setNewCategory("");
      toast.success("Category created");
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not create category."));
    }
  };

  const handleDeleteCategory = async (catId) => {
    const ok = await confirm({
      title: "Delete category?",
      message: "Campaigns in this category will remain published without a category.",
      confirmText: "Delete",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await dispatch(deleteCategory(catId)).unwrap();
      toast.info("Category deleted");
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not delete category."));
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    try {
      await dispatch(createTag({ name: newTag.trim() })).unwrap();
      setNewTag("");
      toast.success("Tag created");
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not create tag."));
    }
  };

  const handleDeleteTag = async (tagId) => {
    try {
      await apiClient.delete(`${ENDPOINTS.TAGS}/${tagId}/`);
      dispatch(fetchTags());
      toast.info("Tag deleted");
    } catch (err) {
      toast.error("Error", formatApiError(err, "Could not delete tag."));
    }
  };

  const openReportsCount = reports.filter((r) => !r.is_resolved).length;
  const filteredReports = reports.filter((r) =>
    reportFilter === "open" ? !r.is_resolved : reportFilter === "resolved" ? r.is_resolved : true
  );

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <span className="od-section-kicker d-block mb-1">Staff Console</span>
          <h1 className="h2 fw-bold mb-1">Moderation &amp; Platform Management</h1>
          <p className="text-muted small mb-0">
            Review reports, spotlight featured fundraisers, and manage platform taxonomy.
          </p>
        </div>
        <Link to="/campaigns" className="btn btn-outline-secondary btn-sm px-3">
          Back to Explore
        </Link>
      </div>

      {/* Segmented Tabs */}
      <div className="mb-4">
        <div className="od-segmented" role="tablist">
          <button
            type="button"
            className={`od-segmented-btn ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => setActiveTab("reports")}
          >
            <i className="fa-solid fa-flag" aria-hidden="true"></i>
            <span>Reports</span>
            <span className="od-tab-count">{openReportsCount}</span>
          </button>

          <button
            type="button"
            className={`od-segmented-btn ${activeTab === "campaigns" ? "active" : ""}`}
            onClick={() => setActiveTab("campaigns")}
          >
            <i className="fa-solid fa-star" aria-hidden="true"></i>
            <span>Featured Spotlight</span>
            <span className="od-tab-count">{campaigns.length}</span>
          </button>

          <button
            type="button"
            className={`od-segmented-btn ${activeTab === "taxonomy" ? "active" : ""}`}
            onClick={() => setActiveTab("taxonomy")}
          >
            <i className="fa-solid fa-tags" aria-hidden="true"></i>
            <span>Categories &amp; Tags</span>
          </button>
        </div>
      </div>

      {/* Reports Tab */}
      {activeTab === "reports" && (
        <div className="od-card p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
            <h2 className="h5 fw-bold mb-0">User Reports</h2>
            <div className="d-flex gap-2">
              {["open", "resolved", "all"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setReportFilter(mode)}
                  className={`category-chip py-1 px-3 text-capitalize ${
                    reportFilter === mode ? "active" : ""
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {reportsLoading ? (
            <p className="text-muted small">Loading reports...</p>
          ) : filteredReports.length === 0 ? (
            <p className="text-muted text-center py-4 mb-0">No reports in this view.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {filteredReports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-3 rounded-4 border d-flex flex-column flex-md-row justify-content-between align-items-start gap-3"
                  style={{ borderColor: "var(--border-subtle)", background: "var(--bg-page)" }}
                >
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="badge bg-secondary text-capitalize">{rep.report_type}</span>
                      <span
                        className={`badge ${rep.is_resolved ? "bg-success" : "bg-warning text-dark"}`}
                      >
                        {rep.is_resolved ? "Resolved" : "Open"}
                      </span>
                      <small className="text-muted">
                        Reported by <strong>{rep.reporter}</strong>
                      </small>
                    </div>
                    {rep.project_title && (
                      <div className="small mb-1">
                        Campaign:{" "}
                        <Link to={`/campaigns/${rep.project}`} className="fw-semibold">
                          {rep.project_title}
                        </Link>
                      </div>
                    )}
                    {rep.comment_text && (
                      <div className="small text-muted mb-1">
                        Comment: &ldquo;{rep.comment_text}&rdquo;
                      </div>
                    )}
                    <p className="small mb-0">
                      <strong>Reason:</strong> {rep.reason}
                    </p>
                  </div>

                  <div className="d-flex gap-2 flex-shrink-0">
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        rep.is_resolved ? "btn-outline-secondary" : "btn-success"
                      }`}
                      onClick={() => handleToggleResolve(rep)}
                    >
                      {rep.is_resolved ? "Reopen" : "Mark Resolved"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDeleteReport(rep.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Featured Spotlight Tab */}
      {activeTab === "campaigns" && (
        <div className="od-card p-4">
          <h2 className="h5 fw-bold mb-3">Campaigns Spotlight</h2>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr className="small text-muted">
                  <th>Campaign</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th className="text-end">Featured</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/campaigns/${c.id}`} className="fw-semibold text-decoration-none">
                        {c.title}
                      </Link>
                    </td>
                    <td className="small text-muted">{c.owner}</td>
                    <td>
                      <span className="badge bg-secondary text-capitalize">{c.status}</span>
                    </td>
                    <td className="small">
                      ${Number(c.raised_amount).toLocaleString()} / $
                      {Number(c.goal_amount).toLocaleString()}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(c)}
                        className={`btn btn-sm ${
                          c.is_featured ? "btn-success" : "btn-outline-secondary"
                        }`}
                      >
                        <i
                          className={`fa-solid fa-star me-1 ${c.is_featured ? "text-warning" : ""}`}
                          aria-hidden="true"
                        ></i>
                        {c.is_featured ? "Featured" : "Feature"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Taxonomy Tab */}
      {activeTab === "taxonomy" && (
        <div className="row g-4">
          <div className="col-md-6">
            <div className="od-card p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Categories ({categories.length})</h2>
              <form onSubmit={handleAddCategory} className="d-flex gap-2 mb-3">
                <input
                  type="text"
                  className="form-control"
                  placeholder="New category name..."
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <button type="submit" className="btn btn-success px-3 flex-shrink-0">
                  Add
                </button>
              </form>
              <div className="d-flex flex-column gap-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="d-flex justify-content-between align-items-center px-3 py-2 rounded-3 border"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <span className="fw-medium text-capitalize">{cat.name}</span>
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-danger p-0"
                      aria-label={`Delete ${cat.name}`}
                      onClick={() => handleDeleteCategory(cat.id)}
                    >
                      <i className="fa-solid fa-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="od-card p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Tags ({tags.length})</h2>
              <form onSubmit={handleAddTag} className="d-flex gap-2 mb-3">
                <input
                  type="text"
                  className="form-control"
                  placeholder="New tag name..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                />
                <button type="submit" className="btn btn-success px-3 flex-shrink-0">
                  Add
                </button>
              </form>
              <div className="d-flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill small fw-semibold"
                    style={{ background: "var(--brand-50)", color: "var(--brand-700)" }}
                  >
                    #{tag.name}
                    <button
                      type="button"
                      className="border-0 bg-transparent p-0 text-danger"
                      aria-label={`Delete tag ${tag.name}`}
                      onClick={() => handleDeleteTag(tag.id)}
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
