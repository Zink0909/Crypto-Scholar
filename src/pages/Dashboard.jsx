import React, { useMemo, useState } from "react";
import { papers } from "../data/papers";
import { Database, TrendingUp, Calendar, Hash, Users, ExternalLink } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { CITATION_HISTORY } from "../data/history";
import SearchSelect from "../components/SearchSelect.jsx";
import { computePaperMetrics, topBy } from "../analytics";
import CitationTrendChart from "../components/CitationTrendChart.jsx";



function parseYearMonth(ym) {
  if (!ym) return null;
  const [y, m] = String(ym).split("-").map(Number);
  if (!Number.isFinite(y)) return null;
  return new Date(y, Number.isFinite(m) ? m - 1 : 0, 1);
}

function yearsSince(pubYear, dateObj) {
  if (!Number.isFinite(pubYear) || !(dateObj instanceof Date)) return null;
  const pubDate = new Date(pubYear, 0, 1);
  const diff = dateObj - pubDate;
  const yrs = diff / (365.25 * 24 * 3600 * 1000);
  return Math.max(0, Math.floor(yrs + 1e-9));
}

function cohortLabel(pubYear) {
  const y = Number(pubYear);
  if (!Number.isFinite(y)) return "Unknown";
  if (y < 2016) return "<2016";
  if (y < 2019) return "2016–2018";
  if (y < 2022) return "2019–2021";
  return "2022+";
}

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
      <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
        <Icon size={14} className="text-slate-400" /> {label}
      </div>
      <div className="mt-3 text-4xl font-black tabular-nums text-[color:var(--text)]">{value}</div>
    </div>
  );
}

function toYearNumber(paperYear) {
  const y = Number(String(paperYear || "").trim());
  return Number.isFinite(y) ? y : null;
}

function splitKeywords(p) {
  // keywords are now generated as string[] in papers.ts
  const kws = Array.isArray(p?.keywords) ? p.keywords : [];
  return kws
    .map((x) => String(x).trim())
    .filter(Boolean);
}

function normalizeAuthorName(name) {
  return String(name || "")
    .replace(/\u00A0/g, " ")
    .trim()
    .replace(/,+$/g, "")
    .replace(/\s+/g, " ");
}

function splitAuthors(p) {
  // authors are now generated as string[] in papers.ts
  const authors = Array.isArray(p?.authors) ? p.authors : [];
  return authors
    .map(normalizeAuthorName)
    .filter(Boolean);
}


function buildYearSeries(papersSubset) {
  const map = new Map(); // year -> count
  for (const p of papersSubset) {
    const y = toYearNumber(p.year);
    if (y === null) continue;
    map.set(y, (map.get(y) || 0) + 1);
  }
  const years = Array.from(map.keys()).sort((a, b) => a - b);
  return years.map((year) => ({ year: String(year), count: map.get(year) || 0 }));
}

function groupPapersByYear(papersSubset) {
  const map = new Map(); // yearStr -> papers[]
  for (const p of papersSubset) {
    const y = toYearNumber(p.year);
    if (y === null) continue;
    const k = String(y);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(p);
  }
  for (const [k, arr] of map.entries()) {
    arr.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    map.set(k, arr);
  }
  return map;
}

