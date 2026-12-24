import axios from "axios";
import { API_BASE_URL } from "../api/axios";

/**
 * Downloads a protected binary report (PDF or Excel) with the Bearer token
 * and triggers a browser file save using the response's Content-Disposition name.
 */
export const downloadProtectedReport = async (endpointPath, fallbackFilename, token) => {
  try {
    const res = await axios.get(`${API_BASE_URL}${endpointPath}`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });

    const disposition = res.headers["content-disposition"] || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || fallbackFilename;

    const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) throw new Error(parsed.message);
      } catch (inner) {
        if (inner instanceof Error && inner.message !== "Unexpected token") {
          throw inner;
        }
      }
    }
    throw new Error(err?.response?.data?.message || err?.message || "Failed to download report.");
  }
};
