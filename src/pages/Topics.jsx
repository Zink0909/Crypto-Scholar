import React, { useMemo, useState } from "react";
import { papers } from "../data/papers";
import { Search, Hash } from "lucide-react";

export default function TopicsPage() {
  const [query, setQuery] = useState("");

  const topics = useMemo(() => {
    const map = new Map();
    for (const p of papers) {
      const kws = String(p.keywords || "")
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean);
      for (const k of kws) {
        const key = k.toLowerCase();
        const prev = map.get(key) || { topic: k, papers: 0, citations: 0 };
        prev.papers += 1;
        prev.citations += Number(p.citations || 0);
        map.set(key, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.papers - a.papers);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((t) => t.topic.toLowerCase().includes(q));
  }, [topics, query]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex items-start justify-between gap-6 mb-10">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-[color:var(--text)]">Topics</h2>
          <p className="mt-2 text-[color:var(--muted)] font-semibold">
            Keyword-driven topic layer (seed set). Designed to support future expansion.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-[color:var(--border)] rounded-full px-4 py-2 text-[11px] font-black text-[color:var(--muted)] uppercase tracking-widest">
          <Hash size={14} className="text-[color:var(--muted2)]" />
          {topics.length} topics
        </div>
      </div>

      <div className="relative group w-full mb-10">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[color:var(--text)] transition-colors w-5 h-5" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search topics..."
          className="w-full pl-14 pr-6 py-4 bg-white border border-[color:var(--border)] rounded-[1.5rem] text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-[color:var(--border)] transition-all shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.slice(0, 60).map((t) => (
          <div key={t.topic} className="bg-white border border-[color:var(--border)] rounded-[2rem] p-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div className="font-black text-[color:var(--text)] uppercase tracking-tight">{t.topic}</div>
              <div className="text-[10px] font-black text-[color:var(--muted2)] uppercase tracking-widest">
                {t.papers} papers
              </div>
            </div>
            <div className="mt-3 text-[color:var(--muted)] font-semibold">
              Total citations: <span className="font-black text-[color:var(--text)] tabular-nums">{t.citations}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
