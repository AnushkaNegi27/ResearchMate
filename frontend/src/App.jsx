
import { useState } from "react";

import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import ResearchLibrary from "./pages/ResearchLibrary";
import SemanticSearch from "./pages/SemanticSearch";
import AIAssistant from "./pages/AIAssistant";
import PaperComparison from "./pages/PaperComparison";
import LiteratureReview from "./pages/LiteratureReview";

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return <Dashboard />;

      case "Research Library":
        return <ResearchLibrary />;

      case "Semantic Search":
        return <SemanticSearch />;

      case "AI Assistant":
        return <AIAssistant />;

      case "Paper Comparison":
        return <PaperComparison />;

      case "Literature Review":
        return <LiteratureReview />;

      default:
        return (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {activePage}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              This feature is coming soon.
            </p>
          </div>
        );
    }
  };

  return (
    <MainLayout
      darkMode={darkMode}
      setDarkMode={setDarkMode}
      activePage={activePage}
      setActivePage={setActivePage}
    >
      {renderPage()}
    </MainLayout>
  );
}

export default App;
