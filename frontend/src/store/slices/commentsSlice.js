import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.COMMENTS}/`;
const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchComments = createAsyncThunk(
  "comments/fetchComments",
  async (campaignId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL, {
        params: { campaign: campaignId },
      });
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch comments");
    }
  }
);

export const createComment = createAsyncThunk(
  "comments/createComment",
  async (commentData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(API_URL, commentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to create comment");
    }
  }
);

export const updateComment = createAsyncThunk(
  "comments/updateComment",
  async ({ commentId, commentData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(`${API_URL}${commentId}/`, commentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update comment");
    }
  }
);

export const deleteComment = createAsyncThunk(
  "comments/deleteComment",
  async (commentId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${API_URL}${commentId}/`);
      return commentId;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to delete comment");
    }
  }
);

const commentsSlice = createSlice({
  name: "comments",
  initialState: {
    comments: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearCommentError: (state) => {
      state.error = null;
    },
    clearCommentSuccess: (state) => {
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchComments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.loading = false;
        state.comments = action.payload;
      })
      .addCase(fetchComments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createComment.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createComment.fulfilled, (state, action) => {
        state.loading = false;
        state.comments = [action.payload, ...state.comments];
        state.success = true;
      })
      .addCase(createComment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateComment.fulfilled, (state, action) => {
        state.loading = false;
        state.comments = state.comments.map((c) =>
          c.id === action.payload.id ? action.payload : c
        );
        state.success = true;
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        state.loading = false;
        state.comments = state.comments.filter((c) => c.id !== action.payload);
        state.success = true;
      });
  },
});

export const { clearCommentError, clearCommentSuccess } = commentsSlice.actions;
export default commentsSlice.reducer;
