
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

import {
  FileText,
  GitCompareArrows,
  Loader2,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Sparkles,
  X,
  Download,
} from "lucide-react";

import api, { fetchPapers } from "../services/api";


export default function PaperComparison() {
  const [papers, setPapers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [comparison, setComparison] = useState("");
  const [comparedPapers, setComparedPapers] = useState([]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reportRef = useRef(null);


  // --------------------------------------------------
  // NORMALIZE MARKDOWN
  // --------------------------------------------------

  const normalizeMarkdown = (text) => {
    if (!text) return "";

    return text
      .replace(/\\\|/g, "|")
      .replace(/\r\n/g, "\n");
  };


  // --------------------------------------------------
  // LOAD PAPERS
  // --------------------------------------------------

  const loadPapers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchPapers();
      setPapers(data);

    } catch (err) {
      console.error("Paper loading error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load research papers. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadPapers();
  }, []);


  // --------------------------------------------------
  // SELECT / DESELECT PAPERS
  // --------------------------------------------------

  const handlePaperSelection = (paperId) => {
    setError("");
    setSuccess("");
    setComparison("");
    setComparedPapers([]);

    setSelectedIds((prev) => {
      if (prev.includes(paperId)) {
        return prev.filter((id) => id !== paperId);
      }

      if (prev.length >= 5) {
        setError("You can select a maximum of 5 papers.");
        return prev;
      }

      return [...prev, paperId];
    });
  };


  // --------------------------------------------------
  // GENERATE COMPARISON
  // --------------------------------------------------

  const handleCompare = async () => {
    if (selectedIds.length < 2) {
      setError("Please select at least 2 research papers.");
      return;
    }

    try {
      setComparing(true);
      setError("");
      setSuccess("");
      setComparison("");
      setComparedPapers([]);

      const response = await api.post("/comparison/", {
        paper_ids: selectedIds,
      });

      if (response.data.success) {
        setComparison(
          normalizeMarkdown(response.data.comparison)
        );

        setComparedPapers(
          response.data.compared_papers || []
        );

        setSuccess(
          "Research paper comparison generated successfully!"
        );
      }

    } catch (err) {
      console.error("Comparison error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to generate comparison. Please try again."
      );

    } finally {
      setComparing(false);
    }
  };


  // --------------------------------------------------
  // DOWNLOAD COMPARISON AS PDF
  // --------------------------------------------------

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;

    try {
      setDownloading(true);
      setError("");
      setSuccess("");

      // Wait for fonts to load
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const element = reportRef.current;

      const captureWidth = Math.max(
        element.scrollWidth,
        element.getBoundingClientRect().width
      );

      // Render report using html2canvas-pro
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: captureWidth,
        width: captureWidth,

        onclone: (clonedDocument) => {
          const report = clonedDocument.querySelector(
            "[data-pdf-report]"
          );

          if (!report) return;

          // Set fixed report dimensions
          report.style.setProperty(
            "width",
            `${captureWidth}px`,
            "important"
          );

          report.style.setProperty(
            "max-width",
            "none",
            "important"
          );

          report.style.setProperty(
            "height",
            "auto",
            "important"
          );

          report.style.setProperty(
            "overflow",
            "visible",
            "important"
          );

          report.style.setProperty(
            "background",
            "#ffffff",
            "important"
          );

          report.style.setProperty(
            "color",
            "#334155",
            "important"
          );

          report.style.setProperty(
            "box-shadow",
            "none",
            "important"
          );

          // PDF-friendly CSS
          const style = clonedDocument.createElement("style");

          style.textContent = `
            [data-pdf-report],
            [data-pdf-report] * {
              color: #334155 !important;
              background-color: transparent !important;
              border-color: #cbd5e1 !important;
              box-shadow: none !important;
              text-shadow: none !important;
              -webkit-text-fill-color: #334155 !important;
            }

            [data-pdf-report] {
              background-color: #ffffff !important;
            }

            [data-pdf-report] h1,
            [data-pdf-report] h2,
            [data-pdf-report] h3,
            [data-pdf-report] strong,
            [data-pdf-report] th {
              color: #0f172a !important;
              -webkit-text-fill-color: #0f172a !important;
            }

            [data-pdf-report] th {
              background-color: #e2e8f0 !important;
            }

            [data-pdf-report] table {
              width: 100% !important;
              table-layout: auto !important;
            }

            [data-pdf-report] th,
            [data-pdf-report] td {
              overflow-wrap: anywhere !important;
              word-break: normal !important;
            }

            [data-pdf-report] h1,
            [data-pdf-report] h2,
            [data-pdf-report] h3,
            [data-pdf-report] p,
            [data-pdf-report] li,
            [data-pdf-report] tr {
              break-inside: avoid !important;
            }

            [data-pdf-report] [class*="rounded-lg"] {
              overflow-wrap: anywhere !important;
              word-break: normal !important;
            }
          `;

          clonedDocument.head.appendChild(style);

          // Remove horizontal scroll clipping
          report.querySelectorAll(".overflow-x-auto").forEach(
            (node) => {
              node.style.setProperty(
                "overflow",
                "visible",
                "important"
              );

              node.style.setProperty(
                "width",
                "100%",
                "important"
              );
            }
          );

          // Improve long paper title wrapping
          report.querySelectorAll("span").forEach((node) => {
            if (node.textContent?.trim()) {
              node.style.setProperty(
                "overflow-wrap",
                "anywhere",
                "important"
              );

              node.style.setProperty(
                "word-break",
                "normal",
                "important"
              );
            }
          });
        },
      });

      if (!canvas.width || !canvas.height) {
        throw new Error(
          "The comparison report could not be rendered."
        );
      }


      // Create A4 landscape PDF
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = 297;
      const pageHeight = 210;

      const margin = 10;

      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;

      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;


      // Calculate exact pixel height for each PDF page
      const pageSliceHeight = Math.floor(
        (contentHeight / contentWidth) * canvasWidth
      );

      const totalPages = Math.ceil(
        canvasHeight / pageSliceHeight
      );


      // Create PDF pages without stretching the final page
      for (
        let pageIndex = 0;
        pageIndex < totalPages;
        pageIndex += 1
      ) {

        if (pageIndex > 0) {
          pdf.addPage();
        }

        const sourceY = pageIndex * pageSliceHeight;

        const sliceHeight = Math.min(
          pageSliceHeight,
          canvasHeight - sourceY
        );

        const pageCanvas = document.createElement("canvas");

        pageCanvas.width = canvasWidth;
        pageCanvas.height = sliceHeight;

        const context = pageCanvas.getContext("2d");

        if (!context) {
          throw new Error(
            "Unable to prepare a PDF page."
          );
        }

        context.fillStyle = "#ffffff";

        context.fillRect(
          0,
          0,
          pageCanvas.width,
          pageCanvas.height
        );

        context.drawImage(
          canvas,
          0,
          sourceY,
          canvasWidth,
          sliceHeight,
          0,
          0,
          canvasWidth,
          sliceHeight
        );

        const imageData = pageCanvas.toDataURL(
          "image/png"
        );

        // Preserve the image's actual aspect ratio
        const renderedHeight =
          (sliceHeight / canvasWidth) * contentWidth;

        pdf.addImage(
          imageData,
          "PNG",
          margin,
          margin,
          contentWidth,
          renderedHeight,
          undefined,
          "FAST"
        );

        // Release temporary canvas memory
        pageCanvas.width = 0;
        pageCanvas.height = 0;
      }

      pdf.save(
        "ResearchMate_Paper_Comparison.pdf"
      );

      setSuccess(
        "PDF downloaded successfully!"
      );

    } catch (err) {
      console.error("PDF download error:", err);

      setError(
        `Unable to download PDF: ${
          err.message || "Please try again."
        }`
      );

    } finally {
      setDownloading(false);
    }
  };


  // --------------------------------------------------
  // CLEAR SELECTION
  // --------------------------------------------------

  const handleClear = () => {
    setSelectedIds([]);
    setComparison("");
    setComparedPapers([]);
    setError("");
    setSuccess("");
  };


  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="mx-auto max-w-7xl space-y-7">

      {/* PAGE HEADER */}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Paper Comparison
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Compare multiple research papers using AI-powered analysis.
          </p>
        </div>

        <button
          onClick={loadPapers}
          disabled={loading || comparing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          Refresh Papers
        </button>

      </section>


      {/* STATISTICS */}

      <section className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <FileText
            className="mb-3 text-violet-600"
            size={23}
          />

          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {papers.length}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Available Papers
          </p>
        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <CheckCircle
            className="mb-3 text-emerald-600"
            size={23}
          />

          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {selectedIds.length}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Selected Papers
          </p>
        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <GitCompareArrows
            className="mb-3 text-blue-600"
            size={23}
          />

          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            2–5
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Comparison Range
          </p>
        </div>

      </section>


      {/* PAPER SELECTION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">

        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Select Research Papers
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose 2 to 5 papers that you want to compare.
            </p>
          </div>

          <span className="w-fit rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
            {selectedIds.length} / 5 Selected
          </span>

        </div>


        {/* LOADING */}

        {loading && (
          <div className="py-12 text-center">

            <Loader2
              size={30}
              className="mx-auto animate-spin text-violet-600"
            />

            <p className="mt-3 text-sm text-slate-500">
              Loading your research papers...
            </p>

          </div>
        )}


        {/* EMPTY LIBRARY */}

        {!loading && papers.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">

            <FileText
              size={35}
              className="mx-auto text-slate-400"
            />

            <h3 className="mt-3 font-semibold text-slate-800 dark:text-white">
              No research papers available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Upload research papers in your Research Library first.
            </p>

          </div>
        )}


        {/* PAPERS LIST */}

        {!loading && papers.length > 0 && (
          <div className="space-y-3">

            {papers.map((paper) => {
              const isSelected = selectedIds.includes(paper.id);

              return (
                <button
                  key={paper.id}
                  type="button"
                  onClick={() => handlePaperSelection(paper.id)}
                  disabled={comparing}
                  aria-pressed={isSelected}
                  className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-violet-500 bg-violet-50 dark:bg-violet-500/10"
                      : "border-slate-200 hover:border-violet-300 dark:border-slate-800 dark:hover:border-violet-700"
                  } disabled:opacity-70`}
                >

                  <div
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      isSelected
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {isSelected && (
                      <CheckCircle size={14} />
                    )}
                  </div>


                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                    <FileText size={21} />
                  </div>


                  <div className="min-w-0 flex-1">

                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {paper.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {paper.authors || "Author information unavailable"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">

                      <span>
                        Year: {paper.publication_year || "Unavailable"}
                      </span>

                      <span>
                        Paper ID: {paper.id}
                      </span>

                    </div>

                  </div>

                </button>
              );
            })}

          </div>
        )}


        {/* SELECTION ACTIONS */}

        {!loading && papers.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">

            <button
              onClick={handleClear}
              disabled={comparing || selectedIds.length === 0}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:text-slate-300"
            >
              <X size={16} />
              Clear Selection
            </button>


            <button
              onClick={handleCompare}
              disabled={selectedIds.length < 2 || comparing}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >

              {comparing ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                  Analyzing Papers...
                </>
              ) : (
                <>
                  <GitCompareArrows size={17} />
                  Compare Selected Papers
                </>
              )}

            </button>

          </div>
        )}

      </section>


      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-400">

          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0"
          />

          {error}

        </div>
      )}


      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">

          <CheckCircle size={19} />

          {success}

        </div>
      )}


      {/* COMPARISON RESULTS */}

      {comparison && (
        <section className="space-y-4">

          {/* DOWNLOAD BUTTON */}

          <div className="flex justify-end">

            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
            >

              {downloading ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                  Preparing PDF...
                </>
              ) : (
                <>
                  <Download size={17} />
                  Download Comparison PDF
                </>
              )}

            </button>

          </div>


          {/* PDF REPORT */}

          <div
            ref={reportRef}
            data-pdf-report
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
          >

            {/* REPORT HEADER */}

            <div className="border-b border-slate-200 p-6 dark:border-slate-800">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                  <Sparkles size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    ResearchMate - AI Paper Comparison Report
                  </h2>

                  <p className="text-sm text-slate-500">
                    AI-powered research analysis
                  </p>
                </div>

              </div>


              {/* SELECTED PAPERS */}

              <div className="mt-5 flex flex-wrap gap-2">

                {comparedPapers.map((paper) => (
                  <span
                    key={paper.paper_id}
                    className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
                  >
                    {paper.title}
                  </span>
                ))}

              </div>

            </div>


            {/* MARKDOWN CONTENT */}

            <div className="overflow-x-auto p-6">

              <div className="min-w-0 break-words text-sm leading-7 text-slate-700 dark:text-slate-300">

                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{

                    h1: ({ children }) => (
                      <h1 className="mb-4 mt-6 text-2xl font-bold text-slate-900 dark:text-white">
                        {children}
                      </h1>
                    ),

                    h2: ({ children }) => (
                      <h2 className="mb-3 mt-7 text-xl font-bold text-slate-900 dark:text-white">
                        {children}
                      </h2>
                    ),

                    h3: ({ children }) => (
                      <h3 className="mb-2 mt-5 text-lg font-semibold text-slate-900 dark:text-white">
                        {children}
                      </h3>
                    ),

                    p: ({ children }) => (
                      <p className="mb-3 leading-7">
                        {children}
                      </p>
                    ),

                    ul: ({ children }) => (
                      <ul className="mb-4 list-disc space-y-2 pl-6">
                        {children}
                      </ul>
                    ),

                    ol: ({ children }) => (
                      <ol className="mb-4 list-decimal space-y-2 pl-6">
                        {children}
                      </ol>
                    ),

                    li: ({ children }) => (
                      <li className="pl-1">
                        {children}
                      </li>
                    ),

                    strong: ({ children }) => (
                      <strong className="font-bold text-slate-900 dark:text-white">
                        {children}
                      </strong>
                    ),

                    em: ({ children }) => (
                      <em className="italic">
                        {children}
                      </em>
                    ),

                    blockquote: ({ children }) => (
                      <blockquote className="my-4 border-l-4 border-violet-500 pl-4 italic">
                        {children}
                      </blockquote>
                    ),

                    table: ({ children }) => (
                      <div className="my-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">

                        <table className="w-full min-w-[650px] border-collapse text-left text-sm">
                          {children}
                        </table>

                      </div>
                    ),

                    thead: ({ children }) => (
                      <thead className="bg-slate-100 dark:bg-slate-800">
                        {children}
                      </thead>
                    ),

                    tbody: ({ children }) => (
                      <tbody>{children}</tbody>
                    ),

                    tr: ({ children }) => (
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        {children}
                      </tr>
                    ),

                    th: ({ children }) => (
                      <th className="border-b border-slate-200 bg-slate-100 px-4 py-3 font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                        {children}
                      </th>
                    ),

                    td: ({ children }) => (
                      <td className="border-b border-slate-200 px-4 py-3 align-top dark:border-slate-800">
                        {children}
                      </td>
                    ),

                    code: ({ children }) => (
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-violet-700 dark:bg-slate-800 dark:text-violet-300">
                        {children}
                      </code>
                    ),

                    hr: () => (
                      <hr className="my-6 border-slate-200 dark:border-slate-800" />
                    ),

                  }}
                >
                  {comparison}
                </ReactMarkdown>

              </div>

            </div>


            {/* REPORT FOOTER */}

            <div className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-500 dark:border-slate-800">
              Generated by ResearchMate AI - AI-Powered Research Intelligence Platform
            </div>

          </div>

        </section>
      )}

    </div>
  );
}
