import React from "react";
import { Github } from "lucide-react";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[color:var(--border)] bg-[color:var(--panel)] backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl border border-[color:var(--border)] bg-white shadow-sm flex items-center justify-center">
            <div className="w-3.5 h-3.5 rounded-md bg-[color:var(--accent)]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-black text-[16px] tracking-tight truncate">
                ScholarCrypto
              </h1>
              <span className="hidden md:inline text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                Data · Research
              </span>
            </div>
            <p className="text-[11px] text-[color:var(--muted)] font-semibold truncate">
              UTD24 & Econ Top 5 · curated crypto research + analytics
            </p>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <div className="rounded-full border border-[color:var(--border)] bg-white px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted)]">
            Live dataset (SerpAPI)
          </div>

          <a
            href="https://github.com/"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[color:var(--border)] bg-white px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted)] hover:text-[color:var(--text)] hover:shadow-sm transition"
            title="GitHub"
          >
            <span className="inline-flex items-center gap-2">
              <Github size={14} />
              GitHub
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
