import React, { useEffect, useMemo, useState } from "react";
import { papers } from "../data/papers";
import { ChevronRight, Search, Filter } from "lucide-react";
import PaperCard from "../components/PaperCard.jsx";

const PAPERS_DATABASE = papers;

export default function PapersPage() {
  const [selectedJournal, setSelectedJournal] = useState("All Journals");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedPaper, setExpandedPaper] = useState(null);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const journals = useMemo(() => {
    const list = [...new Set(PAPERS_DATABASE.map((p) => p.journal))].sort();
    return ["All Journals", ...list];
  }, []);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return PAPERS_DATABASE.filter((paper) => {
      const matchesJournal =
        selectedJournal === "All Journals" || paper.journal === selectedJournal;

      const title = String(paper.title || "").toLowerCase();

      // ✅ authors/keywords are now arrays in papers.ts; keep backward-compat just in case
      const authorsText = Array.isArray(paper.authors)
        ? paper.authors.join(" ")
        : String(paper.authors || "");
      const keywordsText = Array.isArray(paper.keywords)
        ? paper.keywords.join(" ")
        : String(paper.keywords || "");

      const authors = authorsText.toLowerCase();
      const keywords = keywordsText.toLowerCase();

      const id = String(paper.id || "").toLowerCase();

      const matchesSearch =
        !q ||
        title.includes(q) ||
        authors.includes(q) ||
        keywords.includes(q) ||
        id.includes(q);

      return matchesJournal && matchesSearch;
    });
  }, [selectedJournal, searchQuery]);

  useEffect(() => {
    setPage(1);
    setExpandedPaper(null);
  }, [selectedJournal, searchQuery]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredPapers.length / PAGE_SIZE)),
    [filteredPapers.length]
  );

  const pagePapers = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredPapers.slice(start, start + PAGE_SIZE);
  }, [filteredPapers, page]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        {/* Sidebar */}
        <aside className="w-full lg:w-80 flex-shrink-0">
          <div className="sticky top-24">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)] flex items-center gap-2">
                <Filter size={14} className="text-[color:var(--text)]" /> Journals
              </h2>
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                {journals.length - 1}
              </span>
            </div>

            <div className="bg-white border border-[color:var(--border)] rounded-3xl p-2 shadow-sm">
              <div className="space-y-1 max-h-[46vh] overflow-y-auto pr-2 custom-scrollbar">
                {journals.map((journal) => {
                  const active = selectedJournal === journal;
                  return (
                    <button
                      key={journal}
                      onClick={() => {
                        setSelectedJournal(journal);
                        setExpandedPaper(null);
                      }}
                      className={[
                        "w-full text-left px-4 py-3 rounded-2xl transition flex items-center justify-between border",
                        active
                          ? "bg-slate-50 text-[color:var(--text)] border-[color:var(--border)]"
                          : "bg-white text-[color:var(--muted)] border-transparent hover:bg-slate-50 hover:border-[color:var(--border2)]",
                      ].join(" ")}
                    >
                      <span className="truncate pr-4 text-[13px] font-semibold">
                        {journal}
                      </span>
                      <ChevronRight
                        size={14}
                        className={active ? "opacity-100" : "opacity-30"}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 p-4 rounded-2xl bg-white border border-[color:var(--border2)]">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                      Indexed
                    </div>
                    <div className="mt-1 text-2xl font-black tabular-nums text-[color:var(--text)]">
                      {PAPERS_DATABASE.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                      Filtered
                    </div>
                    <div className="mt-1 text-2xl font-black tabular-nums text-[color:var(--text)]">
                      {filteredPapers.length}
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-[12px] font-semibold text-[color:var(--muted)]">
                  Monthly citation refresh active.
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <section className="flex-1 min-w-0">
          {/* Top bar */}
          <div className="mb-6 lg:mb-7 bg-white border border-[color:var(--border)] rounded-3xl p-4 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
              <div className="relative group flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[color:var(--text)] transition-colors w-5 h-5" />
                <input
                  type="text"
                  placeholder={`Search title / author / keywords / doi...`}
                  className="w-full pl-11 pr-4 py-3.5 bg-white border border-[color:var(--border2)] rounded-2xl text-[14px] font-semibold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-[color:var(--border)] transition"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3">
                <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                  Showing{" "}
                  <span className="text-[color:var(--text)]">
                    {filteredPapers.length}
                  </span>
                </div>
                <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                  Page{" "}
                  <span className="text-[color:var(--text)]">{page}</span>/
                  <span className="text-[color:var(--text)]">{totalPages}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {pagePapers.length > 0 ? (
              pagePapers.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  expanded={expandedPaper === paper.id}
                  onToggle={() =>
                    setExpandedPaper(expandedPaper === paper.id ? null : paper.id)
                  }
                />
              ))
            ) : (
              <div className="py-20 text-center bg-white border border-dashed border-[color:var(--border)] rounded-3xl">
                <Search size={40} className="text-slate-200 mx-auto mb-6" />
                <h3 className="text-xl font-black text-[color:var(--text)] mb-2">
                  No results found
                </h3>
                <p className="text-[13px] text-[color:var(--muted)] font-semibold max-w-md mx-auto">
                  Try adjusting your search terms or select another journal.
                </p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {filteredPapers.length > 0 && (
            <div className="mt-8 flex flex-col items-center gap-3">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredPapers.length)} of{" "}
                {filteredPapers.length}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className={[
                    "px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.22em] border transition",
                    page === 1
                      ? "bg-slate-50 text-slate-300 border-[color:var(--border2)] cursor-not-allowed"
                      : "bg-white text-[color:var(--muted)] border-[color:var(--border)] hover:bg-slate-50 hover:text-[color:var(--text)]",
                  ].join(" ")}
                >
                  Prev
                </button>

                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages })
                    .slice(Math.max(0, page - 4), Math.min(totalPages, page + 3))
                    .map((_, idx) => {
                      const start = Math.max(1, page - 3);
                      const pageNum = start + idx;
                      if (pageNum > totalPages) return null;

                      const active = pageNum === page;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setPage(pageNum)}
                          className={[
                            "w-10 h-10 rounded-2xl text-[10px] font-black border transition",
                            active
                              ? "bg-[color:var(--accent)] text-white border-[color:var(--accent)]"
                              : "bg-white border-[color:var(--border)] text-[color:var(--muted)] hover:bg-slate-50",
                          ].join(" ")}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className={[
                    "px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.22em] border transition",
                    page === totalPages
                      ? "bg-slate-50 text-slate-300 border-[color:var(--border2)] cursor-not-allowed"
                      : "bg-white text-[color:var(--muted)] border-[color:var(--border)] hover:bg-slate-50 hover:text-[color:var(--text)]",
                  ].join(" ")}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
