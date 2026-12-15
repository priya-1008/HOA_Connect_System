import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add a request interceptor to include token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Clear expired/invalid auth sessions automatically
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const publicPaths = ["/", "/login", "/forgot-password"];
      if (!publicPaths.includes(window.location.pathname)) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export const loginUser = async (data) => {
  return api.post("/auth/login", data);
};

export const fetchDashboardData = async () => {
  return api.get("/dashboard/superadmin");
};

export const fetchHOAAdminDashboardData = async () => {
  return api.get("/hoaadmin/dashboard");
};

export const fetchNotifications = async () => {
  return api.get("/superadmin/getnotifications");
};

export const fetchAnnouncements = async () => {
  return api.get("/announcements");
};

export const fetchCommunity = async () => {
  return api.get("/superadmin/getcommunities");
};

export default api;
