
import { useState } from "react";
import {
  Search,
  FileText,
  Loader2,
  Sparkles,
  CalendarDays,
  Users,
} from "lucide-react";
import api from "../services/api";

export default function SemanticSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!query.trim()) {
      setError("Please enter a research query.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(false);
    setResults([]);

    try {
      const response = await api.post("/search/", {
        query: query.trim(),
        top_k: 10,
      });

      setResults(response.data.results || []);
      setSearched(true);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to search research papers. Check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <div className="mb-3 flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
            <Search size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Semantic Search
            </h1>
            <p className="text-sm text-slate-500">
              Discover relevant knowledge across your research library.
            </p>
          </div>
        </div>
      </div>

      {/* Search form */}
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950"
      >
        <label
          htmlFor="semantic-query"
          className="mb-3 block text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          What would you like to research?
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="semantic-query"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Explain attention mechanisms in transformers"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Search size={18} />
            )}
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Search by concepts, methods, research questions, or topics.
        </p>
      </form>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Results */}
      {searched && !loading && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Search Results
            </h2>

            <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
              {results.length} matching chunks
            </span>
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
              <FileText
                size={32}
                className="mx-auto mb-3 text-slate-400"
              />
              <p className="text-slate-500">
                No matching content found.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {results.map((result, index) => (
                <article
                  key={`${result.paper_id}-${result.chunk_index}-${index}`}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-violet-300 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="rounded-xl bg-violet-100 p-3 text-violet-600 dark:bg-violet-500/10">
                        <FileText size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {result.title}
                        </h3>

                        <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Users size={14} />
                            {result.authors || "Unknown authors"}
                          </span>

                          <span className="flex items-center gap-1">
                            <CalendarDays size={14} />
                            {result.publication_year || "Year unavailable"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-emerald-50 px-3 py-2 text-center dark:bg-emerald-500/10">
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {(result.similarity * 100).toFixed(1)}%
                      </p>
                      <p className="text-[10px] text-emerald-600">
                        Similarity
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-violet-300">
                      <Sparkles size={14} />
                      Relevant Paper Excerpt
                    </div>

                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 dark:text-slate-300">
                      {result.text}
                    </p>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    Paper ID: {result.paper_id} · Chunk{" "}
                    {result.chunk_index + 1}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Initial empty state */}
      {!searched && !loading && !error && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-950">
          <Sparkles
            size={36}
            className="mx-auto mb-4 text-violet-500"
          />
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Explore your research knowledge
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Enter a query above to find semantically related
            content from your uploaded papers.
          </p>
        </div>
      )}
    </div>
  );
}
