import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown, X } from "lucide-react";

/**
 * SearchSelect
 * - user types to filter options (case-insensitive contains)
 * - user MUST click an option to select (prevents accidental multi-author merge)
 */
export default function SearchSelect({
  label,
  placeholder = "Search…",
  options = [],
  value,
  onChange,
  suggested = [],
  maxResults = 12,
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = query
      ? options.filter((x) => String(x).toLowerCase().includes(query))
      : (suggested.length ? suggested : options);
    return list.slice(0, maxResults);
  }, [q, options, suggested, maxResults]);

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)] mb-2">
        {label}
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 bg-white border border-[color:var(--border2)] rounded-2xl px-3 py-2.5 hover:bg-slate-50 transition"
      >
        <div className="min-w-0 text-left">
          <div className="text-[12px] font-bold text-[color:var(--text)] truncate">
            {value || "Select…"}
          </div>
          <div className="text-[11px] font-semibold text-[color:var(--muted)] truncate">
            Click to change
          </div>
        </div>
        <ChevronDown size={18} className="text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full bg-white border border-[color:var(--border)] rounded-3xl shadow-lg overflow-hidden">
          <div className="p-3 border-b border-[color:var(--border2)]">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 w-4 h-4" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-9 pr-9 py-2 rounded-2xl border border-[color:var(--border2)] text-[12px] font-semibold focus:outline-none focus:ring-4 focus:ring-black/5"
                onFocus={() => setOpen(true)}
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-xl hover:bg-slate-100"
                  title="Clear"
                >
                  <X size={14} className="text-slate-400" />
                </button>
              )}
            </div>

            <div className="mt-2 text-[11px] font-semibold text-[color:var(--muted)]">
              {q.trim() ? "Matches" : (suggested.length ? "Suggested" : "All")}
              <span className="text-[color:var(--muted2)]"> · click to select</span>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto custom-scrollbar p-2">
            {filtered.length ? (
              filtered.map((opt) => {
                const active = opt === value;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                      setQ("");
                    }}
                    className={[
                      "w-full text-left px-4 py-3 rounded-2xl border transition",
                      active
                        ? "bg-slate-50 border-[color:var(--border)] text-[color:var(--text)]"
                        : "bg-white border-transparent hover:bg-slate-50 hover:border-[color:var(--border2)] text-[color:var(--muted)]",
                    ].join(" ")}
                  >
                    <div className="text-[12px] font-bold truncate">{opt}</div>
                  </button>
                );
              })
            ) : (
              <div className="p-6 text-center text-[12px] font-semibold text-[color:var(--muted)]">
                No matches. Try another query.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
