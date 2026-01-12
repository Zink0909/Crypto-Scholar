import React, { useMemo, useState } from "react";
import Header from "./components/Header.jsx";
import PrimaryNav from "./components/PrimaryNav.jsx";

import PapersPage from "./pages/Papers.jsx";
import AuthorsPage from "./pages/Authors.jsx";
import TopicsPage from "./pages/Topics.jsx";
import DashboardPage from "./pages/Dashboard.jsx";

function Footer() {
  return (
    <footer className="mt-24 bg-white border-t border-[color:var(--border)] py-16">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col items-center text-center">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 bg-slate-900 rounded-xl" />
          <span className="font-black text-xl tracking-tighter uppercase">ScholarCrypto</span>
        </div>
        <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.3em] mb-8">
          Curated crypto research · UTD24 & Econ Top 5
        </p>
        <div className="flex items-center gap-10 text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">
          <span>Powered by SerpAPI</span>
          <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
          <span>Auto-Updated</span>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const [active, setActive] = useState("papers");

  const Page = useMemo(() => {
    switch (active) {
      case "authors":
        return <AuthorsPage />;
      case "topics":
        return <TopicsPage />;
      case "dashboard":
        return <DashboardPage />;
      case "papers":
      default:
        return <PapersPage />;
    }
  }, [active]);

  return (
    <div className="min-h-screen selection:bg-blue-100 selection:text-blue-900">
      <Header />

      {/* App shell */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-6">
        {/* Mobile: horizontal nav; Desktop: vertical nav */}
        <div className="flex flex-col lg:flex-row gap-6 items-stretch">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <PrimaryNav active={active} onChange={setActive} />
          </div>

          <div className="flex-1 min-w-0">
            {Page}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
