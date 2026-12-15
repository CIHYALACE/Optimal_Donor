import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

const API_URL = `${ENDPOINTS.USERS}/`;

const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const fetchUsers = createAsyncThunk(
  "users/fetchUsers",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(API_URL);
      return unwrapList(response.data);
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch users");
    }
  }
);

export const fetchUserById = createAsyncThunk(
  "users/fetchUserById",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${API_URL}${userId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch user");
    }
  }
);

export const fetchMyProfile = createAsyncThunk(
  "users/fetchMyProfile",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(ENDPOINTS.MY_PROFILE);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch user profile");
    }
  }
);

export const fetchUserProfile = createAsyncThunk(
  "users/fetchUserProfile",
  async (profileId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`${ENDPOINTS.PROFILES}/${profileId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch user profile");
    }
  }
);

export const updateMyProfile = createAsyncThunk(
  "users/updateMyProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(ENDPOINTS.MY_PROFILE, profileData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update user profile");
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  "users/updateUserProfile",
  async ({ userId, profileData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(`${ENDPOINTS.PROFILES}/${userId}/`, profileData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update user profile");
    }
  }
);

export const deleteUserAccount = createAsyncThunk(
  "users/deleteUserAccount",
  async (userId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`${ENDPOINTS.USERS}/${userId}/`);
      return userId;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to delete account");
    }
  }
);

const usersSlice = createSlice({
  name: "users",
  initialState: {
    users: [],
    currentUser: null,
    userProfile: null,
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearUserError: (state) => {
      state.error = null;
    },
    clearUserProfile: (state) => {
      state.userProfile = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch users";
      })

      .addCase(fetchUserById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload;
      })
      .addCase(fetchUserById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch user";
      })

      .addCase(fetchMyProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.userProfile = action.payload;
      })
      .addCase(fetchMyProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch user profile";
      })

      .addCase(fetchUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.userProfile = action.payload;
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch user profile";
      })

      .addCase(updateMyProfile.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateMyProfile.fulfilled, (state, action) => {
        state.saving = false;
        state.userProfile = action.payload;
      })
      .addCase(updateMyProfile.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update user profile";
      })

      .addCase(updateUserProfile.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.saving = false;
        state.userProfile = action.payload;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update user profile";
      })

      .addCase(deleteUserAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUserAccount.fulfilled, (state) => {
        state.loading = false;
        state.userProfile = null;
        state.currentUser = null;
      })
      .addCase(deleteUserAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to delete account";
      });
  },
});

export const { clearUserError, clearUserProfile } = usersSlice.actions;
export default usersSlice.reducer;
