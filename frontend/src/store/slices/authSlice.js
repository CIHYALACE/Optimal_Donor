import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../api/client";
import { ENDPOINTS } from "../../api/constants";

// Hydrate authenticated user on app load
export const loadUser = createAsyncThunk(
  "auth/loadUser",
  async (_, { rejectWithValue }) => {
    try {
      const token = sessionStorage.getItem("accessToken");
      if (!token) return rejectWithValue("No token found");
      const response = await apiClient.get(ENDPOINTS.AUTH.ME);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Session expired");
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.TOKEN, credentials);
      sessionStorage.setItem("accessToken", response.data.access);
      sessionStorage.setItem("refreshToken", response.data.refresh);

      const userResponse = await apiClient.get(ENDPOINTS.AUTH.ME, {
        headers: { Authorization: `Bearer ${response.data.access}` },
      });
      return { tokens: response.data, user: userResponse.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Login failed"
      );
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (userData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.USERS, userData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Registration failed"
      );
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async () => {
    const refresh = sessionStorage.getItem("refreshToken");
    if (refresh) {
      try {
        await apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refresh });
      } catch {
        // Proceed with local token cleanup even if token was already expired/blacklisted
      }
    }
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("refreshToken");
    return null;
  }
);

export const refreshToken = createAsyncThunk(
  "auth/refreshToken",
  async (_, { rejectWithValue }) => {
    const storedRefresh = sessionStorage.getItem("refreshToken");
    if (!storedRefresh) {
      return rejectWithValue("No refresh token available");
    }

    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.REFRESH, {
        refresh: storedRefresh,
      });
      sessionStorage.setItem("accessToken", response.data.access);
      if (response.data.refresh) {
        sessionStorage.setItem("refreshToken", response.data.refresh);
      }
      return response.data;
    } catch (error) {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      return rejectWithValue(
        error.response?.data || "Token refresh failed"
      );
    }
  }
);

export const activateAccount = createAsyncThunk(
  "auth/activateAccount",
  async (activationData, { rejectWithValue }) => {
    try {
      await apiClient.post(ENDPOINTS.AUTH.ACTIVATION, {
        uid: activationData.uid,
        token: activationData.token,
      });
      return { success: true };
    } catch (error) {
      return rejectWithValue(error.response?.data || "Activation failed");
    }
  }
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (email, { rejectWithValue }) => {
    try {
      await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, { email });
      return { success: true };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Password reset request failed"
      );
    }
  }
);

export const resetPasswordConfirm = createAsyncThunk(
  "auth/resetPasswordConfirm",
  async (resetData, { rejectWithValue }) => {
    try {
      await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD_CONFIRM, resetData);
      return { success: true };
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Password reset confirmation failed"
      );
    }
  }
);

const initialState = {
  user: null,
  isAuthenticated: !!sessionStorage.getItem("accessToken"),
  loading: false,
  error: null,
  success: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearAuthState: (state) => {
      state.loading = false;
      state.success = null;
      state.error = null;
    },
    forceLogout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.loading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Load user
      .addCase(loadUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(loadUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
      })
      .addCase(loadUser.rejected, (state) => {
        state.loading = false;
        state.isAuthenticated = false;
        state.user = null;
      })

      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Login failed";
      })

      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Registration failed";
      })

      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.error = null;
        state.success = null;
      })

      // Refresh token
      .addCase(refreshToken.fulfilled, (state) => {
        state.isAuthenticated = true;
      })
      .addCase(refreshToken.rejected, (state) => {
        state.isAuthenticated = false;
        state.user = null;
      })

      // Account activation
      .addCase(activateAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = null;
      })
      .addCase(activateAccount.fulfilled, (state) => {
        state.loading = false;
        state.success = "Account activated successfully!";
      })
      .addCase(activateAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Activation failed";
      })

      // Password reset request
      .addCase(resetPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = null;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.loading = false;
        state.success = "Password reset email sent successfully!";
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to send reset email";
      })

      // Password reset confirmation
      .addCase(resetPasswordConfirm.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = null;
      })
      .addCase(resetPasswordConfirm.fulfilled, (state) => {
        state.loading = false;
        state.success = "Password has been reset successfully!";
      })
      .addCase(resetPasswordConfirm.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Password reset failed";
      });
  },
});

export const { clearError, clearAuthState, forceLogout } = authSlice.actions;
export default authSlice.reducer;
