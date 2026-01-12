import React, { useMemo, useState } from "react";
import { papers } from "../data/papers";
import { Search, Users } from "lucide-react";

function normalizeAuthorName(name) {
  return String(name || "").trim();
}

export default function AuthorsPage() {
  const [query, setQuery] = useState("");

  const authors = useMemo(() => {
    const map = new Map();
    for (const p of papers) {
      const raw = String(p.authors || "");
      const parts = raw.split(";").length > 1 ? raw.split(";") : raw.split(",");
      for (const part of parts) {
        const a = normalizeAuthorName(part);
        if (!a) continue;
        const prev = map.get(a) || { name: a, papers: 0, citations: 0 };
        prev.papers += 1;
        prev.citations += Number(p.citations || 0);
        map.set(a, prev);
      }
    }
    return Array.from(map.values()).sort((x, y) => y.citations - x.citations);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return authors;
    return authors.filter((a) => a.name.toLowerCase().includes(q));
  }, [authors, query]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex items-start justify-between gap-6 mb-10">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-[color:var(--text)]">Authors</h2>
          <p className="mt-2 text-[color:var(--muted)] font-semibold">
            Curated seed authors from UTD24 & Econ Top 5 crypto-related publications.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-[color:var(--border)] rounded-full px-4 py-2 text-[11px] font-black text-[color:var(--muted)] uppercase tracking-widest">
          <Users size={14} className="text-[color:var(--muted2)]" />
          {authors.length} tracked
        </div>
      </div>

      <div className="relative group w-full mb-10">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[color:var(--text)] transition-colors w-5 h-5" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search authors..."
          className="w-full pl-14 pr-6 py-4 bg-white border border-[color:var(--border)] rounded-[1.5rem] text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-[color:var(--border)] transition-all shadow-sm"
        />
      </div>

      <div className="bg-white border border-[color:var(--border)] rounded-[2.5rem] overflow-hidden shadow-sm">
        <div className="grid grid-cols-12 gap-0 px-6 py-4 border-b border-[color:var(--border)] text-[10px] font-black uppercase tracking-[0.25em] text-[color:var(--muted2)]">
          <div className="col-span-7">Author</div>
          <div className="col-span-2 text-right">Seed Papers</div>
          <div className="col-span-3 text-right">Total Citations</div>
        </div>

        {filtered.slice(0, 200).map((a) => (
          <div key={a.name} className="grid grid-cols-12 px-6 py-4 border-b border-[color:var(--border2)] hover:bg-slate-50/60 transition">
            <div className="col-span-7 font-bold text-slate-800">{a.name}</div>
            <div className="col-span-2 text-right font-black tabular-nums text-slate-600">{a.papers}</div>
            <div className="col-span-3 text-right font-black tabular-nums text-[color:var(--text)]">{a.citations}</div>
          </div>
        ))}
      </div>

      <p className="mt-6 text-[12px] text-[color:var(--muted2)] font-semibold">
        Note: This is a read-only curated portal. New papers are added by the maintainer via the dataset files.
      </p>
    </div>
  );
}
