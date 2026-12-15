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
  async ({ campaignId, amount }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`${API_URL}${campaignId}/donate/`, { amount });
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

      const response = await apiClient.post(`${ENDPOINTS.CAMPAIGN_IMAGES}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to upload image");
    }
  }
);

const campaignsSlice = createSlice({
  name: "campaigns",
  initialState: {
    campaigns: [],
    pagination: { count: 0, next: null, previous: null },
    currentCampaign: null,
    donors: [],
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

      .addCase(cancelCampaign.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(cancelCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.currentCampaign = action.payload;
        state.campaigns = state.campaigns.map((c) =>
          c.id === action.payload.id ? action.payload : c
        );
      })
      .addCase(cancelCampaign.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchCampaignDonors.fulfilled, (state, action) => {
        state.donors = Array.isArray(action.payload) ? action.payload : [];
      })

      .addCase(deleteCampaign.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCampaign.fulfilled, (state, action) => {
        state.loading = false;
        state.campaigns = state.campaigns.filter((c) => c.id !== action.payload);
        if (state.currentCampaign && state.currentCampaign.id === action.payload) {
          state.currentCampaign = null;
        }
        state.success = true;
      })
      .addCase(deleteCampaign.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(uploadCampaignImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadCampaignImage.fulfilled, (state, action) => {
        state.loading = false;
        if (state.currentCampaign && state.currentCampaign.id === action.payload.campaign) {
          state.currentCampaign.images = [...(state.currentCampaign.images || []), action.payload];
        }
        state.success = true;
      })
      .addCase(uploadCampaignImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearCampaignError,
  clearCampaignSuccess,
  clearCurrentCampaign,
} = campaignsSlice.actions;

export default campaignsSlice.reducer;
