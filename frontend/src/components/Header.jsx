
import { Search, Bell, Sun, Moon } from "lucide-react";

export default function Header({ darkMode, setDarkMode }) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8 dark:border-slate-800 dark:bg-slate-950">
      <div>
        <p className="text-sm text-slate-500">Workspace / Overview</p>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Dashboard
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 md:flex dark:border-slate-700">
          <Search size={17} className="text-slate-400" />
          <input
            placeholder="Search research..."
            className="w-44 bg-transparent text-sm outline-none dark:text-white"
          />
          <span className="text-xs text-slate-400">⌘ K</span>
        </div>

        <button className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <Bell size={19} />
        </button>

        <button
          onClick={() => setDarkMode(!darkMode)}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  );
}
