import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.LATEST_CAMPAIGNS}/`;

export const fetchLatestCampaigns = createAsyncThunk(
  "latestCampaigns/fetchLatestCampaigns",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL);
      return Array.isArray(response.data) ? response.data : response.data?.results || [];
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch latest campaigns");
    }
  }
);

const latestCampaignsSlice = createSlice({
  name: "latestCampaigns",
  initialState: {
    latestCampaigns: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearLatestCampaignsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLatestCampaigns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLatestCampaigns.fulfilled, (state, action) => {
        state.loading = false;
        state.latestCampaigns = action.payload;
      })
      .addCase(fetchLatestCampaigns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearLatestCampaignsError } = latestCampaignsSlice.actions;
export default latestCampaignsSlice.reducer;
