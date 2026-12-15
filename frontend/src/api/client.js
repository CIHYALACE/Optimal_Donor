import axios from "axios";
import { BASE_URL, ENDPOINTS } from "./constants";

const apiClient = axios.create({
  baseURL: BASE_URL,
});

let isRefreshing = false;
let failedQueue = [];
let onAuthExpired = null;

export const registerAuthExpiredHandler = (handler) => {
  onAuthExpired = handler;
};

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("accessToken");
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/jwt/create/") ||
      originalRequest.url?.includes("/auth/jwt/refresh/")
    ) {
      return Promise.reject(error);
    }

    const storedRefresh = sessionStorage.getItem("refreshToken");
    if (!storedRefresh) {
      sessionStorage.removeItem("accessToken");
      onAuthExpired?.();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post(ENDPOINTS.AUTH.REFRESH, {
        refresh: storedRefresh,
      });
      sessionStorage.setItem("accessToken", data.access);
      if (data.refresh) {
        sessionStorage.setItem("refreshToken", data.refresh);
      }
      processQueue(null, data.access);
      originalRequest.headers.Authorization = `Bearer ${data.access}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      onAuthExpired?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
