import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Documents = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloadLoadingId, setDownloadLoadingId] = useState(null);

  // Fetch documents
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchDocs = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${API_BASE_URL}/resident/documents`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const docs = Array.isArray(res.data)
          ? res.data
          : res.data.documents || [];

        setDocuments(docs);
        setError("");
      } catch (err) {
        setError("Could not load documents.");
      } finally {
        setLoading(false);
      }
    };

    fetchDocs();
  }, [navigate, success]);

  // Download document with Authorization header
  const handleDownload = async (doc) => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    try {
      setDownloadLoadingId(doc._id);

      const res = await axios.get(
        `${API_BASE_URL}/resident/downloaddocument/${doc._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        }
      );

      const fileURL = window.URL.createObjectURL(new Blob([res.data]));

      const link = document.createElement("a");
      link.href = fileURL;

      const ext = doc.filePath.split(".").pop(); // extract extension
      link.download = `${doc.title}.${ext}`; // correct filename + extension

      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(fileURL);
    } catch (err) {
      setError("Failed to download document.");
    } finally {
      setDownloadLoadingId(null);
    }
  };

  return (
    <HOAHeaderNavbar>
      <div className="min-h-full bg-[#f4f7f9] dark:bg-[#0b1220] p-4 sm:p-6 lg:p-8">
        <main className="max-w-7xl mx-auto">
          <section className="w-full bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 text-slate-900 dark:text-white tracking-tight">
              Documents
            </h2>

            {(error || success) && (
              <div
                className={`mb-5 px-4 py-2.5 rounded-xl text-center font-semibold text-sm ${
                  error
                    ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                    : "bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                }`}
              >
                {error || success}
              </div>
            )}

            {loading && documents.length === 0 && (
              <p className="text-center text-slate-500 dark:text-slate-400 text-sm mb-4">
                Loading documents...
              </p>
            )}

            {/* DOCUMENTS LIST */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[540px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">
                      Description
                    </th>
                    <th className="p-3.5 text-center font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {documents.length === 0 && !loading && (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No documents found.
                      </td>
                    </tr>
                  )}

                  {documents.map((doc, index) => (
                    <tr
                      key={doc._id}
                      className={`transition-colors ${
                        index % 2 === 0
                          ? "bg-white dark:bg-[#111a2e]"
                          : "bg-slate-50/70 dark:bg-[#17233b]/60"
                      } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                    >
                      <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{doc.title}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {doc.description}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDownload(doc)}
                          disabled={downloadLoadingId === doc._id}
                          className="inline-flex items-center justify-center py-1.5 px-4 bg-[#0f766e] hover:bg-[#134e4a] disabled:opacity-70 text-white rounded-lg font-semibold text-xs sm:text-sm transition"
                        >
                          {downloadLoadingId === doc._id
                            ? "Downloading..."
                            : "Download"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </HOAHeaderNavbar>
  );
};

export default Documents;
