import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.CAMPAIGNS}/`;

export const fetchCampaigns = createAsyncThunk(
  "campaigns/fetchCampaigns",
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL, { params: filters });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch campaigns");
    }
  }
);

export const fetchCampaignById = createAsyncThunk(
  "campaigns/fetchCampaignById",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${API_URL}${campaignId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch campaign");
    }
  }
);

export const createCampaign = createAsyncThunk(
  "campaigns/createCampaign",
  async (campaignData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(API_URL, campaignData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to create campaign");
    }
  }
);

export const updateCampaign = createAsyncThunk(
  "campaigns/updateCampaign",
  async ({ campaignId, campaignData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(`${API_URL}${campaignId}/`, campaignData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update campaign");
    }
  }
);

export const donateToCampaign = createAsyncThunk(
  "campaigns/donateToCampaign",
  async ({ campaignId, amount, message = "", is_anonymous = false }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${API_URL}${campaignId}/donate/`, {
        amount,
        message,
        is_anonymous,
      });
      return { campaignId: Number(campaignId), ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to process donation");
    }
  }
);

export const cancelCampaign = createAsyncThunk(
  "campaigns/cancelCampaign",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${API_URL}${campaignId}/cancel/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to cancel campaign");
    }
  }
);

export const fetchCampaignDonors = createAsyncThunk(
  "campaigns/fetchCampaignDonors",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${API_URL}${campaignId}/donors/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch donors");
    }
  }
);

export const fetchRecentDonations = createAsyncThunk(
  "campaigns/fetchRecentDonations",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${API_URL}${campaignId}/recent-donations/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch recent donations");
    }
  }
);

export const deleteCampaign = createAsyncThunk(
  "campaigns/deleteCampaign",
  async (campaignId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${API_URL}${campaignId}/`);
      return Number(campaignId);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to delete campaign");
    }
  }
);

export const uploadCampaignImage = createAsyncThunk(
  "campaigns/uploadCampaignImage",
  async ({ campaignId, imageData }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("image", imageData);
      formData.append("campaign", campaignId);
      const response = await apiClient.post(`${ENDPOINTS.CAMPAIGN_IMAGES}/`, formData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to upload image");
    }
  }
);

export const deleteCampaignImage = createAsyncThunk(
  "campaigns/deleteCampaignImage",
  async ({ campaignId, imageId }, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${API_URL}${campaignId}/images/${imageId}/`);
      return { campaignId: Number(campaignId), imageId: Number(imageId) };
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to remove image");
    }
  }
);

export const toggleCampaignBookmark = createAsyncThunk(
  "campaigns/toggleCampaignBookmark",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${API_URL}${campaignId}/bookmark/`);
      return { campaignId: Number(campaignId), bookmarked: response.data.bookmarked };
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update bookmark");
    }
  }
);

export const fetchBookmarkedCampaigns = createAsyncThunk(
  "campaigns/fetchBookmarkedCampaigns",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${ENDPOINTS.BOOKMARKS}/`);
      return Array.isArray(response.data) ? response.data : response.data?.results || [];
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch bookmarks");
    }
  }
);

export const toggleCampaignFeatured = createAsyncThunk(
  "campaigns/toggleCampaignFeatured",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${API_URL}${campaignId}/toggle-featured/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update featured status");
    }
  }
);

export const fetchCampaignUpdates = createAsyncThunk(
  "campaigns/fetchCampaignUpdates",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${ENDPOINTS.CAMPAIGN_UPDATES}/`, {
        params: { campaign: campaignId },
      });
      return Array.isArray(response.data) ? response.data : response.data?.results || [];
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch updates");
    }
  }
);

export const createCampaignUpdate = createAsyncThunk(
  "campaigns/createCampaignUpdate",
  async (updateData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${ENDPOINTS.CAMPAIGN_UPDATES}/`, updateData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to publish update");
    }
  }
);

