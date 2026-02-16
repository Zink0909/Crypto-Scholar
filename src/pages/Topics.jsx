import React, { useMemo, useState } from "react";
import { papers } from "../data/papers";

function normalizeTopic(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  // collapse spaces, keep hyphens
  return s.replace(/\s+/g, " ").toLowerCase();
}

function displayTopic(norm) {
  // display in uppercase to match your existing visual style
  return String(norm || "").toUpperCase();
}

function paperHref(paper) {
  const url = paper?.url ? String(paper.url).trim() : "";
  if (url) return { href: url, external: true };

  const doi = paper?.doi ? String(paper.doi).trim() : "";
  if (doi) return { href: `https://doi.org/${doi}`, external: true };

  const title = paper?.title ? String(paper.title) : "";
  return { href: `/papers?search=${encodeURIComponent(title)}`, external: false };
}

export default function TopicsPage() {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("papers"); // papers | citations | name
  const [expandedTopic, setExpandedTopic] = useState(null);

  const topics = useMemo(() => {
    // topic -> { topicNorm, topicLabel, papers: [], papersCount, totalCitations }
    const map = new Map();

    for (const p of papers) {
      const kws = Array.isArray(p.keywords) ? p.keywords : [];
      for (const kw of kws) {
        const norm = normalizeTopic(kw);
        if (!norm) continue;

        if (!map.has(norm)) {
          map.set(norm, {
            topicNorm: norm,
            topicLabel: displayTopic(norm),
            papers: [],
            papersCount: 0,
            totalCitations: 0,
          });
        }

        const entry = map.get(norm);
        entry.papers.push(p);
        entry.papersCount += 1;

        const c = Number(p.citations);
        entry.totalCitations += Number.isFinite(c) ? c : 0;
      }
    }

    // de-dupe papers per topic (if keyword duplicates exist)
    for (const entry of map.values()) {
      const seen = new Set();
      entry.papers = entry.papers.filter((p) => {
        const key = String(p.id || p.doi || p.title || "").toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      entry.papersCount = entry.papers.length;
    }

    return Array.from(map.values());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    let arr = topics;
    if (q) {
      arr = arr.filter((t) => t.topicNorm.includes(q));
    }

    arr = [...arr].sort((a, b) => {
      if (sortBy === "citations") return b.totalCitations - a.totalCitations;
      if (sortBy === "name") return a.topicNorm.localeCompare(b.topicNorm);
      return b.papersCount - a.papersCount; // default papers
    });

    return arr;
  }, [topics, query, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-[color:var(--text)]">Topics</h1>
          <div className="mt-2 text-[13px] font-semibold text-[color:var(--muted)]">
            Keyword-driven topic layer (seed set). Designed to support future expansion.
          </div>
        </div>

        <div className="px-4 py-2 rounded-2xl border border-[color:var(--border)] bg-white text-[11px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
          # {topics.length} topics
        </div>
      </div>

      <div className="mt-6 bg-white border border-[color:var(--border)] rounded-3xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search topics..."
              className="w-full px-5 py-3.5 bg-white border border-[color:var(--border2)] rounded-2xl text-[14px] font-semibold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-[color:var(--border)] transition"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setExpandedTopic(null);
              }}
            />
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <select
              className="px-4 py-3 rounded-2xl border border-[color:var(--border2)] bg-white text-[12px] font-semibold text-[color:var(--text)]"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="papers">Rank: Papers</option>
              <option value="citations">Rank: Citations</option>
              <option value="name">Sort: A–Z</option>
            </select>

            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
              Showing <span className="text-[color:var(--text)]">{filtered.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((t) => {
          const isOpen = expandedTopic === t.topicNorm;

          return (
            <div
              key={t.topicNorm}
              className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm"
            >
              <button
                type="button"
                onClick={() => setExpandedTopic(isOpen ? null : t.topicNorm)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-lg font-black text-[color:var(--text)]">
                      {t.topicLabel}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
                      Total citations:{" "}
                      <span className="text-[color:var(--text)]">{t.totalCitations}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                      {t.papersCount} papers
                    </div>
                    <div className="mt-1 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                      Click to {isOpen ? "hide" : "expand"}
                    </div>
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="mt-4 border-t border-[color:var(--border2)] pt-4">
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)] mb-3">
                    Papers in this topic
                  </div>

                  <div className="space-y-2">
                    {t.papers
                      .slice()
                      .sort((a, b) => {
                        const ca = Number(a.citations);
                        const cb = Number(b.citations);
                        return (Number.isFinite(cb) ? cb : 0) - (Number.isFinite(ca) ? ca : 0);
                      })
                      .map((p) => {
                        const { href, external } = paperHref(p);
                        const c = Number(p.citations);
                        const citations = Number.isFinite(c) ? c : 0;
                        const year = p.year ? String(p.year) : "";
                        const journal = p.journal ? String(p.journal) : "";

                        return (
                          <div
                            key={String(p.id || p.doi || p.title)}
                            className="flex items-start justify-between gap-4 rounded-2xl border border-[color:var(--border2)] bg-white px-4 py-3"
                          >
                            <div className="min-w-0">
                              <a
                                href={href}
                                target={external ? "_blank" : undefined}
                                rel={external ? "noreferrer" : undefined}
                                className="block text-[13px] font-bold text-[color:var(--text)] hover:underline truncate"
                                title={p.title}
                              >
                                {p.title || "(untitled)"}
                              </a>
                              <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)] truncate">
                                {journal}{year ? (journal ? ` · ${year}` : year) : ""}
                              </div>
                            </div>

                            <div className="text-right flex-shrink-0">
                              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                                Citations
                              </div>
                              <div className="mt-1 text-[14px] font-black text-[color:var(--text)] tabular-nums">
                                {citations}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