function PapersTooltip({ active, label, payload, yearToPapers }) {
  if (!active || !label) return null;
  const year = String(label);
  const list = yearToPapers.get(year) || [];
  const count = payload?.[0]?.value ?? list.length;
  const [showAll, setShowAll] = useState(false);

  return (
    <div
      className="max-w-[360px] rounded-2xl border"
      style={{
        background: "white",
        borderColor: "rgba(17, 24, 39, 0.10)",
        boxShadow: "0 18px 40px -18px rgba(2,6,23,0.25)",
        padding: "12px",
      }}
    >
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
        Year {year}
      </div>
      <div className="mt-1 text-[12px] font-black text-[color:var(--text)] tabular-nums">
        {count} paper{Number(count) === 1 ? "" : "s"}
      </div>

      <div className="mt-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
        {list.length ? (
          <div className="space-y-2">
            {list.slice(0, showAll ? list.length : 10).map((p) => (
              <div key={p.id} className="flex items-start gap-2">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12px] font-semibold text-[color:var(--text)] hover:underline leading-snug"
                >
                  {p.title}
                </a>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 p-1 rounded-lg hover:bg-slate-100"
                  title="Open"
                >
                  <ExternalLink size={14} className="text-slate-400" />
                </a>
              </div>
            ))}
            {list.length > 10 && !showAll && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="text-left text-[11px] font-black uppercase tracking-[0.14em] text-[color:var(--muted2)] hover:underline"
              >
                + {list.length - 10} more…
              </button>
            )}
            {showAll && list.length > 10 && (
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className="text-left text-[11px] font-black uppercase tracking-[0.14em] text-[color:var(--muted2)] hover:underline"
              >
                Show less
              </button>
            )}
          </div>
        ) : (
          <div className="text-[12px] font-semibold text-[color:var(--muted)]">No papers found.</div>
        )}
      </div>
    </div>
  );
}