export const deleteCampaignUpdate = createAsyncThunk(
  "campaigns/deleteCampaignUpdate",
  async (updateId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${ENDPOINTS.CAMPAIGN_UPDATES}/${updateId}/`);
      return Number(updateId);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to delete update");
    }
  }
);

export const fetchPlatformStats = createAsyncThunk(
  "campaigns/fetchPlatformStats",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(ENDPOINTS.STATS);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to load stats");
    }
  }
);

const campaignsSlice = createSlice({
  name: "campaigns",
  initialState: {
    campaigns: [],
    bookmarks: [],
    pagination: { count: 0, next: null, previous: null },
    currentCampaign: null,
    donors: [],
    recentDonations: [],
    updates: [],
    platformStats: null,
    loading: false,
    donating: false,
    error: null,
    success: false,
  },
  reducers: {
    clearCampaignError: (state) => {
      state.error = null;
    },
    clearCampaignSuccess: (state) => {
      state.success = false;
    },
    clearCurrentCampaign: (state) => {
      state.currentCampaign = null;
      state.donors = [];
      state.recentDonations = [];
      state.updates = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCampaigns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCampaigns.fulfilled, (state, action) => {
        state.loading = false;
        if (Array.isArray(action.payload)) {
          state.campaigns = action.payload;
          state.pagination = { count: action.payload.length, next: null, previous: null };
        } else {
          state.campaigns = action.payload?.results || [];
          state.pagination = {
            count: action.payload?.count ?? state.campaigns.length,
            next: action.payload?.next ?? null,
            previous: action.payload?.previous ?? null,
          };
        }
      })
      .addCase(fetchCampaigns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchCampaignById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCampaignById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentCampaign = action.payload;
      })
      .addCase(fetchCampaignById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(createCampaign.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.campaigns = [action.payload, ...state.campaigns];
        state.currentCampaign = action.payload;
        state.success = true;
      })
      .addCase(createCampaign.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(updateCampaign.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.campaigns = state.campaigns.map((c) =>
          c.id === action.payload.id ? action.payload : c
        );
        state.currentCampaign = action.payload;
        state.success = true;
      })
      .addCase(updateCampaign.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(donateToCampaign.pending, (state) => {
        state.donating = true;
        state.error = null;
      })
      .addCase(donateToCampaign.fulfilled, (state, action) => {
        state.donating = false;
        if (state.currentCampaign && state.currentCampaign.id === action.payload.campaignId) {
          state.currentCampaign.raised_amount = action.payload.raised_amount;
          if (action.payload.campaign_status) {
            state.currentCampaign.status = action.payload.campaign_status;
          }
        }
        state.campaigns = state.campaigns.map((c) =>
          c.id === action.payload.campaignId
            ? {
                ...c,
                raised_amount: action.payload.raised_amount,
                status: action.payload.campaign_status || c.status,
              }
            : c
        );
      })
      .addCase(donateToCampaign.rejected, (state, action) => {
        state.donating = false;
        state.error = action.payload;
      })

      .addCase(cancelCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.currentCampaign = action.payload;
        state.campaigns = state.campaigns.map((c) =>
          c.id === action.payload.id ? action.payload : c
        );
      })

      .addCase(fetchCampaignDonors.fulfilled, (state, action) => {
        state.donors = Array.isArray(action.payload) ? action.payload : [];
      })

      .addCase(fetchRecentDonations.fulfilled, (state, action) => {
        state.recentDonations = Array.isArray(action.payload) ? action.payload : [];
      })

      .addCase(deleteCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.campaigns = state.campaigns.filter((c) => c.id !== action.payload);
        if (state.currentCampaign && state.currentCampaign.id === action.payload) {
          state.currentCampaign = null;
        }
        state.success = true;
      })

      .addCase(uploadCampaignImage.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentCampaign && state.currentCampaign.id === action.payload.campaign) {
          state.currentCampaign.images = [...(state.currentCampaign.images || []), action.payload];
        }
      })

      .addCase(deleteCampaignImage.fulfilled, (state, action) => {
        if (state.currentCampaign && state.currentCampaign.id === action.payload.campaignId) {
          state.currentCampaign.images = (state.currentCampaign.images || []).filter(
            (img) => img.id !== action.payload.imageId
          );
        }
      })

      .addCase(toggleCampaignBookmark.fulfilled, (state, action) => {
        const { campaignId, bookmarked } = action.payload;
        if (state.currentCampaign && state.currentCampaign.id === campaignId) {
          state.currentCampaign.is_bookmarked = bookmarked;
        }
        state.campaigns = state.campaigns.map((c) =>
          c.id === campaignId ? { ...c, is_bookmarked: bookmarked } : c
        );
        if (!bookmarked) {
          state.bookmarks = state.bookmarks.filter((b) => b.campaign?.id !== campaignId);
        }
      })

      .addCase(fetchBookmarkedCampaigns.fulfilled, (state, action) => {
        state.bookmarks = action.payload;
      })

      .addCase(toggleCampaignFeatured.fulfilled, (state, action) => {
        state.campaigns = state.campaigns.map((c) =>
          c.id === action.payload.id ? action.payload : c
        );
        if (state.currentCampaign && state.currentCampaign.id === action.payload.id) {
          state.currentCampaign = action.payload;
        }
      })

      .addCase(fetchCampaignUpdates.fulfilled, (state, action) => {
        state.updates = action.payload;
      })
      .addCase(createCampaignUpdate.fulfilled, (state, action) => {
        state.updates = [action.payload, ...state.updates];
      })
      .addCase(deleteCampaignUpdate.fulfilled, (state, action) => {
        state.updates = state.updates.filter((u) => u.id !== action.payload);
      })

      .addCase(fetchPlatformStats.fulfilled, (state, action) => {
        state.platformStats = action.payload;
      });
  },
});

export const {
  clearCampaignError,
  clearCampaignSuccess,
  clearCurrentCampaign,
} = campaignsSlice.actions;

export default campaignsSlice.reducer;
