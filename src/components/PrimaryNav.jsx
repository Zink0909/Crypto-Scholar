import React from "react";
import { FileText, Users, Hash, BarChart3 } from "lucide-react";

const NAV = [
  { key: "papers", label: "Papers", icon: FileText },
  { key: "authors", label: "Authors", icon: Users },
  { key: "topics", label: "Topics", icon: Hash },
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
];

export default function PrimaryNav({ active, onChange }) {
  return (
    <nav className="w-full lg:w-64 bg-white border border-[color:var(--border)] rounded-3xl p-2 shadow-sm">
      {/* Mobile tabs */}
      <div className="lg:hidden grid grid-cols-4 gap-2">
        {NAV.map(({ key, label, icon: Icon }) => {
          const isActive = active === key;
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              className={[
                "h-11 rounded-2xl border text-[12px] font-black transition flex items-center justify-center gap-2",
                isActive
                  ? "bg-[color:var(--accent)] text-white border-[color:var(--accent)]"
                  : "bg-white text-[color:var(--muted)] border-[color:var(--border)] hover:bg-slate-50",
              ].join(" ")}
            >
              <Icon size={16} className={isActive ? "text-white" : "text-slate-400"} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop */}
      <div className="hidden lg:block">
        <div className="px-4 pt-3 pb-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
          Navigation
        </div>

        <div className="space-y-1 p-1">
          {NAV.map(({ key, label, icon: Icon }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                onClick={() => onChange(key)}
                className={[
                  "w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition",
                  isActive
                    ? "bg-slate-50 border-[color:var(--border)] text-[color:var(--text)]"
                    : "bg-white border-transparent text-[color:var(--muted)] hover:border-[color:var(--border)] hover:bg-slate-50",
                ].join(" ")}
              >
                <Icon size={16} className={isActive ? "text-[color:var(--text)]" : "text-slate-400"} />
                <span className="font-bold">{label}</span>
                {isActive && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-[color:var(--text)]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 px-4 py-3 rounded-2xl bg-white border border-[color:var(--border2)]">
          <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
            Mode
          </div>
          <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
            Read-only (curated)
          </div>
        </div>
      </div>
    </nav>
  );
}
