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
      return "fa-solid fa-shield-dog";
    case "medical":
      return "fa-solid fa-heart";
    case "business":
      return "fa-solid fa-building";
    case "emergency":
      return "fa-solid fa-umbrella";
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
    <div className="container mt-5 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h1 className="fs-bigger gidole-regular mb-2">Browse Fundraisers</h1>
          <p className="fs-5 gidole-regular text-muted mb-0">
            Discover causes around the world and support campaigns that matter to you.
          </p>
        </div>
        <Link to="/campaigns/create" className="btn btn-success btn-lg">
          <i className="fa-solid fa-plus me-2" aria-hidden="true"></i>
          Start a Campaign
        </Link>
      </div>

      {/* Category Filter Strip */}
      {categories.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-4">
          <CategoryNavigationCard
            name="All"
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

      {/* Search, Filter & Sort Controls */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-4">
              <form onSubmit={handleSearchSubmit}>
                <label htmlFor="campaignSearch" className="form-label small fw-semibold">
                  Search
                </label>
                <div className="input-group">
                  <input
                    id="campaignSearch"
                    type="search"
                    className="form-control"
                    placeholder="Title, description, or tag..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <button className="btn btn-success" type="submit" aria-label="Search">
                    <i className="fa-solid fa-search" aria-hidden="true"></i>
                  </button>
                </div>
              </form>
            </div>

            <div className="col-6 col-md-2">
              <label htmlFor="filterTag" className="form-label small fw-semibold">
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
              <label htmlFor="filterStatus" className="form-label small fw-semibold">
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
              <label htmlFor="sortCampaigns" className="form-label small fw-semibold">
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
                className="btn btn-outline-secondary"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                title="Clear filters"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results summary */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        <small className="text-muted">
          Showing {campaigns.length} of {pagination?.count ?? campaigns.length} campaign
          {(pagination?.count ?? campaigns.length) === 1 ? "" : "s"}
          {search ? ` matching "${search}"` : ""}
        </small>
      </div>

      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading campaigns...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {formatApiError(error, "Failed to load campaigns.")}
        </div>
      )}

      {!loading && !error && campaigns.length === 0 && (
        <div className="alert alert-info d-flex justify-content-between align-items-center">
          <span>No campaigns matched your current filters.</span>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {!loading && campaigns.length > 0 && <CampaignsSection campaigns={campaigns} />}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav aria-label="Campaigns pagination" className="mt-4 d-flex justify-content-center">
          <ul className="pagination">
            <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
              <button
                type="button"
                className="page-link text-success"
                onClick={() => updateParams({ page: page - 1 })}
                disabled={page <= 1}
              >
                Previous
              </button>
            </li>
            <li className="page-item disabled">
              <span className="page-link text-dark">
                Page {page} of {totalPages}
              </span>
            </li>
            <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
              <button
                type="button"
                className="page-link text-success"
                onClick={() => updateParams({ page: page + 1 })}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
