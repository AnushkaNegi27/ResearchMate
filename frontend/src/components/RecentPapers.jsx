
import { useEffect, useState } from "react";
import { FileText, MoreHorizontal, ArrowUpRight } from "lucide-react";
import { fetchPapers } from "../services/api";

export default function RecentPapers() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPapers = async () => {
      try {
        const data = await fetchPapers();
        setPapers(data.slice(0, 5));
      } catch (err) {
        console.error("Error fetching papers:", err);
        setError("Unable to load research papers.");
      } finally {
        setLoading(false);
      }
    };

    loadPapers();
  }, []);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Recent Research Papers
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Your recently added research papers
          </p>
        </div>

        <button className="text-sm font-semibold text-violet-600 hover:text-violet-700">
          View all <ArrowUpRight size={15} className="inline" />
        </button>
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Loading research papers...
        </p>
      ) : error ? (
        <p className="py-6 text-center text-sm text-red-500">
          {error}
        </p>
      ) : papers.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No research papers uploaded yet.
        </p>
      ) : (
        <div className="space-y-4">
          {papers.map((paper) => (
            <div
              key={paper.id}
              className="flex items-center gap-4 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <FileText size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                  {paper.title}
                </h4>

                <p className="mt-1 text-xs text-slate-500">
                  {paper.authors || "Author information unavailable"}
                  {" · "}
                  {paper.publication_year || "Year unavailable"}
                </p>
              </div>

              <button
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                title="Paper options"
              >
                <MoreHorizontal size={20} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
