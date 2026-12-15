import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams, Link } from "react-router-dom";
import CategoryNavigationCard from "../components/cards/CategoryNavigationCard";
import CampaignsSection from "../components/sections/CampaignsSection";
import { fetchCampaigns } from "../store/slices/campaignsSlice";
import { fetchCategories } from "../store/slices/categoriesSlice";
import { fetchTags } from "../store/slices/tagsSlice";
import { formatApiError } from "../utils/formatError";

const PAGE_SIZE = 12;

function getCategoryIcon(categoryName = "") {
  switch (categoryName.toLowerCase()) {
    case "education":
      return "fa-solid fa-graduation-cap";
    case "animals":
      return "fa-solid fa-paw";
    case "medical":
      return "fa-solid fa-heart-pulse";
    case "business":
      return "fa-solid fa-briefcase";
    case "emergency":
      return "fa-solid fa-kit-medical";
    default:
      return "fa-solid fa-hand-holding-heart";
  }
}

export default function CampaignsPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const { campaigns, pagination, loading, error } = useSelector((state) => state.campaigns);
  const { categories } = useSelector((state) => state.categories);
  const { tags } = useSelector((state) => state.tags);

  const search = searchParams.get("search") || "";
  const selectedCategory = searchParams.get("category") || "";
  const selectedTag = searchParams.get("tags") || "";
  const selectedStatus = searchParams.get("status") || "";
  const ordering = searchParams.get("ordering") || "-start_time";
  const page = Number(searchParams.get("page") || "1");

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchTags());
  }, [dispatch]);

  useEffect(() => {
    const params = { page, ordering };
    if (search) params.search = search;
    if (selectedCategory) params.category = selectedCategory;
    if (selectedTag) params.tags = selectedTag;
    if (selectedStatus) params.status = selectedStatus;
    dispatch(fetchCampaigns(params));
  }, [dispatch, search, selectedCategory, selectedTag, selectedStatus, ordering, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (!("page" in updates)) {
      next.delete("page");
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    search || selectedCategory || selectedTag || selectedStatus || ordering !== "-start_time"
  );
  const totalPages = Math.max(1, Math.ceil((pagination?.count || 0) / PAGE_SIZE));

  return (
    <div>
      {/* Modern Page Header */}
      <section className="od-page-header py-5">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <span className="od-section-kicker d-block mb-1">Explore Causes</span>
              <h1 className="display-5 fw-bold mb-2">Browse Fundraisers</h1>
              <p className="lead text-muted mb-0" style={{ maxWidth: "560px" }}>
                Discover verified community campaigns and support causes you care about.
              </p>
            </div>
            <Link to="/campaigns/create" className="btn btn-success btn-lg px-4">
              <i className="fa-solid fa-plus me-2" aria-hidden="true"></i>
              Start a Campaign
            </Link>
          </div>

          {/* Category Pill Strip */}
          {categories.length > 0 && (
            <div className="d-flex flex-wrap gap-2">
              <CategoryNavigationCard
                name="All Causes"
                icon="fa-solid fa-border-all"
                active={!selectedCategory}
                onClick={() => updateParams({ category: "" })}
              />
              {categories.map((category) => (
                <CategoryNavigationCard
                  key={category.id}
                  name={category.name}
                  icon={getCategoryIcon(category.name)}
                  active={String(category.id) === selectedCategory}
                  onClick={() => updateParams({ category: String(category.id) })}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container py-4">
        {/* Search, Filter & Sort Toolbar */}
        <div className="od-filter-bar p-3 p-md-4 mb-4">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-4">
              <form onSubmit={handleSearchSubmit}>
                <label htmlFor="campaignSearch" className="form-label">
                  Search
                </label>
                <div className="od-field-wrap has-right-btn">
                  <i className="fa-solid fa-magnifying-glass od-field-icon" aria-hidden="true"></i>
                  <input
                    id="campaignSearch"
                    type="text"
                    className="form-control"
                    placeholder="Title, description, or tag..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  {searchInput && (
                    <button
                      type="button"
                      className="od-field-right-btn"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearchInput("");
                        updateParams({ search: "" });
                      }}
                    >
                      <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="col-6 col-md-2">
              <label htmlFor="filterTag" className="form-label">
                Tag
              </label>
              <select
                id="filterTag"
                className="form-select"
                value={selectedTag}
                onChange={(e) => updateParams({ tags: e.target.value })}
              >
                <option value="">All Tags</option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    #{tag.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-2">
              <label htmlFor="filterStatus" className="form-label">
                Status
              </label>
              <select
                id="filterStatus"
                className="form-select"
                value={selectedStatus}
                onChange={(e) => updateParams({ status: e.target.value })}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="failed">Cancelled / Failed</option>
              </select>
            </div>

            <div className="col-8 col-md-3">
              <label htmlFor="sortCampaigns" className="form-label">
                Sort By
              </label>
              <select
                id="sortCampaigns"
                className="form-select"
                value={ordering}
                onChange={(e) => updateParams({ ordering: e.target.value })}
              >
                <option value="-start_time">Newest First</option>
                <option value="-raised_amount">Most Funded</option>
                <option value="-goal_amount">Highest Goal</option>
                <option value="end_date">Ending Soon</option>
              </select>
            </div>

            <div className="col-4 col-md-1 d-grid">
              <button
                type="button"
                className="btn btn-outline-secondary py-2"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                title="Reset filters"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Results summary */}
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="small text-muted fw-medium">
            Showing <strong className="text-dark">{campaigns.length}</strong> of{" "}
            <strong className="text-dark">{pagination?.count ?? campaigns.length}</strong> campaign
            {(pagination?.count ?? campaigns.length) === 1 ? "" : "s"}
            {search ? ` for "${search}"` : ""}
          </span>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading campaigns...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-danger rounded-4" role="alert">
            {formatApiError(error, "Failed to load campaigns.")}
          </div>
        )}

        {!loading && !error && campaigns.length === 0 && (
          <div className="od-card p-5 text-center">
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
              style={{ width: "64px", height: "64px", background: "var(--brand-50)", color: "var(--brand-600)" }}
            >
              <i className="fa-solid fa-magnifying-glass fs-4" aria-hidden="true"></i>
            </div>
            <h3 className="h5 fw-bold mb-2">No campaigns found</h3>
            <p className="text-muted mb-3">
              Try adjusting your search or clearing active filters.
            </p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-outline-success" onClick={handleClearFilters}>
                Clear All Filters
              </button>
            )}
          </div>
        )}

        {!loading && campaigns.length > 0 && <CampaignsSection campaigns={campaigns} />}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav aria-label="Campaigns pagination" className="mt-5 d-flex justify-content-center">
            <div className="d-inline-flex align-items-center gap-2 bg-white px-3 py-2 rounded-pill shadow-sm border">
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={() => updateParams({ page: page - 1 })}
                disabled={page <= 1}
              >
                <i className="fa-solid fa-chevron-left me-1" aria-hidden="true"></i>
                Prev
              </button>
              <span className="small fw-semibold px-2 text-muted">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={() => updateParams({ page: page + 1 })}
                disabled={page >= totalPages}
              >
                Next
                <i className="fa-solid fa-chevron-right ms-1" aria-hidden="true"></i>
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
