import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.RATINGS}/`;
const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchCampaignRatings = createAsyncThunk(
  "ratings/fetchCampaignRatings",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL, {
        params: { campaign: campaignId },
      });
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch ratings");
    }
  }
);

export const fetchUserRatings = createAsyncThunk(
  "ratings/fetchUserRatings",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL, {
        params: userId ? { user: userId } : {},
      });
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch user ratings");
    }
  }
);

export const createRating = createAsyncThunk(
  "ratings/createRating",
  async (ratingData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(API_URL, ratingData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to submit rating");
    }
  }
);

export const updateRating = createAsyncThunk(
  "ratings/updateRating",
  async ({ ratingId, ratingData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(`${API_URL}${ratingId}/`, ratingData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update rating");
    }
  }
);

export const deleteRating = createAsyncThunk(
  "ratings/deleteRating",
  async (ratingId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${API_URL}${ratingId}/`);
      return ratingId;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to delete rating");
    }
  }
);

const ratingsSlice = createSlice({
  name: "ratings",
  initialState: {
    campaignRatings: [],
    userRatings: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearRatingError: (state) => {
      state.error = null;
    },
    clearRatingSuccess: (state) => {
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCampaignRatings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCampaignRatings.fulfilled, (state, action) => {
        state.loading = false;
        state.campaignRatings = action.payload;
      })
      .addCase(fetchCampaignRatings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchUserRatings.fulfilled, (state, action) => {
        state.loading = false;
        state.userRatings = action.payload;
      })
      .addCase(createRating.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createRating.fulfilled, (state, action) => {
        state.loading = false;
        const existsInCampaign = state.campaignRatings.some((r) => r.id === action.payload.id);
        state.campaignRatings = existsInCampaign
          ? state.campaignRatings.map((r) => (r.id === action.payload.id ? action.payload : r))
          : [action.payload, ...state.campaignRatings];
        const existsInUser = state.userRatings.some((r) => r.id === action.payload.id);
        state.userRatings = existsInUser
          ? state.userRatings.map((r) => (r.id === action.payload.id ? action.payload : r))
          : [action.payload, ...state.userRatings];
        state.success = true;
      })
      .addCase(createRating.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateRating.fulfilled, (state, action) => {
        state.loading = false;
        state.userRatings = state.userRatings.map((r) =>
          r.id === action.payload.id ? action.payload : r
        );
        state.campaignRatings = state.campaignRatings.map((r) =>
          r.id === action.payload.id ? action.payload : r
        );
        state.success = true;
      })
      .addCase(deleteRating.fulfilled, (state, action) => {
        state.loading = false;
        state.userRatings = state.userRatings.filter((r) => r.id !== action.payload);
        state.campaignRatings = state.campaignRatings.filter((r) => r.id !== action.payload);
        state.success = true;
      });
  },
});

export const { clearRatingError, clearRatingSuccess } = ratingsSlice.actions;
export default ratingsSlice.reducer;
