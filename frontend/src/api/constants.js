// API constants
export const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

// Endpoints
export const ENDPOINTS = {
  USERS: `${BASE_URL}/users`,
  PROFILES: `${BASE_URL}/users/profiles`,
  MY_PROFILE: `${BASE_URL}/users/profiles/me/`,
  AUTH: {
    TOKEN: `${BASE_URL}/auth/jwt/create/`,
    REFRESH: `${BASE_URL}/auth/jwt/refresh/`,
    VERIFY: `${BASE_URL}/auth/jwt/verify/`,
    LOGOUT: `${BASE_URL}/auth/logout/`,
    USERS: `${BASE_URL}/auth/users/`,
    ME: `${BASE_URL}/auth/users/me/`,
    ACTIVATION: `${BASE_URL}/auth/users/activation/`,
    RESET_PASSWORD: `${BASE_URL}/auth/users/reset_password/`,
    RESET_PASSWORD_CONFIRM: `${BASE_URL}/auth/users/reset_password_confirm/`,
  },
  CAMPAIGNS: `${BASE_URL}/campaigns`,
  CAMPAIGN_UPDATES: `${BASE_URL}/campaign-updates`,
  BOOKMARKS: `${BASE_URL}/bookmarks`,
  STATS: `${BASE_URL}/stats/`,
  DONATIONS: `${BASE_URL}/donations`,
  CATEGORIES: `${BASE_URL}/categories`,
  TAGS: `${BASE_URL}/tags`,
  COMMENTS: `${BASE_URL}/comments`,
  RATINGS: `${BASE_URL}/ratings`,
  REPORTS: `${BASE_URL}/reports`,
  CAMPAIGN_IMAGES: `${BASE_URL}/campaign-images`,
  LATEST_CAMPAIGNS: `${BASE_URL}/latest-campaigns`,

  // Frontend URLs
  FRONTEND: {
    ACTIVATION: "/activate",
    USER_ACTIVATION: "/users/activate",
  },
};
