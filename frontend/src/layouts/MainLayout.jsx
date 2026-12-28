
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function MainLayout({
  children,
  darkMode,
  setDarkMode,
  activePage,
  setActivePage,
}) {
  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">

        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
        />

        <div className="min-w-0 flex-1">
          <Header
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />

          <main className="p-6 md:p-8">
            {children}
          </main>
        </div>

      </div>
    </div>
  );
}
