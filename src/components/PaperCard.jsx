import React from "react";
import { ExternalLink, BarChart3, Calendar, User, FileText } from "lucide-react";
import CitationTrendChart from "./CitationTrendChart.jsx";

export default function PaperCard({ paper, expanded, onToggle }) {
  // authors/keywords are now arrays in papers.ts; keep backward-compat just in case
  const authorsText = Array.isArray(paper.authors)
    ? paper.authors.filter(Boolean).join(", ")
    : String(paper.authors || "");

  const allKeywords = Array.isArray(paper.keywords)
    ? paper.keywords.filter(Boolean)
    : String(paper.keywords || "")
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean);

  const kws = allKeywords
    .map((x) => String(x).trim())
    .filter(Boolean)
    .slice(0, 6);

  return (
    <article
      className={[
        "paper-card bg-white border rounded-3xl overflow-hidden",
        expanded
          ? "border-[color:var(--accent)]/20 shadow-sm"
          : "border-[color:var(--border)] hover:border-[color:var(--accent)]/20",
      ].join(" ")}
    >
      <div className="p-6 sm:p-7 lg:p-8">
        <div className="flex items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2.5 py-1 rounded-full border border-[color:var(--border)] bg-white text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted)]">
                {paper.journal}
              </span>

              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[color:var(--border)] bg-white text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                <Calendar size={12} className="text-slate-400" /> {paper.year || "Released"}
              </span>

              {paper.area && (
                <span className="px-2.5 py-1 rounded-full border border-[color:var(--border)] bg-white text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                  {paper.area}
                </span>
              )}
            </div>

            <h3 className="text-[18px] sm:text-[20px] lg:text-[21px] font-black tracking-tight leading-snug text-[color:var(--text)]">
              {paper.title}
            </h3>

            <div className="mt-2.5 flex items-start gap-2.5">
              <User size={16} className="text-slate-300 mt-0.5 flex-shrink-0" />
              <p className="text-[13px] text-[color:var(--muted)] font-semibold leading-relaxed">
                {authorsText}
              </p>
            </div>

            {kws.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {kws.map((kw) => (
                  <span
                    key={kw}
                    className="text-[10px] px-2.5 py-1 rounded-full border border-[color:var(--border2)] bg-slate-50 text-[color:var(--muted)] font-black uppercase tracking-[0.18em]"
                  >
                    {kw}
                  </span>
                ))}
                {allKeywords.length > kws.length && (
                  <span className="text-[10px] px-2.5 py-1 rounded-full border border-[color:var(--border2)] bg-slate-50 text-[color:var(--muted)] font-black uppercase tracking-[0.18em]">
                    +more
                  </span>
                )}
              </div>
            )}
          </div>

          <a
            href={paper.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 rounded-2xl border border-[color:var(--border)] bg-white flex items-center justify-center text-slate-500 hover:text-[color:var(--text)] hover:shadow-sm transition flex-shrink-0"
            title="Open paper"
          >
            <ExternalLink size={18} />
          </a>
        </div>

        <div className="mt-5 pt-5 border-t border-[color:var(--border2)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-5">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                Citations
              </div>
              <div className="mt-1 text-3xl font-black tabular-nums text-[color:var(--text)]">
                {paper.citations}
              </div>
            </div>

            <button
              onClick={onToggle}
              className={[
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-[10px] font-black uppercase tracking-[0.22em] transition",
                expanded
                  ? "bg-[color:var(--accent)] text-white border-[color:var(--accent)] shadow-sm"
                  : "bg-white text-[color:var(--muted)] border-[color:var(--border)] hover:bg-slate-50 hover:text-[color:var(--text)]",
              ].join(" ")}
            >
              <BarChart3 size={16} />
              {expanded ? "Close" : "Trend"}
            </button>
          </div>

          <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
            <FileText size={14} className="text-slate-300" />
            <span className="truncate max-w-[360px]">ID: {paper.id}</span>
          </div>
        </div>

        {expanded && <CitationTrendChart paperId={paper.id} />}
      </div>
    </article>
  );
}
