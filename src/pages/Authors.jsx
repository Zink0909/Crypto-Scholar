import React, { useMemo, useState } from "react";
import { papers } from "../data/papers";

function getPaperLink(paper) {
  // Prefer a canonical external link if available.
  if (paper?.url) return String(paper.url);
  if (paper?.doi) return `https://doi.org/${String(paper.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}`;
  // Fallback: route to Papers page with a search query
  const title = paper?.title ? String(paper.title) : "";
  return `/papers?search=${encodeURIComponent(title)}`;
}

function toNumber(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

export default function AuthorsPage() {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("seedPapers"); // "seedPapers" | "totalCitations" | "name"
  const [expandedAuthor, setExpandedAuthor] = useState(null);

  const authorRows = useMemo(() => {
    const byAuthor = new Map();

    for (const p of papers) {
      const authorList = Array.isArray(p?.authors) ? p.authors : [];
      const citations = toNumber(p?.citations);

      for (const rawName of authorList) {
        const name = String(rawName || "").trim();
        if (!name) continue;

        if (!byAuthor.has(name)) {
          byAuthor.set(name, { name, seedPapers: 0, totalCitations: 0, papers: [] });
        }
        const row = byAuthor.get(name);
        row.seedPapers += 1;
        row.totalCitations += citations;
        row.papers.push({
          id: p?.id ?? "",
          title: p?.title ?? "",
          journal: p?.journal ?? "",
          year: p?.year ?? p?.publication_year ?? "",
          citations,
          url: getPaperLink(p),
        });
      }
    }

    // Build array
    const rows = Array.from(byAuthor.values());

    // Filter
    const q = query.trim().toLowerCase();
    const filtered = !q
      ? rows
      : rows.filter((r) => r.name.toLowerCase().includes(q));

    // Sort
    const sorted = filtered.sort((a, b) => {
      if (sortBy === "seedPapers") {
        if (b.seedPapers !== a.seedPapers) return b.seedPapers - a.seedPapers;
        if (b.totalCitations !== a.totalCitations) return b.totalCitations - a.totalCitations;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "totalCitations") {
        if (b.totalCitations !== a.totalCitations) return b.totalCitations - a.totalCitations;
        if (b.seedPapers !== a.seedPapers) return b.seedPapers - a.seedPapers;
        return a.name.localeCompare(b.name);
      }
      // name
      return a.name.localeCompare(b.name);
    });

    // Sort each author's paper list (useful when expanding)
    for (const r of sorted) {
      r.papers.sort((x, y) => {
        if (y.citations !== x.citations) return y.citations - x.citations;
        return String(x.title).localeCompare(String(y.title));
      });
    }

    return sorted;
  }, [query, sortBy]);

  const trackedCount = authorRows.length;

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black tracking-tight text-[color:var(--text)]">
            Authors
          </h1>
          <p className="mt-3 text-[15px] font-semibold text-[color:var(--muted)]">
            Curated seed authors from UTD24 &amp; Econ Top 5 crypto-related publications.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-[color:var(--border)] rounded-full px-4 py-2 shadow-sm">
          <span className="text-[12px] font-black uppercase tracking-[0.2em] text-[color:var(--muted2)]">
            {trackedCount} tracked
          </span>
        </div>
      </div>

      {/* Search + sort */}
      <div className="mt-8 bg-white border border-[color:var(--border)] rounded-3xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search authors..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setExpandedAuthor(null);
              }}
              className="w-full px-5 py-4 rounded-2xl border border-[color:var(--border2)] text-[14px] font-semibold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-[color:var(--border)] transition"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
              Sort
            </span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setExpandedAuthor(null);
              }}
              className="px-4 py-3 rounded-2xl border border-[color:var(--border2)] bg-white text-[12px] font-bold text-[color:var(--text)] focus:outline-none focus:ring-4 focus:ring-black/5"
            >
              <option value="seedPapers">Seed Papers</option>
              <option value="totalCitations">Total Citations</option>
              <option value="name">Name (A→Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="mt-8 bg-white border border-[color:var(--border)] rounded-3xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[color:var(--border2)]">
          <div className="grid grid-cols-12 gap-4 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
            <div className="col-span-7">Author</div>
            <div className="col-span-2 text-right">Seed Papers</div>
            <div className="col-span-3 text-right">Total Citations</div>
          </div>
        </div>

        <div>
          {authorRows.map((row) => {
            const isOpen = expandedAuthor === row.name;
            return (
              <div key={row.name} className="border-b border-[color:var(--border2)] last:border-b-0">
                <button
                  className="w-full text-left px-6 py-5 hover:bg-slate-50 transition"
                  onClick={() => setExpandedAuthor(isOpen ? null : row.name)}
                >
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-7">
                      <div className="text-[18px] font-black text-[color:var(--text)]">
                        {row.name}
                      </div>
                      <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
                        Click to {isOpen ? "hide" : "view"} papers
                      </div>
                    </div>
                    <div className="col-span-2 text-right">
                      <div className="text-[22px] font-black tabular-nums text-[color:var(--text)]">
                        {row.seedPapers}
                      </div>
                    </div>
                    <div className="col-span-3 text-right">
                      <div className="text-[22px] font-black tabular-nums text-[color:var(--text)]">
                        {row.totalCitations}
                      </div>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6">
                    <div className="rounded-2xl border border-[color:var(--border2)] bg-white overflow-hidden">
                      <div className="px-4 py-3 border-b border-[color:var(--border2)] text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                        Papers ({row.papers.length})
                      </div>

                      <div className="divide-y divide-[color:var(--border2)]">
                        {row.papers.map((p, idx) => (
                          <a
                            key={`${row.name}-${idx}-${p.id || p.title}`}
                            href={p.url}
                            target={p.url.startsWith("http") ? "_blank" : undefined}
                            rel={p.url.startsWith("http") ? "noreferrer" : undefined}
                            className="block px-4 py-3 hover:bg-slate-50 transition"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <div className="text-[13px] font-bold text-[color:var(--text)] truncate">
                                  {String(p.title || "").trim() || "(untitled)"}
                                </div>
                                <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
                                  {p.journal ? p.journal : "Unknown venue"}
                                  {p.year ? ` · ${p.year}` : ""}
                                </div>
                              </div>
                              <div className="flex-shrink-0 text-right">
                                <div className="text-[12px] font-black uppercase tracking-[0.2em] text-[color:var(--muted2)]">
                                  Citations
                                </div>
                                <div className="text-[16px] font-black tabular-nums text-[color:var(--text)]">
                                  {p.citations}
                                </div>
                              </div>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {authorRows.length === 0 && (
            <div className="px-6 py-16 text-center text-[13px] font-semibold text-[color:var(--muted)]">
              No authors found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
