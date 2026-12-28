
import { useEffect, useRef, useState } from "react";
import {
  Upload,
  FileText,
  Search,
  Trash2,
  Eye,
  X,
  RefreshCw,
  BookOpen,
  Calendar,
  User,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import api, { fetchPapers } from "../services/api";

export default function ResearchLibrary() {
  const [papers, setPapers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedPaper, setSelectedPaper] = useState(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);

  // Fetch all research papers
  const loadPapers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchPapers();
      setPapers(data);
    } catch (err) {
      console.error("Failed to fetch papers:", err);
      setError("Unable to load research papers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  // Select PDF file
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // Upload PDF
  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a PDF file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setUploading(true);
      setMessage("");
      setError("");

      const response = await api.post(
        "/papers/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setMessage(response.data.message);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadPapers();
    } catch (err) {
      console.error("Upload failed:", err);

      const detail = err.response?.data?.detail;

      setError(
        detail || "Unable to upload the research paper."
      );
    } finally {
      setUploading(false);
    }
  };

  // View paper details
  const handleViewPaper = async (paperId) => {
    try {
      setError("");

      const response = await api.get(`/papers/${paperId}`);
      setSelectedPaper(response.data);
    } catch (err) {
      console.error("Failed to fetch paper details:", err);
      setError("Unable to load paper details.");
    }
  };

  // Delete paper
  const handleDeletePaper = async (paperId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this research paper?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(paperId);
      setMessage("");
      setError("");

      const response = await api.delete(`/papers/${paperId}`);

      setMessage(response.data.message);

      if (selectedPaper?.id === paperId) {
        setSelectedPaper(null);
      }

      await loadPapers();
    } catch (err) {
      console.error("Delete failed:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to delete this research paper."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Search papers
  const filteredPapers = papers.filter((paper) => {
    const query = searchTerm.toLowerCase();

    return (
      (paper.title || "").toLowerCase().includes(query) ||
      (paper.authors || "").toLowerCase().includes(query) ||
      (paper.filename || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Page heading */}
      <section>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Research Library
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Upload, organize and manage your research papers in one place.
        </p>
      </section>

      {/* Upload section */}
      <section className="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm dark:border-violet-900/50 dark:bg-slate-950">

        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            <Upload size={23} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">
              Upload Research Paper
            </h2>

            <p className="text-sm text-slate-500">
              Select a PDF document from your computer.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-100 file:px-4 file:py-2.5 file:font-semibold file:text-violet-700 hover:file:bg-violet-200 dark:file:bg-violet-900/40 dark:file:text-violet-300"
          />

          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <>
                <RefreshCw size={17} className="animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={17} />
                Upload PDF
              </>
            )}
          </button>
        </div>

        {selectedFile && (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Selected: {selectedFile.name}
          </p>
        )}

        {message && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
            <CheckCircle size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

      </section>

      {/* Library heading and search */}
      <section>

        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Your Research Papers
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {papers.length} papers in your library
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
            <Search size={18} className="text-slate-400" />

            <input
              type="text"
              placeholder="Search papers..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white sm:w-52"
            />

            <button
              onClick={loadPapers}
              title="Refresh library"
              className="text-slate-400 hover:text-violet-600"
            >
              <RefreshCw size={17} />
            </button>
          </div>

        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
            <RefreshCw size={25} className="mx-auto animate-spin text-violet-600" />
            <p className="mt-3 text-sm text-slate-500">
              Loading research papers...
            </p>
          </div>
        )}

        {/* Paper list */}
        {!loading && !error && (
          <div className="space-y-4">

            {filteredPapers.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
                <BookOpen size={35} className="mx-auto text-slate-400" />

                <h3 className="mt-3 font-semibold text-slate-800 dark:text-white">
                  No research papers found
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Upload a PDF or try another search term.
                </p>
              </div>
            ) : (
              filteredPapers.map((paper) => (
                <div
                  key={paper.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-200 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950 dark:hover:border-violet-900"
                >

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                    <FileText size={23} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {paper.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {paper.authors || "Author information unavailable"}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} />
                        {paper.publication_year || "Year unavailable"}
                      </span>

                      <span>
                        {paper.extracted_characters.toLocaleString()} characters
                      </span>
                    </div>

                  </div>

                  <div className="flex shrink-0 items-center gap-2">

                    <button
                      onClick={() => handleViewPaper(paper.id)}
                      className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm font-medium text-violet-700 hover:bg-violet-100 dark:bg-violet-900/30 dark:text-violet-300"
                    >
                      <Eye size={16} />
                      View
                    </button>

                    <button
                      onClick={() => handleDeletePaper(paper.id)}
                      disabled={deletingId === paper.id}
                      title="Delete paper"
                      className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-50 dark:bg-red-950/30 dark:text-red-400"
                    >
                      {deletingId === paper.id ? (
                        <RefreshCw size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>

                  </div>

                </div>
              ))
            )}

          </div>
        )}

      </section>

      {/* Paper details modal */}
      {selectedPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl dark:bg-slate-950">

            <div className="flex items-start justify-between border-b border-slate-200 p-5 dark:border-slate-800">

              <div className="min-w-0 pr-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedPaper.title}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {selectedPaper.filename}
                </p>
              </div>

              <button
                onClick={() => setSelectedPaper(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>

            </div>

            <div className="overflow-y-auto p-5">

              <div className="mb-5 grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">Authors</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedPaper.authors || "Not available"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">Publication Year</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedPaper.publication_year || "Not available"}
                  </p>
                </div>

              </div>

              <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <BookOpen size={18} />
                Extracted Paper Text
              </h3>

              <div className="max-h-[45vh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-5 text-sm leading-7 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {selectedPaper.extracted_text || "No extracted text available."}
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
