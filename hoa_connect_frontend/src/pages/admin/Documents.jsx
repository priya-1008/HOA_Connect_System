import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/axios";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HOAHeaderNavbar from "./HOAHeaderNavbar";

const Documents = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch documents
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    const fetchDocs = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_BASE_URL}/hoaadmin/getdocuments`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setDocuments(res.data.documents || []);
      } catch (err) {
        setError("Could not load documents.");
      } finally {
        setLoading(false);
      }
    };

    fetchDocs();
  }, [navigate, success]);

  // Handle input changes
  const handleChange = (e) => {
    if (e.target.type === "file") {
      setFile(e.target.files[0]);
    } else {
      setForm({ ...form, [e.target.name]: e.target.value });
    }
    setError("");
    setSuccess("");
  };

  // Handle upload
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a file.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);

    const data = new FormData();
    data.append("title", form.title);
    data.append("description", form.description);
    data.append("file", file);

    try {
      const res = await axios.post(`${API_BASE_URL}/hoaadmin/upload`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setSuccess(res.data.message || "Document uploaded successfully.");
      setForm({ title: "", description: "" });
      setFile(null);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to upload document.");
    } finally {
      setLoading(false);
    }
  };

  // Delete document
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document?")) return;

    const token = localStorage.getItem("token");
    if (!token) return navigate("/login");

    setLoading(true);
    try {
      await axios.delete(`${API_BASE_URL}/hoaadmin/deletedocument/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccess("Document deleted.");
    } catch (err) {
      setError("Could not delete document.");
    } finally {
      setLoading(false);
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

            {/* FORM */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col mb-8 w-full gap-4"
              encType="multipart/form-data"
            >
              <div className="flex flex-col md:flex-row gap-4">
                <input
                  type="text"
                  name="title"
                  placeholder="Document Title"
                  maxLength={80}
                  required
                  value={form.title}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base font-medium bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />

                <input
                  type="text"
                  name="description"
                  placeholder="Document Description"
                  maxLength={300}
                  required
                  value={form.description}
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-4 text-sm sm:text-base bg-white dark:bg-[#17233b] text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  required
                  onChange={handleChange}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2 px-3 text-sm bg-slate-50 dark:bg-[#17233b] text-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base bg-[#0f766e] hover:bg-[#134e4a] text-white rounded-xl font-semibold disabled:opacity-70 transition shadow-sm"
                >
                  {loading ? "Uploading..." : "UPLOAD"}
                </button>
              </div>
            </form>

            {/* DOCUMENTS TABLE */}
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-[680px] w-full text-sm">
                <thead>
                  <tr className="bg-[#134e4a] dark:bg-[#0d1526] text-white">
                    <th className="p-3.5 text-left font-semibold">Title</th>
                    <th className="p-3.5 text-left font-semibold">Description</th>
                    <th className="p-3.5 text-left font-semibold">File Type</th>
                    <th className="p-3.5 text-left font-semibold">Uploaded By</th>
                    <th className="p-3.5 text-center font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {loading && documents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : documents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center font-medium py-8 text-slate-500 dark:text-slate-400 italic"
                      >
                        No documents found.
                      </td>
                    </tr>
                  ) : (
                    documents.map((doc, index) => (
                      <tr
                        key={doc._id}
                        className={`transition-colors ${
                          index % 2 === 0
                            ? "bg-white dark:bg-[#111a2e]"
                            : "bg-slate-50/70 dark:bg-[#17233b]/60"
                        } hover:bg-teal-50/60 dark:hover:bg-slate-800/70`}
                      >
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-semibold">{doc.title}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{doc.description}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{doc.fileType}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {doc.user?.name} ({doc.user?.email})
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleDelete(doc._id)}
                            className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold text-xs sm:text-sm transition"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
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
