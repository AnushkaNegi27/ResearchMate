
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

const API_BASE = "http://127.0.0.1:8000";

function LiteratureReview() {
  const [papers, setPapers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [review, setReview] = useState("");
  const [reviewedPapers, setReviewedPapers] = useState([]);
  const [sources, setSources] = useState([]);
  const [selectedSource, setSelectedSource] = useState(null);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  const reviewRef = useRef(null);

  // --------------------------------------------------
  // 1. LOAD UPLOADED PAPERS
  // --------------------------------------------------

  useEffect(() => {
    fetchPapers();
  }, []);

  const fetchPapers = async () => {
    try {
      setFetching(true);
      setError("");

      const response = await fetch(`${API_BASE}/papers/`);

      if (!response.ok) {
        throw new Error("Unable to load research papers.");
      }

      const data = await response.json();
      setPapers(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setFetching(false);
    }
  };

  // --------------------------------------------------
  // 2. SELECT OR UNSELECT PAPERS
  // --------------------------------------------------

  const togglePaper = (paperId) => {
    setSelectedIds((previous) => {
      if (previous.includes(paperId)) {
        return previous.filter((id) => id !== paperId);
      }

      if (previous.length >= 5) {
        setError("You can select a maximum of 5 papers.");
        return previous;
      }

      setError("");
      return [...previous, paperId];
    });
  };

  // --------------------------------------------------
  // 3. GENERATE LITERATURE REVIEW
  // --------------------------------------------------

  const generateReview = async () => {
    if (selectedIds.length < 2) {
      setError("Please select at least 2 research papers.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      setReview("");
      setReviewedPapers([]);
      setSources([]);
      setSelectedSource(null);

      const response = await fetch(
        `${API_BASE}/literature-review/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            paper_ids: selectedIds,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to generate literature review."
        );
      }

      if (!data.success || !data.literature_review) {
        throw new Error(
          "The API returned an empty literature review."
        );
      }

      setReview(data.literature_review);
      setReviewedPapers(data.reviewed_papers || []);
      setSources(data.sources || []);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // 4. OPEN SOURCE EXCERPT
  // --------------------------------------------------

  const openSource = (sourceId) => {
    const source = sources.find(
      (item) => item.source_id === sourceId
    );

    if (source) {
      setSelectedSource(source);

      // Scroll to source details after opening
      setTimeout(() => {
        document
          .getElementById("citation-source-details")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
      }, 100);
    }
  };

  // --------------------------------------------------
  // 5. PREPARE CLICKABLE CITATIONS
  // --------------------------------------------------

  const formattedReview = review.replace(
    /\[((?:S\d+)(?:\s*,\s*S\d+)*)\]/g,
    (match, citationGroup) => {
      const citationIds = citationGroup
        .split(",")
        .map((id) => id.trim());

      return citationIds
        .map((sourceId) => {
          const exists = sources.some(
            (source) => source.source_id === sourceId
          );

          if (!exists) {
            return sourceId;
          }

          return `[${sourceId}](#source-${sourceId})`;
        })
        .join(", ");
    }
  );

  // --------------------------------------------------
  // 6. DOWNLOAD REVIEW AS PDF
  // --------------------------------------------------

  const downloadPDF = async () => {
    if (!reviewRef.current) return;

    try {
      setError("");

      const element = reviewRef.current;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const pdf = new jsPDF("p", "mm", "a4");

      const margin = 12;
      const pageWidth = 210;
      const pageHeight = 297;

      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;

      const pixelsPerMM = canvas.width / contentWidth;

      const pageSliceHeight = Math.floor(
        contentHeight * pixelsPerMM
      );

      let y = 0;
      let pageNumber = 0;

      while (y < canvas.height) {
        const sliceHeight = Math.min(
          pageSliceHeight,
          canvas.height - y
        );

        const pageCanvas = document.createElement("canvas");

        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;

        const context = pageCanvas.getContext("2d");

        context.drawImage(
          canvas,
          0,
          y,
          canvas.width,
          sliceHeight,
          0,
          0,
          canvas.width,
          sliceHeight
        );

        const imageData = pageCanvas.toDataURL(
          "image/jpeg",
          0.95
        );

        const imageHeight = sliceHeight / pixelsPerMM;

        if (pageNumber > 0) {
          pdf.addPage();
        }

        pdf.addImage(
          imageData,
          "JPEG",
          margin,
          margin,
          contentWidth,
          imageHeight
        );

        y += sliceHeight;
        pageNumber += 1;
      }

      pdf.save("ResearchMate-Literature-Review.pdf");

    } catch (err) {
      setError("Unable to download PDF. Please try again.");
    }
  };

  // --------------------------------------------------
  // 7. RENDER PAGE
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div>
        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-indigo-100 p-3 dark:bg-indigo-500/10">
            <span className="text-2xl">📚</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Literature Review
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Generate an AI-powered literature review from multiple research papers.
            </p>
          </div>

        </div>
      </div>

      {/* PAPER SELECTION */}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Select Research Papers
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Select between 2 and 5 papers for your review.
            </p>
          </div>

          <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            {selectedIds.length}/5 selected
          </span>

        </div>

        {fetching ? (
          <div className="py-12 text-center text-slate-500">
            Loading research papers...
          </div>
        ) : papers.length === 0 ? (
          <div className="py-12 text-center">

            <p className="font-medium text-slate-700 dark:text-slate-200">
              No research papers found.
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Upload papers in your Research Library first.
            </p>

          </div>
        ) : (
          <div className="mt-5 grid gap-3">

            {papers.map((paper) => {
              const selected = selectedIds.includes(paper.id);

              return (
                <button
                  key={paper.id}
                  type="button"
                  onClick={() => togglePaper(paper.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-500/10"
                      : "border-slate-200 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-500"
                  }`}
                >

                  <input
                    type="checkbox"
                    checked={selected}
                    readOnly
                    className="mt-1 h-4 w-4 accent-indigo-600"
                  />

                  <div className="min-w-0 flex-1">

                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {paper.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {paper.authors || "Authors not available"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">

                      <span>
                        Year: {paper.publication_year || "Not available"}
                      </span>

                      <span>
                        Paper ID: {paper.id}
                      </span>

                    </div>
                  </div>

                  {selected && (
                    <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                      Selected
                    </span>
                  )}

                </button>
              );
            })}

          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">

          <button
            onClick={generateReview}
            disabled={loading || fetching || papers.length < 2}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Generating Literature Review..."
              : "✨ Generate Literature Review"}
          </button>

          <button
            onClick={() => {
              setSelectedIds([]);
              setError("");
            }}
            disabled={loading}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            Clear Selection
          </button>

          <button
            onClick={fetchPapers}
            disabled={fetching || loading}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            ↻ Refresh Papers
          </button>

        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}

      </div>

      {/* LOADING STATE */}

      {loading && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-8 text-center dark:border-indigo-500/20 dark:bg-indigo-500/5">

          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />

          <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
            Generating your literature review
          </h3>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            AI is analyzing the selected research papers. This may take a little time.
          </p>

        </div>
      )}

      {/* GENERATED REVIEW */}

      {review && !loading && (
        <div className="space-y-4">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Generated Literature Review
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Based on {reviewedPapers.length} selected research papers.
              </p>
            </div>

            <button
              onClick={downloadPDF}
              className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              ↓ Download PDF
            </button>

          </div>

          {/* PAPERS INCLUDED */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">

            <h3 className="font-semibold text-slate-900 dark:text-white">
              Papers Included
            </h3>

            <div className="mt-3 space-y-2">

              {reviewedPapers.map((paper) => (
                <div
                  key={paper.id}
                  className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900"
                >

                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {paper.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {paper.authors || "Authors not available"} ·{" "}
                    {paper.publication_year || "Year not available"}
                  </p>

                </div>
              ))}

            </div>

          </div>

          {/* REVIEW CONTENT */}

          <div
            ref={reviewRef}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 md:p-10"
          >

            <div className="mb-8 border-b border-slate-200 pb-5 dark:border-slate-800">

              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                ResearchMate AI
              </p>

              <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                Literature Review
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                AI-generated review based on the selected research papers.
              </p>

            </div>

            <article className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-bold prose-h2:mt-8 prose-h2:text-xl prose-h3:mt-6 prose-h3:text-lg prose-p:leading-7 prose-li:leading-7 prose-table:text-sm">

              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ href, children }) => {
                    if (href?.startsWith("#source-")) {
                      const sourceId = href.replace("#source-", "");

                      return (
                        <button
                          type="button"
                          onClick={() => openSource(sourceId)}
                          className="mx-0.5 inline rounded-md bg-indigo-50 px-1.5 py-0.5 text-sm font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                          title={`View source ${sourceId}`}
                        >
                          {children}
                        </button>
                      );
                    }

                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {formattedReview}
              </ReactMarkdown>

            </article>

          </div>

          {/* CLICKABLE SOURCE DETAILS */}

          {selectedSource && (
            <div
              id="citation-source-details"
              className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm dark:border-indigo-500/30 dark:bg-slate-950"
            >

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Citation Source
                  </p>

                  <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {selectedSource.source_id} — {selectedSource.title}
                  </h3>
                </div>

                <button
                  onClick={() => setSelectedSource(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  Close
                </button>

              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500 dark:text-slate-400">

                <span>
                  Authors: {selectedSource.authors || "Not available"}
                </span>

                <span>
                  Year: {selectedSource.publication_year || "Not available"}
                </span>

                <span>
                  Paper ID: {selectedSource.paper_id}
                </span>

                <span>
                  Chunk: {selectedSource.chunk_index + 1}
                </span>

              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-900">

                <h4 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Original Paper Excerpt
                </h4>

                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700 dark:text-slate-300">
                  {selectedSource.excerpt}
                </p>

              </div>

              <p className="mt-3 text-xs text-slate-500">
                This excerpt is taken from the extracted text of the uploaded paper.
              </p>

            </div>
          )}

          {/* SOURCE SUMMARY */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">

            <h3 className="font-semibold text-slate-900 dark:text-white">
              Citation Information
            </h3>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {sources.length} source excerpts were created from your selected papers.
              Click any citation in the literature review to inspect its original excerpt.
            </p>

          </div>

        </div>
      )}

    </div>
  );
}

export default LiteratureReview;
