import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.DONATIONS}/`;
const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchUserDonations = createAsyncThunk(
  "donations/fetchUserDonations",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL);
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch donations");
    }
  }
);

export const fetchCampaignDonations = createAsyncThunk(
  "donations/fetchCampaignDonations",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL, {
        params: { campaign: campaignId },
      });
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch campaign donations");
    }
  }
);

export const fetchDonationById = createAsyncThunk(
  "donations/fetchDonationById",
  async (donationId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${API_URL}${donationId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch donation");
    }
  }
);

const donationsSlice = createSlice({
  name: "donations",
  initialState: {
    userDonations: [],
    campaignDonations: [],
    currentDonation: null,
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearDonationError: (state) => {
      state.error = null;
    },
    clearDonationSuccess: (state) => {
      state.success = false;
    },
    clearCurrentDonation: (state) => {
      state.currentDonation = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserDonations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserDonations.fulfilled, (state, action) => {
        state.loading = false;
        state.userDonations = action.payload;
      })
      .addCase(fetchUserDonations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCampaignDonations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCampaignDonations.fulfilled, (state, action) => {
        state.loading = false;
        state.campaignDonations = action.payload;
      })
      .addCase(fetchCampaignDonations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDonationById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentDonation = action.payload;
      });
  },
});

export const {
  clearDonationError,
  clearDonationSuccess,
  clearCurrentDonation,
} = donationsSlice.actions;

export default donationsSlice.reducer;
