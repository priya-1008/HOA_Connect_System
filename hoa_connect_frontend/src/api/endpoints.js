import { API_BASE_URL } from "./axios";

const ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/auth/login`,
  DASHBOARD: `${API_BASE_URL}/dashboard/superadmin`,
  NOTIFICATIONS: `${API_BASE_URL}/superadmin/addnotifications`,
  AMENITIES: `${API_BASE_URL}/amenities`,
  COMMUNITY: `${API_BASE_URL}/superadmin`,
};

export default ENDPOINTS;
