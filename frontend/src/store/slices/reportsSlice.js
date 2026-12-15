import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.REPORTS}/`;
const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchUserReports = createAsyncThunk(
  "reports/fetchUserReports",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL);
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch reports");
    }
  }
);

export const createReport = createAsyncThunk(
  "reports/createReport",
  async (reportData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(API_URL, reportData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to submit report");
    }
  }
);

const reportsSlice = createSlice({
  name: "reports",
  initialState: {
    reports: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearReportError: (state) => {
      state.error = null;
    },
    clearReportSuccess: (state) => {
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserReports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserReports.fulfilled, (state, action) => {
        state.loading = false;
        state.reports = action.payload;
      })
      .addCase(fetchUserReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createReport.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createReport.fulfilled, (state, action) => {
        state.loading = false;
        state.reports = [action.payload, ...state.reports];
        state.success = true;
      })
      .addCase(createReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearReportError, clearReportSuccess } = reportsSlice.actions;
export default reportsSlice.reducer;