function ResearchPulse() {
  const { metricsById, metricsList, qualitySummary } = computePaperMetrics(papers, CITATION_HISTORY);

  // Research views (stable, never grows into 5M/6M buttons)
  const [view, setView] = useState("SUSTAINED"); // "HOT" | "SUSTAINED" | "LONG"
  const [robust, setRobust] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const paperById = useMemo(() => {
    const m = new Map();
    for (const p of papers || []) m.set(p.id, p);
    return m;
  }, []);

  // Robust scoring: penalize missing/suspect so anomalies don't dominate ranks
  const qualityPenalty = (q) => {
    if (!robust) return 0;
    if (q === "OK") return 0;
    if (q === "MISSING") return 30;        // moderate penalty
    if (q === "SUSPECT_JUMP") return 60;   // stronger penalty
    if (q === "NO_HISTORY") return 80;     // strongest penalty
    return 40;
  };

  const scored = useMemo(() => {
    const xs = (metricsList || []).map((m) => {
      // Base score depends on the research view
      let base = 0;

      if (view === "HOT") {
        // short-term heat
        base = m.delta1m;
      } else if (view === "SUSTAINED") {
        // sustained momentum (already computed in momentumScore)
        base = m.momentumScore;
      } else if (view === "LONG") {
        // long-run impact: primarily total citations, with a tiny nudge from recent growth
        // so ties are reasonable without turning this into a short-term list
        base = m.currentCitations + 0.05 * m.delta3m;
      }

      const score = base - qualityPenalty(m.qualityFlag);

      return { ...m, _score: score, _base: base };
    });

    xs.sort((a, b) => (b._score ?? 0) - (a._score ?? 0));
    return xs;
  }, [metricsList, view, robust]);

  const top = scored.slice(0, 12);

  const activeId = selectedId || top?.[0]?.id || null;
  const active = activeId ? metricsById[activeId] : null;
  const activePaper = activeId ? paperById.get(activeId) : null;

  const viewLabel =
    view === "HOT" ? "Hot Now" : view === "SUSTAINED" ? "Sustained Momentum" : "Long-run Impact";

  const headline = active
    ? `${viewLabel}: “${active.title}”`
    : "No ranking data available.";

  const metricLine = active
    ? `Current ${active.currentCitations} · +${active.delta1m} (1M) · +${active.delta3m} (3M)`
    : "";

  const badgeForQuality = (q) => {
    if (q === "OK") return null;
    const text = q === "SUSPECT_JUMP" ? "Check spike" : q === "MISSING" ? "Missing month" : "Low coverage";
    return (
      <span className="ml-2 inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-700">
        {text}
      </span>
    );
  };

  return (
    <div className="mb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
            Research Pulse
          </div>
          <div className="mt-2 text-[color:var(--text)] font-black text-xl">
            {headline}
            {badgeForQuality(active?.qualityFlag)}
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)] font-semibold">
            {metricLine}
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)] font-semibold">
            Workflow: pick a research view → click a paper → verify with the trend → open the source.
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2 bg-white border border-[color:var(--border)] rounded-full p-1">
            <button
              type="button"
              onClick={() => setView("HOT")}
              className={
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] " +
                (view === "HOT" ? "bg-black text-white" : "text-[color:var(--muted2)]")
              }
            >
              Hot Now
            </button>
            <button
              type="button"
              onClick={() => setView("SUSTAINED")}
              className={
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] " +
                (view === "SUSTAINED" ? "bg-black text-white" : "text-[color:var(--muted2)]")
              }
            >
              Sustained
            </button>
            <button
              type="button"
              onClick={() => setView("LONG")}
              className={
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em] " +
                (view === "LONG" ? "bg-black text-white" : "text-[color:var(--muted2)]")
              }
            >
              Long-run
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRobust((x) => !x)}
            className={
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] " +
              (robust ? "border-black bg-black text-white" : "border-[color:var(--border)] bg-white text-[color:var(--muted2)]")
            }
            title="Robust ranking penalizes missing/suspect series so anomalies don't dominate the leaderboard."
          >
            Robust ranking
            <span className={"text-[10px] font-black " + (robust ? "text-white/80" : "text-[color:var(--muted2)]")}>
              {robust ? "ON" : "OFF"}
            </span>
          </button>
        </div>
      </div>

      {/* Main panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: ranking list */}
        <div className="bg-white border border-[color:var(--border)] rounded-3xl p-4 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
              Leaderboard
            </div>
            <div className="text-[10px] font-black uppercase tracking-[0.14em] text-[color:var(--muted2)]">
              {viewLabel}
            </div>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
            {top.map((m, idx) => {
              const activeRow = m.id === activeId;

              const shown =
                view === "HOT"
                  ? `+${m.delta1m}`
                  : view === "SUSTAINED"
                  ? `+${Math.round(m.momentumScore)}`
                  : `${m.currentCitations}`;

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={
                    "w-full text-left rounded-2xl border px-3 py-3 transition " +
                    (activeRow
                      ? "border-black bg-black text-white"
                      : "border-[color:var(--border)] hover:border-black")
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-black leading-snug">
                      {idx + 1}. {m.title}
                      <div className={"mt-1 text-[12px] font-semibold " + (activeRow ? "text-white/80" : "text-[color:var(--muted)]")}>
                        {m.journal} {m.year}
                      </div>
                      {m.qualityFlag !== "OK" && (
                        <div className={"mt-2 text-[10px] font-black uppercase tracking-[0.14em] " + (activeRow ? "text-white/70" : "text-amber-600")}>
                          {m.qualityFlag === "SUSPECT_JUMP" ? "Check spike" : m.qualityFlag === "MISSING" ? "Missing month" : "Low coverage"}
                        </div>
                      )}
                    </div>

                    <div className={"shrink-0 text-sm font-black tabular-nums " + (activeRow ? "text-white" : "text-[color:var(--text)]")}>
                      {shown}
                    </div>
                  </div>

                  {/* show robust-adjusted score only if robust is ON (researchers may care) */}
                  {robust && (
                    <div className={"mt-2 text-[11px] font-semibold " + (activeRow ? "text-white/70" : "text-[color:var(--muted)]")}>
                      robust score: {Math.round(m._score)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 text-[12px] text-[color:var(--muted)] font-semibold">
            Robust ranking is a <span className="font-black">sanity check</span>: if the top changes a lot when OFF, your conclusions are sensitive to data issues.
          </div>
        </div>

        {/* Right: evidence */}
        <div className="bg-white border border-[color:var(--border)] rounded-3xl p-4 shadow-sm lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                Evidence
              </div>
              <div className="mt-2 text-lg font-black text-[color:var(--text)]">
                {active ? active.title : "—"}
                {badgeForQuality(active?.qualityFlag)}
              </div>
              <div className="mt-1 text-sm text-[color:var(--muted)] font-semibold">
                {metricLine}
              </div>
            </div>

            {activePaper?.url && (
              <a
                href={activePaper.url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-2 bg-black text-white rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-[0.14em]"
              >
                Open
              </a>
            )}
          </div>

          <div className="mt-4 h-[320px]">
            {activeId ? <CitationTrendChart paperId={activeId} /> : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-[color:var(--muted)] font-semibold">
            <div>
              OK series: <span className="font-black text-[color:var(--text)]">{qualitySummary.counts.OK}</span> / {qualitySummary.counts.TOTAL}
            </div>
            <div>
              Suspect: <span className="font-black text-[color:var(--text)]">{qualitySummary.counts.SUSPECT_JUMP}</span>
            </div>
            <div>
              Missing: <span className="font-black text-[color:var(--text)]">{qualitySummary.counts.MISSING}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



export default function DashboardPage() {
  const totalPapers = papers.length;

  const papersByYear = useMemo(() => {
    const map = new Map();
    for (const p of papers) {
      const y = String(p.year || "").trim() || "Unknown";
      map.set(y, (map.get(y) || 0) + 1);
    }
    const rows = Array.from(map.entries()).map(([year, count]) => ({ year, count }));
    rows.sort((a, b) => {
      const an = Number(a.year), bn = Number(b.year);
      const aNum = Number.isFinite(an) && a.year !== "Unknown";
      const bNum = Number.isFinite(bn) && b.year !== "Unknown";
      if (aNum && bNum) return an - bn;
      if (aNum) return -1;
      if (bNum) return 1;
      return String(a.year).localeCompare(String(b.year));
    });
    return rows;
  }, []);

  const citationsTotalOverTime = useMemo(() => {
    const map = new Map(); // date -> total
    for (const hist of Object.values(CITATION_HISTORY || {})) {
      if (!Array.isArray(hist)) continue;
      for (const row of hist) {
        const date = String(row.date || "");
        const c = Number(row.count || 0);
        if (!date) continue;
        map.set(date, (map.get(date) || 0) + c);
      }
    }
    const rows = Array.from(map.entries()).map(([date, total]) => ({ date, total }));
    rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return rows;
  }, []);


  const cohortVelocity = useMemo(() => {
    // Wide data for recharts: [{ years: 0, "<2016": 0, "2016–2018": 1.2, ... }, ...]
    const cohorts = ["<2016", "2016–2018", "2019–2021", "2022+"];
    const buckets = new Map(); // cohort -> Map(yearsSince -> [counts])
    for (const c of cohorts) buckets.set(c, new Map());

    for (const p of papers) {
      const pubYear = Number(String(p.year || "").trim());
      if (!Number.isFinite(pubYear)) continue;
      const coh = cohortLabel(pubYear);
      if (!buckets.has(coh)) buckets.set(coh, new Map());
      const hist = CITATION_HISTORY?.[p.id] || CITATION_HISTORY?.[p.doi] || [];
      if (!Array.isArray(hist)) continue;

      for (const h of hist) {
        const d = parseYearMonth(h.date);
        if (!d) continue;
        const x = yearsSince(pubYear, d);
        if (x === null || x > 8) continue; // show first 0..8 years
        const c = Number(h.count || 0);
        const m = buckets.get(coh);
        if (!m.has(x)) m.set(x, []);
        m.get(x).push(c);
      }
    }

    const maxX = 8;
    const rows = [];
    for (let x = 0; x <= maxX; x++) {
      const row = { years: x };
      for (const [coh, m] of buckets.entries()) {
        const arr = m.get(x) || [];
        const avg = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
        row[coh] = Number(avg.toFixed(2));
      }
      rows.push(row);
    }
    return rows;
  }, []);


  const [topKMode, setTopKMode] = useState("top10pct"); // "top10pct" | "top10"
  const topKSeries = useMemo(() => {
    // Build timepoints union from all papers' citation histories.
    const datesSet = new Set();
    const byPaper = new Map(); // id -> Map(date -> count)
    for (const p of papers) {
      const key = p.id || p.doi;
      const hist = CITATION_HISTORY?.[p.id] || CITATION_HISTORY?.[p.doi] || [];
      if (!Array.isArray(hist) || !key) continue;
      const m = new Map();
      for (const h of hist) {
        const d = String(h.date || "").slice(0, 7);
        if (!d) continue;
        const c = Number(h.count || 0);
        m.set(d, c);
        datesSet.add(d);
      }
      byPaper.set(key, m);
    }
    const dates = Array.from(datesSet).sort();

    const nPapers = byPaper.size;
    const kFixed = Math.min(10, nPapers);
    const kPct = Math.max(1, Math.floor(nPapers * 0.10));
    const k = topKMode === "top10" ? kFixed : kPct;

    const rows = [];
    for (const d of dates) {
      const arr = [];
      let total = 0;
      for (const [key, m] of byPaper.entries()) {
        const c = Number(m.get(d) || 0);
        total += c;
        arr.push(c);
      }
      arr.sort((a, b) => b - a);
      const top = arr.slice(0, k).reduce((a, b) => a + b, 0);
      const rest = Math.max(0, total - top);
      const share = total > 0 ? top / total : 0;
      rows.push({ date: d, top, rest, share: Number(share.toFixed(4)), k });
    }
    return rows;
  }, [topKMode]);


  const [ttfcView, setTtfcView] = useState("dist"); // "dist" | "byYear"
  const ttfc = useMemo(() => {
    // Compute Time-to-First-Citation (TTFC) in years, per paper
    const rows = [];
    for (const p of papers) {
      const pubYear = Number(String(p.year || "").trim());
      if (!Number.isFinite(pubYear)) continue;
      const hist = CITATION_HISTORY?.[p.id] || CITATION_HISTORY?.[p.doi] || [];
      if (!Array.isArray(hist) || hist.length === 0) continue;

      // sort by date just in case
      const sorted = hist
        .map((h) => ({ date: String(h.date || ""), count: Number(h.count || 0) }))
        .filter((h) => h.date.length >= 4)
        .sort((a, b) => a.date.localeCompare(b.date));

      const first = sorted.find((h) => h.count > 0);
      if (!first) continue;

      const firstDate = parseYearMonth(first.date);
      if (!firstDate) continue;
      const years = yearsSince(pubYear, firstDate);
      if (years === null) continue;

      rows.push({ id: p.id, title: p.title, url: p.url, year: pubYear, ttfcYears: years });
    }
    return rows;
  }, []);

  
  const ttfcBucketToPapers = useMemo(() => {
    const map = new Map(); // bucketLabel -> papers[]
    for (const r of ttfc) {
      const bNum = Math.min(7, Math.max(0, Number(r.ttfcYears || 0)));
      const label = bNum === 7 ? "7+" : String(bNum);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(r);
    }
    for (const [k, arr] of map.entries()) {
      arr.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
      map.set(k, arr);
    }
    return map;
  }, [ttfc]);

  const ttfcTooltip = (props) => (
    <TTFCBarTooltip {...props} bucketToPapers={ttfcBucketToPapers} />
  );


  function TTFCBarTooltip({ active, label, payload, bucketToPapers }) {
    const [showAll, setShowAll] = useState(false);
    if (!active || label == null) return null;
    const key = String(label);
    const list = bucketToPapers?.get(key) || [];
    const count = payload?.[0]?.value ?? list.length;

    return (
      <div
        className="max-w-[380px] rounded-2xl border pointer-events-auto"
        style={{
          background: "white",
          borderColor: "rgba(17, 24, 39, 0.10)",
          boxShadow: "0 18px 40px -18px rgba(2,6,23,0.25)",
          padding: "12px",
        }}
      >
        <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
          TTFC {key} year{key === "1" ? "" : "s"}
        </div>
        <div className="mt-1 text-[12px] font-black text-[color:var(--text)] tabular-nums">
          {count} paper{Number(count) === 1 ? "" : "s"}
        </div>

        <div className="mt-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
          {list.length ? (
            <div className="space-y-2">
              {list.slice(0, showAll ? list.length : 12).map((p) => (
                <div key={p.id} className="flex items-start gap-2">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] font-semibold text-[color:var(--text)] hover:underline leading-snug"
                  >
                    {p.title}
                  </a>
                </div>
              ))}
              {list.length > 12 && !showAll && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="text-left text-[11px] font-black uppercase tracking-[0.14em] text-[color:var(--muted2)] hover:underline"
                >
                  + {list.length - 12} more…
                </button>
              )}
              {showAll && list.length > 12 && (
                <button
                  type="button"
                  onClick={() => setShowAll(false)}
                  className="text-left text-[11px] font-black uppercase tracking-[0.14em] text-[color:var(--muted2)] hover:underline"
                >
                  Show less
                </button>
              )}
            </div>
          ) : (
            <div className="text-[12px] font-semibold text-[color:var(--muted)]">No papers found.</div>
          )}
        </div>
      </div>
    );
  }

const ttfcDist = useMemo(() => {
    // bucket ttfc 0..6, 7+ as 7
    const buckets = new Map();
    for (const r of ttfc) {
      const b = Math.min(7, Math.max(0, Number(r.ttfcYears || 0)));
      buckets.set(b, (buckets.get(b) || 0) + 1);
    }
    const rows = [];
    for (let b = 0; b <= 7; b++) {
      rows.push({ bucket: b === 7 ? "7+" : String(b), count: buckets.get(b) || 0 });
    }
    return rows;
  }, [ttfc]);

  const ttfcByPubYear = useMemo(() => {
    const m = new Map(); // year -> []
    for (const r of ttfc) {
      if (!m.has(r.year)) m.set(r.year, []);
      m.get(r.year).push(r.ttfcYears);
    }
    const rows = [];
    for (const [y, arr] of m.entries()) {
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      rows.push({ year: String(y), avgYears: Number(avg.toFixed(2)), n: arr.length });
    }
    rows.sort((a, b) => a.year.localeCompare(b.year));
    return rows;
  }, [ttfc]);




  const authorOptions = useMemo(() => {
    const map = new Map(); // authorLower -> canonical
    for (const p of papers) {
      for (const a of splitAuthors(p)) {
        const k = normalizeAuthorName(a).toLowerCase();
        if (!map.has(k)) map.set(k, a);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, []);

  const [keywordQuery, setKeywordQuery] = useState(() => "blockchain");

const [author, setAuthor] = useState(() => authorOptions[0] || "");

  // Exact match once selected (prevents multi-author merge)
  const keywordPapers = useMemo(() => {
    if (!keywordQuery || !keywordQuery.trim()) return [];
    const target = String(keywordQuery).trim().toLowerCase();
    return papers.filter((p) => splitKeywords(p).some((k) => String(k).toLowerCase().includes(target)));
  }, [keywordQuery]);

  const authorPapers = useMemo(() => {
    if (!author) return [];
    const target = String(author).toLowerCase();
    return papers.filter((p) => splitAuthors(p).some((a) => String(a).toLowerCase() === target));
  }, [author]);

  const keywordSeries = useMemo(() => buildYearSeries(keywordPapers), [keywordPapers]);
  const authorSeries = useMemo(() => buildYearSeries(authorPapers), [authorPapers]);

  const keywordYearToPapers = useMemo(() => groupPapersByYear(keywordPapers), [keywordPapers]);
  const authorYearToPapers = useMemo(() => groupPapersByYear(authorPapers), [authorPapers]);

  const keywordTotal = useMemo(() => keywordSeries.reduce((s, r) => s + (r.count || 0), 0), [keywordSeries]);
  const authorTotal = useMemo(() => authorSeries.reduce((s, r) => s + (r.count || 0), 0), [authorSeries]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex items-start justify-between gap-6 mb-6">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-[color:var(--text)]">Dashboard</h2>
          <p className="mt-2 text-[color:var(--muted)] font-semibold">
            Market-style overview of the curated seed set.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-white border border-[color:var(--border)] rounded-full px-4 py-2 text-[10px] font-black text-[color:var(--muted)] uppercase tracking-[0.22em]">
          <Database size={14} className="text-slate-400" />
          {totalPapers} papers
        </div>
      </div>

      <ResearchPulse />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Kpi icon={Database} label="Papers indexed" value={totalPapers} />
        <Kpi icon={Calendar} label="Years covered" value={papersByYear.filter((r) => r.year !== "Unknown").length} />
        <Kpi icon={TrendingUp} label="History points" value={citationsTotalOverTime.length} />
      </div>

      {/* Baseline charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
          <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)] mb-4">
            Papers by year (all)
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={papersByYear}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <Tooltip wrapperStyle={{ pointerEvents: "auto" }} content={<TTFCBarTooltip bucketToPapers={ttfcBucketToPapers} />} />
                <Bar dataKey="count" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        
<div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
  <div className="flex items-start justify-between gap-4 mb-4">
    <div className="min-w-0">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
        Cohort citation velocity
      </div>
      <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
        Avg citations vs years since publication (0–8)
      </div>
      <div className="mt-1 text-[11px] font-semibold text-[color:var(--muted2)]">
        Cohorts: &lt;2016 · 2016–2018 · 2019–2021 · 2022+
      </div>
    </div>
  </div>

  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={cohortVelocity} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
        <XAxis
          dataKey="years"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }}
        />
        <Tooltip wrapperStyle={{ pointerEvents: "auto" }}
          contentStyle={{
            borderRadius: "16px",
            border: "1px solid rgba(17, 24, 39, 0.10)",
            boxShadow: "0 18px 40px -18px rgba(2,6,23,0.25)",
            padding: "12px",
          }}
        />
        <Line type="monotone" dataKey="<2016" stroke="#111827" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="2016–2018" stroke="#2563EB" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="2019–2021" stroke="#06B6D4" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="2022+" stroke="#F97316" strokeWidth={3} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
</div>


<div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
  <div className="flex items-start justify-between gap-4 mb-4">
    <div className="min-w-0">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
        Citation concentration
      </div>
      <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
        Top‑K vs Rest · cumulative citations over time
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={() => setTopKMode("top10pct")}
          className={`px-3 py-1.5 rounded-full border text-[11px] font-black uppercase tracking-[0.14em] ${
            topKMode === "top10pct" ? "bg-black text-white" : "bg-white text-[color:var(--muted)]"
          }`}
        >
          Top 10%
        </button>
        <button
          onClick={() => setTopKMode("top10")}
          className={`px-3 py-1.5 rounded-full border text-[11px] font-black uppercase tracking-[0.14em] ${
            topKMode === "top10" ? "bg-black text-white" : "bg-white text-[color:var(--muted)]"
          }`}
        >
          Top 10 papers
        </button>
      </div>
    </div>
  </div>

  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={topKSeries} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
        <XAxis
          dataKey="date"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }}
        />
        <Tooltip wrapperStyle={{ pointerEvents: "auto" }}
          formatter={(value, name, props) => {
            if (name === "share") return [Number(value) * 100, "Top share (%)"];
            return [value, name];
          }}
          contentStyle={{
            borderRadius: "16px",
            border: "1px solid rgba(17, 24, 39, 0.10)",
            boxShadow: "0 18px 40px -18px rgba(2,6,23,0.25)",
            padding: "12px",
          }}
        />
        <Line type="monotone" dataKey="top" name="Top‑K" stroke="#111827" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="rest" name="Rest" stroke="#94A3B8" strokeWidth={3} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>

  <div className="mt-3 text-[11px] font-semibold text-[color:var(--muted2)]">
    Interpreting: if Top‑K grows much faster than Rest, impact is becoming more concentrated.
  </div>
</div>


<div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
  <div className="flex items-start justify-between gap-4 mb-4">
    <div className="min-w-0">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
        Diffusion speed
      </div>
      <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)]">
        Time to first citation (TTFC)
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={() => setTtfcView("dist")}
          className={`px-3 py-1.5 rounded-full border text-[11px] font-black uppercase tracking-[0.14em] ${
            ttfcView === "dist" ? "bg-black text-white" : "bg-white text-[color:var(--muted)]"
          }`}
        >
          Distribution
        </button>
        <button
          onClick={() => setTtfcView("byYear")}
          className={`px-3 py-1.5 rounded-full border text-[11px] font-black uppercase tracking-[0.14em] ${
            ttfcView === "byYear" ? "bg-black text-white" : "bg-white text-[color:var(--muted)]"
          }`}
        >
          Avg by pub year
        </button>
      </div>
    </div>
    <div className="text-right">
      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">papers</div>
      <div className="text-[18px] font-black text-[color:var(--text)]">{ttfc.length}</div>
    </div>
  </div>

  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      {ttfcView === "dist" ? (
        <BarChart data={ttfcDist} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
          <XAxis dataKey="bucket" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                    <Tooltip wrapperStyle={{ pointerEvents: "auto" }} content={ttfcTooltip} />
<Bar dataKey="count" name="Papers" fill="#111827" radius={[10, 10, 0, 0]} />
        </BarChart>
      ) : (
        <LineChart data={ttfcByPubYear} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
          <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
          <Tooltip wrapperStyle={{ pointerEvents: "auto" }}
            formatter={(value, name, props) => {
              if (name === "avgYears") return [value, "Avg years"];
              return [value, name];
            }}
            contentStyle={{
              borderRadius: "16px",
              border: "1px solid rgba(17, 24, 39, 0.10)",
              boxShadow: "0 18px 40px -18px rgba(2,6,23,0.25)",
              padding: "12px",
            }}
          />
          <Line type="monotone" dataKey="avgYears" name="Avg years" stroke="#111827" strokeWidth={3} dot={false} />
        </LineChart>
      )}
    </ResponsiveContainer>
  </div>

  <div className="mt-3 text-[11px] font-semibold text-[color:var(--muted2)]">
    TTFC is computed from your Google Scholar snapshots: publication year → first recorded citation &gt; 0.
  </div>
</div>



      </div>

      {/* Filtered trend charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                <Hash size={14} className="text-slate-400" />
                Keyword trend
              </div>
              <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)] whitespace-nowrap">
                Papers per year · total{" "}
                <span className="text-[color:var(--text)] font-black tabular-nums">{keywordTotal}</span>
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[color:var(--muted2)]">
                Matches any keyword containing the term · hover points to view papers.
              </div>
            </div>

            <div className="w-full md:w-[280px]">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)] mb-2">
                Keyword
              </div>

              <div className="relative">
                <input
                  value={keywordQuery}
                  onChange={(e) => setKeywordQuery(e.target.value)}
                  placeholder="Type a term (no need to select)"
                  className="w-full bg-white border border-[color:var(--border2)] rounded-2xl px-3 py-3 text-[12px] font-semibold text-[color:var(--text)] focus:outline-none focus:ring-4 focus:ring-black/5"
                />

                <div className="mt-2 text-[11px] font-semibold text-[color:var(--muted)]">
                  Substring match across all keywords · e.g., <span className="text-[color:var(--text)] font-black">blockchain</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={keywordSeries} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <Tooltip wrapperStyle={{ pointerEvents: "auto" }} content={<PapersTooltip yearToPapers={keywordYearToPapers} />} />
                <Line type="monotone" dataKey="count" strokeWidth={4} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[color:var(--border)] rounded-3xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--muted2)]">
                <Users size={14} className="text-slate-400" />
                Author trend
              </div>
              <div className="mt-1 text-[12px] font-semibold text-[color:var(--muted)] whitespace-nowrap">
                Papers per year · total{" "}
                <span className="text-[color:var(--text)] font-black tabular-nums">{authorTotal}</span>
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[color:var(--muted2)]">
                Type to search, then select one author.
              </div>
            </div>

            <div className="w-full md:w-[280px]">
              <SearchSelect
                label="Author"
                placeholder="Search authors (case-insensitive)"
                options={authorOptions}
                value={author}
                onChange={setAuthor}
              />
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={authorSeries} margin={{ left: 6, right: 6, top: 8, bottom: 6 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#9ca3af", fontWeight: 800 }} />
                <Tooltip wrapperStyle={{ pointerEvents: "auto" }} content={<PapersTooltip yearToPapers={authorYearToPapers} />} />
                <Line type="monotone" dataKey="count" strokeWidth={4} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6 text-[12px] text-[color:var(--muted)] font-semibold">
        Tip: options are derived from your current seed set. Adding papers will automatically expand these selectors.
      </div>
    </div>
  );
}
