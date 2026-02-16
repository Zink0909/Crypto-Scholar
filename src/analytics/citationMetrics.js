// src/analytics/citationMetrics.js
// Research semantics layer: raw data -> metrics
// Pages should consume metrics, not raw arrays.

function safeNum(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

function sortMonthKeys(a, b) {
  // a/b like "2026-02"
  return a.localeCompare(b);
}

function buildSeries(historyArr) {
  // historyArr: [{date:'YYYY-MM', count:number}, ...]
  const map = new Map();
  for (const p of historyArr || []) {
    if (!p || !p.date) continue;
    map.set(String(p.date), safeNum(p.count));
  }
  const months = Array.from(map.keys()).sort(sortMonthKeys);
  const counts = months.map((m) => map.get(m));
  return { months, counts, map };
}

function median(arr) {
  const xs = arr.filter((x) => Number.isFinite(x)).slice().sort((a, b) => a - b);
  if (!xs.length) return 0;
  const mid = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
}

function getDelta(months, counts, k) {
  // delta over k months: last - value k months ago
  if (months.length === 0) return 0;
  const n = counts.length;
  const last = counts[n - 1];
  const prevIdx = n - 1 - k;
  if (prevIdx < 0) return 0;
  const prev = counts[prevIdx];
  return safeNum(last) - safeNum(prev);
}

function hasMissingHole(counts) {
  // pattern: >0 ... 0 ... >0
  // We treat 0 as missing hole when surrounded by non-zero points.
  for (let i = 1; i < counts.length - 1; i++) {
    if (counts[i] === 0 && counts[i - 1] > 0 && counts[i + 1] > 0) return true;
  }
  return false;
}

function maxJumpRatio(counts) {
  // max (delta / max(prev,1)) over consecutive months
  let best = 0;
  for (let i = 1; i < counts.length; i++) {
    const prev = Math.max(counts[i - 1], 1);
    const delta = counts[i] - counts[i - 1];
    const r = delta / prev;
    if (r > best) best = r;
  }
  return best;
}

/**
 * Compute paper-level metrics.
 *
 * @param {Array} papers - from src/data/papers (array of paper objects with id, title, authors, etc.)
 * @param {Object} historyById - from src/data/history (Record<paperId, [{date,count}]>)
 * @returns {{
 *   metricsById: Record<string, any>,
 *   metricsList: Array<any>,
 *   qualitySummary: any
 * }}
 */
export function computePaperMetrics(papers, historyById) {
  const metricsById = {};
  const deltas1mAll = [];

  // First pass: compute deltas for global thresholds
  for (const p of papers || []) {
    const pid = p?.id;
    if (!pid) continue;
    const series = buildSeries(historyById?.[pid] || []);
    const d1 = getDelta(series.months, series.counts, 1);
    if (Number.isFinite(d1) && d1 > 0) deltas1mAll.push(d1);
  }

  const medDelta1m = median(deltas1mAll);
  // Hard floor so small datasets don't make threshold too tight
  const suspectDeltaAbs = Math.max(50, 5 * medDelta1m);

  let ok = 0,
    missing = 0,
    suspect = 0,
    noHistory = 0;

  for (const p of papers || []) {
    const pid = p?.id;
    if (!pid) continue;

    const rawHist = historyById?.[pid] || [];
    const { months, counts } = buildSeries(rawHist);

    const hasHist = months.length > 0;
    const current = hasHist ? counts[counts.length - 1] : safeNum(p?.citations);

    const delta1m = hasHist ? getDelta(months, counts, 1) : 0;
    const delta3m = hasHist ? getDelta(months, counts, 3) : delta1m;
    const momentum = 0.6 * safeNum(delta1m) + 0.4 * safeNum(delta3m);

    // Quality flags
    let qualityFlag = "OK";
    if (!hasHist) {
      qualityFlag = "NO_HISTORY";
      noHistory++;
    } else if (hasMissingHole(counts)) {
      qualityFlag = "MISSING";
      missing++;
    } else if (safeNum(delta1m) >= suspectDeltaAbs || maxJumpRatio(counts) >= 5) {
      // Two triggers:
      // 1) absolute jump too big vs global baseline
      // 2) relative jump ratio too big (e.g., 5x)
      qualityFlag = "SUSPECT_JUMP";
      suspect++;
    } else {
      ok++;
    }

    const lastMonth = hasHist ? months[months.length - 1] : null;

    metricsById[pid] = {
      id: pid,
      title: p?.title || "",
      authors: p?.authors || [],
      journal: p?.journal || "",
      year: p?.year || "",
      currentCitations: safeNum(current),
      delta1m: safeNum(delta1m),
      delta3m: safeNum(delta3m),
      momentumScore: safeNum(momentum),
      lastMonth,
      qualityFlag,
    };
  }

  const metricsList = Object.values(metricsById);

  const qualitySummary = {
    medianDelta1m: medDelta1m,
    suspectDeltaAbs,
    counts: {
      OK: ok,
      MISSING: missing,
      SUSPECT_JUMP: suspect,
      NO_HISTORY: noHistory,
      TOTAL: metricsList.length,
    },
  };

  return { metricsById, metricsList, qualitySummary };
}

/**
 * Helpers for ranking
 */
export function topBy(metricsList, key, n = 10, filterFn = null) {
  const xs = (metricsList || []).filter((m) => (filterFn ? filterFn(m) : true));
  xs.sort((a, b) => safeNum(b?.[key]) - safeNum(a?.[key]));
  return xs.slice(0, n);
}
