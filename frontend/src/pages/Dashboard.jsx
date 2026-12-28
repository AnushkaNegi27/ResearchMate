
import { useEffect, useState } from "react";
import { fetchPapers } from "../services/api";

import {
  FileText,
  Search,
  BookOpen,
  Sparkles,
  Upload,
  ArrowRight,
} from "lucide-react";

import StatCard from "../components/StatCard";
import RecentPapers from "../components/RecentPapers";

export default function Dashboard() {
  const [totalPapers, setTotalPapers] = useState(0);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const papers = await fetchPapers();
        setTotalPapers(papers.length);
      } catch (error) {
        console.error(
          "Failed to load dashboard stats:",
          error
        );
      }
    };

    loadStats();
  }, []);

  const stats = [
    {
      title: "Total Papers",
      value: String(totalPapers),
      subtitle: "Papers in your library",
      icon: FileText,
      color: "bg-violet-100 text-violet-700",
    },
    {
      title: "Research Topics",
      value: "12",
      subtitle: "Topics being explored",
      icon: Search,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Literature Reviews",
      value: "08",
      subtitle: "Reviews generated",
      icon: BookOpen,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "AI Insights",
      value: "34",
      subtitle: "Research insights discovered",
      icon: Sparkles,
      color: "bg-amber-100 text-amber-700",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 to-indigo-600 p-8 text-white shadow-lg">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 text-sm font-medium text-violet-200">
            YOUR RESEARCH WORKSPACE
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            Welcome to ResearchMate!
          </h1>

          <p className="mt-3 text-sm leading-6 text-violet-100 md:text-base">
            Explore research papers, discover meaningful connections,
            and accelerate your research journey with AI-powered insights.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-700">
              <Upload size={17} />
              Upload Papers
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white">
              <Sparkles size={17} />
              Explore AI Tools
            </div>
          </div>
        </div>

        <div className="absolute -right-12 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-indigo-300/20 blur-3xl" />
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Workspace Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            A quick look at your research activities
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Recent papers */}
      <RecentPapers />

      {/* Research suggestion */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-violet-100 bg-violet-50 p-6 sm:flex-row sm:items-center dark:border-violet-900/40 dark:bg-violet-950/30">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700 dark:bg-violet-900 dark:text-violet-300">
            <Sparkles size={23} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">
              Discover something new
            </h3>

            <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-400">
              Use AI-powered research tools to explore papers,
              compare findings, and identify potential research gaps.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-sm font-semibold text-violet-700 dark:text-violet-300">
          Explore research tools <ArrowRight size={17} />
        </div>
      </section>

    </div>
  );
}
