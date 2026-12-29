import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

const axiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate client: no response interceptor on refresh requests
const refreshClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise = null;

axiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || "";

    // Never attempt refresh for these endpoints
    if (
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout")
    ) {
      return Promise.reject(error);
    }

    // Prevent retrying the same request more than once
    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // If a refresh is already running, wait for the same refresh
      if (!refreshPromise) {
        refreshPromise = refreshClient.post("/auth/refresh");
      }

      await refreshPromise;

      refreshPromise = null;

      // Retry original request with newly set cookies
      return axiosInstance(originalRequest);

    } catch (refreshError) {
      refreshPromise = null;

      // Refresh failed -> session is invalid
      window.location.href = "/login";

      return Promise.reject(refreshError);
    }
  }
);

export default axiosInstance;