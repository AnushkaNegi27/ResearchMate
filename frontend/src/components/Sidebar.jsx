
import {
  LayoutDashboard,
  Library,
  Search,
  MessageSquare,
  GitCompareArrows,
  FileText,
  Lightbulb,
  Sparkles,
  Settings,
  BookOpen,
} from "lucide-react";

const menuItems = [
  {
    title: "OVERVIEW",
    items: [
      { name: "Dashboard", icon: LayoutDashboard },
      { name: "Research Library", icon: Library },
      { name: "Semantic Search", icon: Search },
    ],
  },
  {
    title: "AI RESEARCH TOOLS",
    items: [
      { name: "AI Assistant", icon: MessageSquare },
      { name: "Paper Comparison", icon: GitCompareArrows },
      { name: "Literature Review", icon: FileText },
      { name: "Research Gaps", icon: Lightbulb },
      { name: "Recommendations", icon: Sparkles },
    ],
  },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
          <BookOpen size={22} />
        </div>

        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            ResearchMate
          </h1>
          <p className="text-xs text-slate-500">
            Research Intelligence
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-7">
        {menuItems.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-slate-400">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.name;

                return (
                  <button
                    key={item.name}
                    onClick={() => setActivePage(item.name)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
                    }`}
                  >
                    <Icon size={18} />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 dark:text-slate-400">
          <Settings size={18} />
          Settings
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">
            R
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-white">
              Researcher
            </p>
            <p className="text-xs text-slate-500">
              Personal workspace
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
