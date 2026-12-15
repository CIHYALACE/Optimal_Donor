import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.TAGS}/`;
const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchTags = createAsyncThunk(
  "tags/fetchTags",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL);
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch tags");
    }
  }
);

export const createTag = createAsyncThunk(
  "tags/createTag",
  async (tagData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(API_URL, tagData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to create tag");
    }
  }
);

const tagsSlice = createSlice({
  name: "tags",
  initialState: {
    tags: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearTagError: (state) => {
      state.error = null;
    },
    clearTagSuccess: (state) => {
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTags.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTags.fulfilled, (state, action) => {
        state.loading = false;
        state.tags = action.payload;
      })
      .addCase(fetchTags.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTag.fulfilled, (state, action) => {
        state.loading = false;
        if (!state.tags.some((t) => t.id === action.payload.id)) {
          state.tags.push(action.payload);
        }
        state.success = true;
      });
  },
});

export const { clearTagError, clearTagSuccess } = tagsSlice.actions;
export default tagsSlice.reducer;
