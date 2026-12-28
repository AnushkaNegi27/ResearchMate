
import { TrendingUp } from "lucide-react";

export default function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
          <TrendingUp size={14} /> +12%
        </span>
      </div>

      <p className="mt-5 text-sm text-slate-500">{title}</p>
      <h3 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
        {value}
      </h3>
      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}
